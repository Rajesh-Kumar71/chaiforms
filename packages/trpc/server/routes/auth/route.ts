import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import { TRPCError } from "@trpc/server";
import UserService from "@repo/services/user";

const TAGS = ["Authentication"];
const getPath = generatePath("/auth");

const userService = new UserService();

const authResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: z.object({
    id: z.string(),
    email: z.string(),
    fullName: z.string(),
  }),
});

export const authRouter = router({
  register: publicProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/register"),
        tags: TAGS,
        summary: "Create a new account",
      },
    })
    .input(
      z.object({
        fullName: z.string().min(2, "Name must be at least 2 characters"),
        email: z.string().email("Please enter a valid email"),
        password: z.string().min(8, "Password must be at least 8 characters"),
      })
    )
    .output(authResponseSchema)
    .mutation(async ({ input }) => {
      try {
        return await userService.register(
          input.email,
          input.password,
          input.fullName
        );
      } catch (err) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: err instanceof Error ? err.message : "Registration failed",
        });
      }
    }),

  login: publicProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/login"),
        tags: TAGS,
        summary: "Log in to your account",
      },
    })
    .input(
      z.object({
        email: z.string().email("Please enter a valid email"),
        password: z.string().min(1, "Password is required"),
      })
    )
    .output(authResponseSchema)
    .mutation(async ({ input }) => {
      try {
        return await userService.login(input.email, input.password);
      } catch (err) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: err instanceof Error ? err.message : "Login failed",
        });
      }
    }),

  refresh: publicProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/refresh"),
        tags: TAGS,
        summary: "Get a new access token using your refresh token",
      },
    })
    .input(
      z.object({
        refreshToken: z.string(),
      })
    )
    .output(authResponseSchema)
    .mutation(async ({ input }) => {
      try {
        return await userService.refreshTokens(input.refreshToken);
      } catch (err) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: err instanceof Error ? err.message : "Invalid refresh token",
        });
      }
    }),
});