import { db } from "@repo/database";
import {
  formsTable,
  formFieldsTable,
  formResponsesTable,
  responseAnswersTable,
  SelectFormField,
} from "@repo/database/schema";
import { eq, and, desc, asc, count, sql } from "drizzle-orm";

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 50);

  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}

class FormService {
  async createForm(
    creatorId: string,
    data: {
      title: string;
      description?: string;
      visibility?: "public" | "unlisted";
      slug?: string;
    },
  ) {
    let slug = data.slug ?? makeSlug(data.title);

    const existing = await db
      .select({ id: formsTable.id })
      .from(formsTable)
      .where(eq(formsTable.slug, slug))
      .limit(1);

    if (existing.length > 0) {
      slug = makeSlug(data.title);
    }

    const [form] = await db
      .insert(formsTable)
      .values({
        creatorId,
        title: data.title,
        description: data.description,
        slug,
        visibility: data.visibility ?? "unlisted",
        settings: {
          notifyCreator: true,
          thankYouMessage: "Thank you for your response!",
          submitButtonText: "Submit",
        },
      })
      .returning();

    return form!;
  }

  async getFormById(id: string) {
    const [form] = await db
      .select()
      .from(formsTable)
      .where(eq(formsTable.id, id))
      .limit(1);

    return form ?? null;
  }

  async getFormBySlug(slug: string) {
    const [form] = await db
      .select()
      .from(formsTable)
      .where(eq(formsTable.slug, slug))
      .limit(1);

    return form ?? null;
  }

  async getCreatorForms(creatorId: string) {
    return db
      .select()
      .from(formsTable)
      .where(eq(formsTable.creatorId, creatorId))
      .orderBy(desc(formsTable.createdAt));
  }

  async getPublicForms(limit = 20, offset = 0) {
    return db
      .select()
      .from(formsTable)
      .where(
        and(
          eq(formsTable.visibility, "public"),
          eq(formsTable.status, "published")
        )
      )
      .orderBy(desc(formsTable.publishedAt))
      .limit(limit)
      .offset(offset);
  }

  async updateForm(
    id: string,
    creatorId: string,
    data: Partial<{
      title: string;
      description: string;
      visibility: "public" | "unlisted";
      slug: string;
      settings: Record<string, unknown>;
      expiresAt: Date;
      responseLimit: number;
    }>,
  ) {
    if (data.slug) {
      const existing = await db
        .select({ id: formsTable.id })
        .from(formsTable)
        .where(
          and(
            eq(formsTable.slug, data.slug),
            sql`${formsTable.id} != ${id}`
          )
        )
        .limit(1);

      if (existing.length > 0) {
        throw new Error("That slug is already taken");
      }
    }

    const [updated] = await db
      .update(formsTable)
      .set(data)
      .where(and(eq(formsTable.id, id), eq(formsTable.creatorId, creatorId)))
      .returning();

    return updated ?? null;
  }

  async publishForm(id: string, creatorId: string) {
    const [updated] = await db
      .update(formsTable)
      .set({ status: "published", publishedAt: new Date() })
      .where(and(eq(formsTable.id, id), eq(formsTable.creatorId, creatorId)))
      .returning();

    return updated ?? null;
  }

  async unpublishForm(id: string, creatorId: string) {
    const [updated] = await db
      .update(formsTable)
      .set({ status: "draft" })
      .where(and(eq(formsTable.id, id), eq(formsTable.creatorId, creatorId)))
      .returning();

    return updated ?? null;
  }

  async deleteForm(id: string, creatorId: string) {
    await db
      .delete(formsTable)
      .where(and(eq(formsTable.id, id), eq(formsTable.creatorId, creatorId)));
  }

  async cloneForm(id: string, creatorId: string) {
    const form = await this.getFormById(id);

    if (!form || form.creatorId !== creatorId) {
      throw new Error("Form not found");
    }

    const fields = await this.getFormFields(id);

    const newForm = await this.createForm(creatorId, {
      title: `${form.title} (Copy)`,
      description: form.description ?? undefined,
      visibility: form.visibility,
    });

    if (fields.length > 0) {
      await db.insert(formFieldsTable).values(
        fields.map((f) => ({
          formId: newForm.id,
          type: f.type,
          label: f.label,
          placeholder: f.placeholder,
          helpText: f.helpText,
          required: f.required,
          order: f.order,
          options: f.options,
          validationRules: f.validationRules,
        })),
      );
    }

    return newForm;
  }

  async getFormFields(formId: string) {
    return db
      .select()
      .from(formFieldsTable)
      .where(eq(formFieldsTable.formId, formId))
      .orderBy(asc(formFieldsTable.order));
  }

  async addField(
    formId: string,
    data: {
      type: SelectFormField["type"];
      label: string;
      placeholder?: string;
      helpText?: string;
      required?: boolean;
      options?: { label: string; value: string }[];
      validationRules?: Record<string, unknown>;
    },
  ) {
    const existing = await this.getFormFields(formId);
    const order = existing.length;

    const [field] = await db
      .insert(formFieldsTable)
      .values({ formId, order, ...data })
      .returning();

    return field!;
  }

  async updateField(
    fieldId: string,
    formId: string,
    data: Partial<{
      label: string;
      placeholder: string;
      helpText: string;
      required: boolean;
      options: { label: string; value: string }[];
      validationRules: Record<string, unknown>;
    }>,
  ) {
    const [updated] = await db
      .update(formFieldsTable)
      .set(data)
      .where(
        and(
          eq(formFieldsTable.id, fieldId),
          eq(formFieldsTable.formId, formId)
        )
      )
      .returning();

    return updated ?? null;
  }

