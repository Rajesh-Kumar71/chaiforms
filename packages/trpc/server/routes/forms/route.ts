import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../../trpc";
import { generatePath } from "../../utils/path-generator";
import { TRPCError } from "@trpc/server";
import FormService from "@repo/services/form";

const TAGS = ["Forms"];
const getPath = generatePath("/forms");

const formService = new FormService();

const formSchema = z.object({
  id: z.string(),
  creatorId: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  slug: z.string(),
  status: z.enum(["draft", "published", "archived"]),
  visibility: z.enum(["public", "unlisted"]),
  expiresAt: z.date().nullable(),
  responseLimit: z.number().nullable(),
  settings: z.record(z.unknown()),
  publishedAt: z.date().nullable(),
  createdAt: z.date().nullable(),
  updatedAt: z.date().nullable(),
});

const fieldSchema = z.object({
  id: z.string(),
  formId: z.string(),
  type: z.enum([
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
  ]),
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

export const formsRouter = router({
  listPublic: publicProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/public"),
        tags: TAGS,
        summary: "List all public published forms",
      },
    })
    .input(
      z.object({
        limit: z.number().min(1).max(50).default(20),
        offset: z.number().default(0),
      })
    )
    .output(z.array(formSchema))
    .query(async ({ input }) => {
      return formService.getPublicForms(input.limit, input.offset);
    }),

  getBySlug: publicProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/slug/:slug"),
        tags: TAGS,
        summary: "Get a published form by its slug",
      },
    })
    .input(z.object({ slug: z.string() }))
    .output(
      z.object({
        form: formSchema,
        fields: z.array(fieldSchema),
      })
    )
    .query(async ({ input }) => {
      const form = await formService.getFormBySlug(input.slug);

      if (!form) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Form not found",
        });
      }

      if (form.status !== "published") {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "This form is not available",
        });
      }

      if (form.expiresAt && new Date() > form.expiresAt) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "This form has expired and is no longer accepting responses",
        });
      }

      const fields = await formService.getFormFields(form.id);

      return { form, fields };
    }),

  list: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/"),
        tags: TAGS,
        summary: "List all forms for the logged in creator",
      },
    })
    .input(z.undefined())
    .output(z.array(formSchema))
    .query(async ({ ctx }) => {
      return formService.getCreatorForms(ctx.user.id);
    }),

  getById: protectedProcedure
    .meta({
      openapi: {
        method: "GET",
        path: getPath("/:id"),
        tags: TAGS,
        summary: "Get a single form with its fields",
      },
    })
    .input(z.object({ id: z.string() }))
    .output(
      z.object({
        form: formSchema,
        fields: z.array(fieldSchema),
      })
    )
    .query(async ({ input, ctx }) => {
      const form = await formService.getFormById(input.id);

      if (!form || form.creatorId !== ctx.user.id) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Form not found",
        });
      }

      const fields = await formService.getFormFields(form.id);

      return { form, fields };
    }),

  create: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/"),
        tags: TAGS,
        summary: "Create a new form",
      },
    })
    .input(
      z.object({
        title: z.string().min(1, "Title is required").max(200),
        description: z.string().optional(),
        visibility: z.enum(["public", "unlisted"]).default("unlisted"),
        slug: z
          .string()
          .regex(
            /^[a-z0-9-]+$/,
            "Slug can only have lowercase letters, numbers and hyphens"
          )
          .optional(),
      })
    )
    .output(formSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        return await formService.createForm(ctx.user.id, input);
      } catch (err) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: err instanceof Error ? err.message : "Could not create form",
        });
      }
    }),

  update: protectedProcedure
    .meta({
      openapi: {
        method: "PATCH",
        path: getPath("/:id"),
        tags: TAGS,
        summary: "Update a form",
      },
    })
    .input(
      z.object({
        id: z.string(),
        title: z.string().min(1).max(200).optional(),
        description: z.string().optional(),
        visibility: z.enum(["public", "unlisted"]).optional(),
        slug: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .optional(),
        settings: z.record(z.unknown()).optional(),
        expiresAt: z.date().optional(),
        responseLimit: z.number().min(1).optional(),
      })
    )
    .output(formSchema)
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;

      try {
        const updated = await formService.updateForm(id, ctx.user.id, data);

        if (!updated) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
        }

        return updated;
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: err instanceof Error ? err.message : "Could not update form",
        });
      }
    }),

  publish: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/:id/publish"),
        tags: TAGS,
        summary: "Publish a form",
      },
    })
    .input(z.object({ id: z.string() }))
    .output(formSchema)
    .mutation(async ({ input, ctx }) => {
      const form = await formService.getFormById(input.id);

      if (!form || form.creatorId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
      }

      const fields = await formService.getFormFields(input.id);

      if (fields.length === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Add at least one field before publishing",
        });
      }

      const updated = await formService.publishForm(input.id, ctx.user.id);

      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
      }

      return updated;
    }),

  unpublish: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/:id/unpublish"),
        tags: TAGS,
        summary: "Unpublish a form",
      },
    })
    .input(z.object({ id: z.string() }))
    .output(formSchema)
    .mutation(async ({ input, ctx }) => {
      const updated = await formService.unpublishForm(input.id, ctx.user.id);

      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
      }

      return updated;
    }),

  delete: protectedProcedure
    .meta({
      openapi: {
        method: "DELETE",
        path: getPath("/:id"),
        tags: TAGS,
        summary: "Delete a form and all its responses",
      },
    })
    .input(z.object({ id: z.string() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const form = await formService.getFormById(input.id);

      if (!form || form.creatorId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
      }

      await formService.deleteForm(input.id, ctx.user.id);

      return { success: true };
    }),

  clone: protectedProcedure
    .meta({
      openapi: {
        method: "POST",
        path: getPath("/:id/clone"),
        tags: TAGS,
        summary: "Clone a form",
      },
    })
    .input(z.object({ id: z.string() }))
    .output(formSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        return await formService.cloneForm(input.id, ctx.user.id);
      } catch (err) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: err instanceof Error ? err.message : "Could not clone form",
        });
      }
    }),
});