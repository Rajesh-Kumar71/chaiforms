import type { Request, Response } from "express";
import * as jwt from "jsonwebtoken";
import { db } from "@repo/database";
import { usersTable } from "@repo/database/schema";
import { eq } from "@repo/database";

const JWT_SECRET =
  process.env.JWT_SECRET ?? "chaiforms-jwt-secret-change-this-in-production";

export async function createContext({
  req,
  res,
}: {
  req: Request;
  res: Response;
}) {
  let user: {
    id: string;
    email: string;
    fullName: string;
  } | null = null;

  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET) as {
        userId: string;
        email: string;
      };

      const [dbUser] = await db
        .select({
          id: usersTable.id,
          email: usersTable.email,
          fullName: usersTable.fullName,
        })
        .from(usersTable)
        .where(eq(usersTable.id, payload.userId))
        .limit(1);

      if (dbUser) {
        user = dbUser;
      }
    } catch {
    }
  }

  return { user, req, res };
}

export type Context = Awaited<ReturnType<typeof createContext>>;