  async deleteField(fieldId: string, formId: string) {
    await db
      .delete(formFieldsTable)
      .where(
        and(
          eq(formFieldsTable.id, fieldId),
          eq(formFieldsTable.formId, formId)
        )
      );
  }

  async reorderFields(formId: string, orderedIds: string[]) {
    await Promise.all(
      orderedIds.map((id, index) =>
        db
          .update(formFieldsTable)
          .set({ order: index })
          .where(
            and(
              eq(formFieldsTable.id, id),
              eq(formFieldsTable.formId, formId)
            )
          ),
      ),
    );
  }

  async submitResponse(
    formId: string,
    answers: { fieldId: string; value?: string; valueJson?: unknown }[],
    meta: {
      respondentEmail?: string;
      ipAddress?: string;
      userAgent?: string;
    },
  ) {
    const [response] = await db
      .insert(formResponsesTable)
      .values({
        formId,
        respondentEmail: meta.respondentEmail,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      })
      .returning();

    if (answers.length > 0) {
      await db.insert(responseAnswersTable).values(
        answers.map((a) => ({
          responseId: response!.id,
          fieldId: a.fieldId,
          value: a.value,
          valueJson: a.valueJson ?? null,
        })),
      );
    }

    return response!;
  }

  async getFormResponses(formId: string, limit = 50, offset = 0) {
    return db
      .select()
      .from(formResponsesTable)
      .where(eq(formResponsesTable.formId, formId))
      .orderBy(desc(formResponsesTable.submittedAt))
      .limit(limit)
      .offset(offset);
  }

  async getResponseWithAnswers(responseId: string) {
    const [response] = await db
      .select()
      .from(formResponsesTable)
      .where(eq(formResponsesTable.id, responseId))
      .limit(1);

    if (!response) return null;

    const answers = await db
      .select()
      .from(responseAnswersTable)
      .where(eq(responseAnswersTable.responseId, responseId));

    return { response, answers };
  }

  async getResponseCount(formId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(formResponsesTable)
      .where(eq(formResponsesTable.formId, formId));

    return Number(result?.count ?? 0);
  }

  async exportResponsesCsv(formId: string): Promise<{ csv: string; filename: string }> {
    const fields = await this.getFormFields(formId);
    const responses = await db
      .select()
      .from(formResponsesTable)
      .where(eq(formResponsesTable.formId, formId))
      .orderBy(asc(formResponsesTable.submittedAt));

    const headers = [
      "Response ID",
      "Submitted At",
      "Respondent Email",
      ...fields.map((f) => f.label),
    ];

    const rows = await Promise.all(
      responses.map(async (resp) => {
        const answers = await db
          .select()
          .from(responseAnswersTable)
          .where(eq(responseAnswersTable.responseId, resp.id));

        const answerMap: Record<string, string> = {};
        for (const a of answers) {
          answerMap[a.fieldId] = a.value ?? JSON.stringify(a.valueJson) ?? "";
        }

        return [
          resp.id,
          resp.submittedAt ? new Date(resp.submittedAt).toISOString() : "",
          resp.respondentEmail ?? "",
          ...fields.map((f) => answerMap[f.id] ?? ""),
        ];
      })
    );

    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const csv = [
      headers.map(escape).join(","),
      ...rows.map((row) => row.map((cell) => escape(String(cell))).join(",")),
    ].join("\n");

    const form = await this.getFormById(formId);
    const filename = `${form?.slug ?? formId}-responses.csv`;

    return { csv, filename };
  }

  async getFormAnalytics(formId: string) {
    const totalResponses = await this.getResponseCount(formId);

    const trend = await db.execute(sql`
      SELECT
        DATE(submitted_at) as date,
        COUNT(*) as count
      FROM form_responses
      WHERE form_id = ${formId}
        AND submitted_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(submitted_at)
      ORDER BY date ASC
    `);

    const fields = await this.getFormFields(formId);

    const fieldBreakdowns: Record<string, { label: string; data: { value: string; count: number }[] }> = {};

    for (const field of fields) {
      const isChartable = [
        "single_select",
        "multi_select",
        "dropdown",
        "rating",
        "checkbox",
      ].includes(field.type);

      if (isChartable) {
        const breakdown = await db.execute(sql`
          SELECT value, COUNT(*) as count
          FROM response_answers
          WHERE field_id = ${field.id}
            AND value IS NOT NULL
          GROUP BY value
          ORDER BY count DESC
          LIMIT 20
        `);

        fieldBreakdowns[field.id] = {
          label: field.label,
          data: (breakdown.rows as { value: string; count: string }[]).map((r) => ({
            value: r.value,
            count: Number(r.count),
          })),
        };
      }
    }

    return {
      totalResponses,
      trend: (trend.rows as { date: string; count: string }[]).map((r) => ({
        date: r.date,
        count: Number(r.count),
      })),
      fieldBreakdowns,
    };
  }

  async getDashboardStats(creatorId: string) {
    const forms = await this.getCreatorForms(creatorId);

    const publishedForms = forms.filter((f) => f.status === "published").length;

    const responseCounts = await Promise.all(
      forms.map(async (f) => ({
        formTitle: f.title,
        formId: f.id,
        formSlug: f.slug,
        count: await this.getResponseCount(f.id),
      })),
    );

    const totalResponses = responseCounts.reduce((sum, r) => sum + r.count, 0);

    const topForms = responseCounts
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      totalForms: forms.length,
      publishedForms,
      totalResponses,
      topForms,
    };
  }
}

export default FormService;