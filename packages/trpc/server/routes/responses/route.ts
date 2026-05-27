import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import { TRPCError } from "@trpc/server";
import FormService from "@repo/services/form";
import { sendNewResponseNotification, sendResponseCopy } from "@repo/services/email";
import { db } from "@repo/database";
import { usersTable } from "@repo/database/schema";
import { eq } from "@repo/database";

const TAGS = ["Responses"];
const getPath = generatePath("/responses");

const formService = new FormService();

async function validateAnswers(
  formId: string,
  answers: { fieldId: string; value?: string }[]
) {
  const fields = await formService.getFormFields(formId);
  const errors: string[] = [];

  for (const field of fields) {
    const answer = answers.find((a) => a.fieldId === field.id);
    const value = answer?.value ?? "";

    if (field.required && !value.trim()) {
      errors.push(`"${field.label}" is required`);
      continue;
    }

    if (!value) continue;

    const rules = (field.validationRules as Record<string, unknown>) ?? {};
    const options = (field.options as { label: string; value: string }[]) ?? [];

    if (field.type === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        errors.push(`"${field.label}" must be a valid email address`);
      }
    }

    if (field.type === "number") {
      const num = Number(value);
      if (isNaN(num)) {
        errors.push(`"${field.label}" must be a number`);
        continue;
      }
      if (rules.min !== undefined && num < Number(rules.min)) {
        errors.push(`"${field.label}" must be at least ${rules.min}`);
      }
      if (rules.max !== undefined && num > Number(rules.max)) {
        errors.push(`"${field.label}" must be at most ${rules.max}`);
      }
    }

    if (field.type === "short_text" || field.type === "long_text") {
      if (rules.minLength && value.length < Number(rules.minLength)) {
        errors.push(`"${field.label}" must be at least ${rules.minLength} characters`);
      }
      if (rules.maxLength && value.length > Number(rules.maxLength)) {
        errors.push(`"${field.label}" must be at most ${rules.maxLength} characters`);
      }
    }

    if (field.type === "rating") {
      const num = Number(value);
      if (isNaN(num) || num < 1 || num > 5) {
        errors.push(`"${field.label}" must be a rating between 1 and 5`);
      }
    }

    if (field.type === "single_select" || field.type === "dropdown") {
      if (options.length > 0) {
        const validValues = options.map((o) => o.value);
        if (!validValues.includes(value)) {
          errors.push(`"${field.label}" must be one of the available options`);
        }
      }
    }

    if (field.type === "multi_select") {
      try {
        const selected: string[] = JSON.parse(value);
        if (!Array.isArray(selected)) {
          errors.push(`"${field.label}" must be a valid selection`);
        } else if (options.length > 0) {
          const validValues = options.map((o) => o.value);
          const invalid = selected.filter((v) => !validValues.includes(v));
          if (invalid.length > 0) {
            errors.push(`"${field.label}" contains invalid options`);
          }
        }
      } catch {
        errors.push(`"${field.label}" must be a valid selection`);
      }
    }

    if (field.type === "checkbox") {
      if (value !== "true" && value !== "false") {
        errors.push(`"${field.label}" must be true or false`);
      }
    }

    if (field.type === "date") {
      const parsed = new Date(value);
      if (isNaN(parsed.getTime())) {
        errors.push(`"${field.label}" must be a valid date`);
      }
    }
  }

  return errors;
}

