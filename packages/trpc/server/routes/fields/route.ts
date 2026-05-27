import { z } from "zod";
import { protectedProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import { TRPCError } from "@trpc/server";
import FormService from "@repo/services/form";

const TAGS = ["Fields"];
const getPath = generatePath("/fields");

const formService = new FormService();

const fieldTypeEnum = z.enum([
  "short_text",
  "long_text",
  "email",
  "number",
  "single_select",
  "multi_select",
  "checkbox",
  "rating",
  "date",
  "dropdown",
]);

const fieldOptionSchema = z.object({
  label: z.string(),
  value: z.string(),
});

const fieldOutputSchema = z.object({
  id: z.string(),
  formId: z.string(),
  type: fieldTypeEnum,
  label: z.string(),
  placeholder: z.string().nullable(),
  helpText: z.string().nullable(),
  required: z.boolean(),
  order: z.number(),
  options: z.unknown(),
  validationRules: z.unknown(),
  createdAt: z.date().nullable(),
  updatedAt: z.date().nullable(),
});

async function verifyFormOwner(formId: string, userId: string) {
  const form = await formService.getFormById(formId);

  if (!form || form.creatorId !== userId) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Form not found",
    });
  }

  return form;
}

export const fieldsRouter = router({
  add: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/"),
        tags: TAGS,
        summary: "Add a field to a form",
      },
    })
    .input(
      z.object({
        formId: z.string(),
        type: fieldTypeEnum,
        label: z.string().min(1, "Label is required").max(300),
        placeholder: z.string().optional(),
        helpText: z.string().optional(),
        required: z.boolean().default(false),
        options: z.array(fieldOptionSchema).optional(),
        validationRules: z.record(z.unknown()).optional(),
      })
    )
    .output(fieldOutputSchema)
    .mutation(async ({ input, ctx }) => {
      await verifyFormOwner(input.formId, ctx.user.id);

      const { formId, ...data } = input;

      return formService.addField(formId, data);
    }),

  update: protectedProcedure
    .meta({
      openapi: {
        method: "PATCH",
        path: getPath("/:id"),
        tags: TAGS,
        summary: "Update a field",
      },
    })
    .input(
      z.object({
        id: z.string(),
        formId: z.string(),
        label: z.string().min(1).max(300).optional(),
        placeholder: z.string().optional(),
        helpText: z.string().optional(),
        required: z.boolean().optional(),
        options: z.array(fieldOptionSchema).optional(),
        validationRules: z.record(z.unknown()).optional(),
      })
    )
    .output(fieldOutputSchema)
    .mutation(async ({ input, ctx }) => {
      await verifyFormOwner(input.formId, ctx.user.id);

      const { id, formId, ...data } = input;

      const updated = await formService.updateField(id, formId, data);

      if (!updated) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Field not found",
        });
      }

      return updated;
    }),

  delete: protectedProcedure
    .meta({
      openapi: {
        method: "DELETE",
        path: getPath("/:id"),
        tags: TAGS,
        summary: "Delete a field",
      },
    })
    .input(
      z.object({
        id: z.string(),
        formId: z.string(),
      })
    )
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await verifyFormOwner(input.formId, ctx.user.id);

      await formService.deleteField(input.id, input.formId);

      return { success: true };
    }),

  reorder: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/reorder"),
        tags: TAGS,
        summary: "Reorder fields in a form",
      },
    })
    .input(
      z.object({
        formId: z.string(),
        orderedIds: z.array(z.string()),
      })
    )
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await verifyFormOwner(input.formId, ctx.user.id);

      await formService.reorderFields(input.formId, input.orderedIds);

      return { success: true };
    }),
});