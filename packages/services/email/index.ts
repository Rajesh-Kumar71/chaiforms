const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.FROM_EMAIL ?? "noreply@chaiforms.dev";

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

async function sendEmail({ to, subject, html }: SendEmailOptions) {
  if (!RESEND_API_KEY) {
    console.log("─────────────────────────────────────");
    console.log(`[EMAIL] To: ${to}`);
    console.log(`[EMAIL] Subject: ${subject}`);
    console.log("─────────────────────────────────────");
    return { success: true };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to,
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to send email: ${err}`);
  }

  return { success: true };
}

export async function sendNewResponseNotification(opts: {
  creatorEmail: string;
  creatorName: string;
  formTitle: string;
  formSlug: string;
  responseCount: number;
}) {
  return sendEmail({
    to: opts.creatorEmail,
    subject: `New response on "${opts.formTitle}"`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #111;">
        <h2 style="margin-bottom: 4px;">ChaiForms</h2>
        <p style="color: #666; margin-top: 0;">Form Response Notification</p>

        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />

        <p>Hi ${opts.creatorName},</p>
        <p>
          Someone just submitted a response to your form
          <strong>${opts.formTitle}</strong>.
        </p>
        <p>Total responses so far: <strong>${opts.responseCount}</strong></p>

        
          href="${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/dashboard/forms/${opts.formSlug}/responses"
          style="
            display: inline-block;
            margin-top: 16px;
            padding: 10px 20px;
            background: #111;
            color: #fff;
            text-decoration: none;
            border-radius: 6px;
            font-size: 14px;
          "
        >
          View responses
        </a>

        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />
        <p style="font-size: 12px; color: #999;">ChaiForms — Build and share forms easily.</p>
      </div>
    `,
  });
}

export async function sendResponseCopy(opts: {
  respondentEmail: string;
  formTitle: string;
  answers: { label: string; value: string }[];
}) {
  const answersHtml = opts.answers
    .map(
      (a) => `
        <tr>
          <td style="padding: 10px 12px; border-bottom: 1px solid #f0f0f0; color: #555; font-weight: 600; width: 40%;">
            ${a.label}
          </td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #f0f0f0;">
            ${a.value || "—"}
          </td>
        </tr>
      `
    )
    .join("");

  return sendEmail({
    to: opts.respondentEmail,
    subject: `Your response to "${opts.formTitle}"`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #111;">
        <h2 style="margin-bottom: 4px;">ChaiForms</h2>
        <p style="color: #666; margin-top: 0;">Response Confirmation</p>

        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />

        <p>Thanks for submitting <strong>${opts.formTitle}</strong>.</p>
        <p>Here is a copy of your answers:</p>

        <table style="width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 14px;">
          ${answersHtml}
        </table>

        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />
        <p style="font-size: 12px; color: #999;">ChaiForms — Build and share forms easily.</p>
      </div>
    `,
  });
}