export const responsesRouter = router({
  submit: publicProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/submit"),
        tags: TAGS,
        summary: "Submit a response to a form",
      },
    })
    .input(
      z.object({
        formId: z.string(),
        answers: z.array(
          z.object({
            fieldId: z.string(),
            value: z.string().optional(),
            valueJson: z.unknown().optional(),
          })
        ),
        respondentEmail: z.string().email().optional(),
        sendCopy: z.boolean().default(false),
      })
    )
    .output(
      z.object({
        success: z.boolean(),
        responseId: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const form = await formService.getFormById(input.formId);

      if (!form) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Form not found",
        });
      }

      if (form.status !== "published") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "This form is not accepting responses",
        });
      }

      if (form.expiresAt && new Date() > form.expiresAt) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "This form has expired",
        });
      }

      if (form.responseLimit) {
        const count = await formService.getResponseCount(form.id);
        if (count >= form.responseLimit) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "This form has reached its response limit",
          });
        }
      }

      const errors = await validateAnswers(input.formId, input.answers);

      if (errors.length > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: errors.join(", "),
        });
      }

      const response = await formService.submitResponse(
        input.formId,
        input.answers,
        {
          respondentEmail: input.respondentEmail,
          ipAddress: ctx.req.ip,
          userAgent: ctx.req.headers["user-agent"],
        }
      );

      const settings = form.settings as { notifyCreator?: boolean };

      if (settings.notifyCreator !== false) {
        const [creator] = await db
          .select({
            email: usersTable.email,
            fullName: usersTable.fullName,
          })
          .from(usersTable)
          .where(eq(usersTable.id, form.creatorId))
          .limit(1);

        if (creator) {
          const count = await formService.getResponseCount(form.id);

          sendNewResponseNotification({
            creatorEmail: creator.email,
            creatorName: creator.fullName,
            formTitle: form.title,
            formSlug: form.slug,
            responseCount: count,
          }).catch(console.error);
        }
      }

      if (input.sendCopy && input.respondentEmail) {
        const fields = await formService.getFormFields(form.id);

        const labeledAnswers = input.answers.map((a) => {
          const field = fields.find((f) => f.id === a.fieldId);
          return {
            label: field?.label ?? a.fieldId,
            value: a.value ?? JSON.stringify(a.valueJson) ?? "",
          };
        });

        sendResponseCopy({
          respondentEmail: input.respondentEmail,
          formTitle: form.title,
          answers: labeledAnswers,
        }).catch(console.error);
      }

      return { success: true, responseId: response.id };
    }),

  list: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/form/:formId"),
        tags: TAGS,
        summary: "List responses for a form",
      },
    })
    .input(
      z.object({
        formId: z.string(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      })
    )
    .output(
      z.object({
        responses: z.array(
          z.object({
            id: z.string(),
            formId: z.string(),
            respondentEmail: z.string().nullable(),
            submittedAt: z.date().nullable(),
            ipAddress: z.string().nullable(),
            userAgent: z.string().nullable(),
          })
        ),
        total: z.number(),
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

      const [responses, total] = await Promise.all([
        formService.getFormResponses(input.formId, input.limit, input.offset),
        formService.getResponseCount(input.formId),
      ]);

      return { responses, total };
    }),

  getById: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/:id"),
        tags: TAGS,
        summary: "Get a single response with all answers",
      },
    })
    .input(z.object({ id: z.string() }))
    .output(
      z.object({
        response: z.object({
          id: z.string(),
          formId: z.string(),
          respondentEmail: z.string().nullable(),
          submittedAt: z.date().nullable(),
          ipAddress: z.string().nullable(),
          userAgent: z.string().nullable(),
        }),
        answers: z.array(
          z.object({
            id: z.string(),
            responseId: z.string(),
            fieldId: z.string(),
            value: z.string().nullable(),
            valueJson: z.unknown(),
            createdAt: z.date().nullable(),
          })
        ),
      })
    )
    .query(async ({ input, ctx }) => {
      const data = await formService.getResponseWithAnswers(input.id);

      if (!data) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Response not found",
        });
      }

      const form = await formService.getFormById(data.response.formId);

      if (!form || form.creatorId !== ctx.user.id) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Response not found",
        });
      }

      return data;
    }),

  exportCsv: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/form/:formId/export"),
        tags: TAGS,
        summary: "Export all responses for a form as CSV",
      },
    })
    .input(z.object({ formId: z.string() }))
    .output(
      z.object({
        csv: z.string(),
        filename: z.string(),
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

      return formService.exportResponsesCsv(input.formId);
    }),
});