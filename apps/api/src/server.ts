import express from "express";
import cors from "cors";
import { logger } from "@repo/logger";
import * as trpcExpress from "@trpc/server/adapters/express";
import { apiReference } from "@scalar/express-api-reference";
import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import Redis from "ioredis";

import { serverRouter, createContext } from "@repo/trpc/server";
import { env } from "./env";

export const app = express();

let redis: Redis | null = null;

try {
  redis = new Redis(env.REDIS_URL);
  redis.on("connect", () => logger.info("Redis connected"));
  redis.on("error", (err) => logger.error("Redis error", { err }));
} catch (err) {
  logger.error("Could not connect to Redis - using memory store", { err });
}

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many submissions. Please wait before trying again." },
  ...(redis
    ? {
        store: new RedisStore({
          sendCommand: (...args: string[]) =>
            redis!.call(...args) as Promise<unknown>,
        }),
      }
    : {}),
});

const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  ...(redis
    ? {
        store: new RedisStore({
          sendCommand: (...args: string[]) =>
            redis!.call(...args) as Promise<unknown>,
        }),
      }
    : {}),
});

app.use(
  cors({
    origin:
      env.NODE_ENV === "prod"
        ? process.env.FRONTEND_URL ?? "http://localhost:3000"
        : "*",
    credentials: true,
  })
);

app.set("trust proxy", 1);
app.use(express.json({ limit: "2mb" }));
app.use(generalLimiter);

app.get("/", (_req, res) => {
  res.json({ message: "ChaiForms API is running" });
});

app.get("/openapi.json", (_req, res) => {
  res.json({
    openapi: "3.0.0",
    info: {
      title: "ChaiForms API",
      version: "1.0.0",
      description: "ChaiForms form builder API. All endpoints are available via tRPC at /trpc",
    },
    servers: [{ url: env.BASE_URL }],
    paths: {
      "/trpc/auth.register": {
        post: { summary: "Register a new creator account", tags: ["Auth"] },
      },
      "/trpc/auth.login": {
        post: { summary: "Login to creator account", tags: ["Auth"] },
      },
      "/trpc/auth.me": {
        get: { summary: "Get current user", tags: ["Auth"] },
      },
      "/trpc/forms.list": {
        get: { summary: "List all forms for logged in creator", tags: ["Forms"] },
      },
      "/trpc/forms.listPublic": {
        get: { summary: "List all public published forms", tags: ["Forms"] },
      },
      "/trpc/forms.getBySlug": {
        get: { summary: "Get a published form by slug", tags: ["Forms"] },
      },
      "/trpc/forms.create": {
        post: { summary: "Create a new form", tags: ["Forms"] },
      },
      "/trpc/forms.publish": {
        post: { summary: "Publish a form", tags: ["Forms"] },
      },
      "/trpc/forms.unpublish": {
        post: { summary: "Unpublish a form", tags: ["Forms"] },
      },
      "/trpc/forms.delete": {
        post: { summary: "Delete a form", tags: ["Forms"] },
      },
      "/trpc/forms.clone": {
        post: { summary: "Clone a form", tags: ["Forms"] },
      },
      "/trpc/fields.add": {
        post: { summary: "Add a field to a form", tags: ["Fields"] },
      },
      "/trpc/fields.update": {
        post: { summary: "Update a field", tags: ["Fields"] },
      },
      "/trpc/fields.delete": {
        post: { summary: "Delete a field", tags: ["Fields"] },
      },
      "/trpc/fields.reorder": {
        post: { summary: "Reorder fields", tags: ["Fields"] },
      },
      "/trpc/responses.submit": {
        post: { summary: "Submit a form response (public)", tags: ["Responses"] },
      },
      "/trpc/responses.list": {
        get: { summary: "List responses for a form", tags: ["Responses"] },
      },
      "/trpc/responses.exportCsv": {
        get: { summary: "Export responses as CSV", tags: ["Responses"] },
      },
      "/trpc/analytics.getFormAnalytics": {
        get: { summary: "Get analytics for a form", tags: ["Analytics"] },
      },
      "/trpc/analytics.getDashboardStats": {
        get: { summary: "Get dashboard stats", tags: ["Analytics"] },
      },
    },
  });
});

app.use("/docs", apiReference({ url: "/openapi.json" }));

app.use("/trpc/responses.submit", submitLimiter);

app.use(
  "/trpc",
  trpcExpress.createExpressMiddleware({
    router: serverRouter,
    createContext,
  })
);

app.use((_req: express.Request, res: express.Response) => {
  res.status(404).json({ error: "Route not found" });
});