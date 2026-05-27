import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import { TRPCError } from "@trpc/server";
import FormService from "@repo/services/form";

const TAGS = ["Analytics"];
const getPath = generatePath("/analytics");

const formService = new FormService();

export const analyticsRouter = router({
  getFormAnalytics: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/form/:formId"),
        tags: TAGS,
        summary: "Get analytics for a specific form",
      },
    })
    .input(z.object({ formId: z.string() }))
    .output(
      z.object({
        totalResponses: z.number(),
        trend: z.array(
          z.object({
            date: z.string(),
            count: z.number(),
          })
        ),
        fieldBreakdowns: z.record(
          z.object({
            label: z.string(),
            data: z.array(
              z.object({
                value: z.string(),
                count: z.number(),
              })
            ),
          })
        ),
      })
    )
    .query(async ({ input, ctx }) => {
      const form = await formService.getFormById(input.formId);

      if (!form || form.creatorId !== ctx.user.id) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Form not found",
        });
      }

      return formService.getFormAnalytics(input.formId);
    }),

  getDashboardStats: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/dashboard"),
        tags: TAGS,
        summary: "Get summary stats for the dashboard",
      },
    })
    .input(z.undefined())
    .output(
      z.object({
        totalForms: z.number(),
        publishedForms: z.number(),
        totalResponses: z.number(),
        topForms: z.array(
          z.object({
            formTitle: z.string(),
            formId: z.string(),
            formSlug: z.string(),
            count: z.number(),
          })
        ),
      })
    )
    .query(async ({ ctx }) => {
      return formService.getDashboardStats(ctx.user.id);
    }),
});