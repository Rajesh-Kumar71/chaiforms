import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().optional(),
  NODE_ENV: z.enum(["development", "prod"]).default("development"),
  BASE_URL: z.string().default("http://localhost:8000"),
  JWT_SECRET: z
    .string()
    .default("chaiforms-jwt-secret-change-this-in-production"),
  JWT_REFRESH_SECRET: z
    .string()
    .default("chaiforms-refresh-secret-change-this-in-production"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  RESEND_API_KEY: z.string().optional(),
  FROM_EMAIL: z.string().default("noreply@chaiforms.dev"),
});

function createEnv(env: NodeJS.ProcessEnv) {
  const result = envSchema.safeParse(env);

  if (!result.success) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export const env = createEnv(process.env);