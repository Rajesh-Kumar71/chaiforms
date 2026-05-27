import { config } from "dotenv";
import { join } from "path";

config({ path: join(process.cwd(), ".env") });

import * as bcrypt from "bcryptjs";
import { db } from "../index";
import {
  usersTable,
  formsTable,
  formFieldsTable,
  formResponsesTable,
  responseAnswersTable,
} from "../schema";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("seeding demo data...");

  await db.delete(usersTable).where(eq(usersTable.email, "demo@chaiforms.dev"));

  const passwordHash = await bcrypt.hash("Demo@1234", 12);

  const [demoUser] = await db
    .insert(usersTable)
    .values({
      fullName: "Demo Creator",
      email: "demo@chaiforms.dev",
      passwordHash,
      emailVerified: true,
    })
    .returning();

  console.log("created demo user: demo@chaiforms.dev / Demo@1234");

  async function createForm(
    formData: {
      title: string;
      description: string;
      slug: string;
      visibility: "public" | "unlisted";
    },
    fields: {
      type:
        | "short_text"
        | "long_text"
        | "email"
        | "number"
        | "single_select"
        | "multi_select"
        | "checkbox"
        | "rating"
        | "date"
        | "dropdown";
      label: string;
      required?: boolean;
      options?: { label: string; value: string }[];
    }[]
  ) {
    const [form] = await db
      .insert(formsTable)
      .values({
        creatorId: demoUser!.id,
        title: formData.title,
        description: formData.description,
        slug: formData.slug,
        status: "published",
        visibility: formData.visibility,
        publishedAt: new Date(),
        settings: {
          notifyCreator: false,
          thankYouMessage: "Thanks for your response!",
          submitButtonText: "Submit",
        },
      })
      .returning();

    const insertedFields = await db
      .insert(formFieldsTable)
      .values(
        fields.map((f, i) => ({
          formId: form!.id,
          type: f.type,
          label: f.label,
          required: f.required ?? false,
          order: i,
          options: f.options ?? [],
          validationRules: {},
        }))
      )
      .returning();

    return { form: form!, fields: insertedFields };
  }

  const { form: mondayForm, fields: mondayFields } = await createForm(
    {
      title: "Monday Morning Feelings Poll",
      description:
        "A totally scientific survey about your emotional state every Monday. Results will not be shared with HR. Probably.",
      slug: "monday-morning-feelings",
      visibility: "public",
    },
    [
      {
        type: "single_select",
        label: "How do you feel about Mondays?",
        required: true,
        options: [
          { label: "Hate it", value: "hate" },
          { label: "Strongly hate it", value: "strongly_hate" },
          { label: "Aggressively hate it", value: "aggressively_hate" },
          { label: "Already sent my resignation letter", value: "resigned" },
        ],
      },
      {
        type: "rating",
        label: "Rate your will to live at 9am on a Monday (1 = barely conscious, 5 = suspiciously cheerful)",
        required: true,
      },
      {
        type: "multi_select",
        label: "What is your Monday survival strategy?",
        options: [
          { label: "Coffee", value: "coffee" },
          { label: "More coffee", value: "more_coffee" },
          { label: "Pretending to be busy", value: "pretending" },
          { label: "Crying in the bathroom", value: "crying" },
          { label: "Watching the clock", value: "clock" },
        ],
      },
      {
        type: "single_select",
        label: "What is your first thought when the alarm goes off?",
        options: [
          { label: "Let's go, new week new me!", value: "positive" },
          { label: "5 more minutes", value: "5_min" },
          { label: "Maybe I'm sick today", value: "sick" },
          { label: "I should quit and become a farmer", value: "farmer" },
        ],
      },
      {
        type: "checkbox",
        label: "Did you actually do anything productive before 11am?",
      },
      {
        type: "number",
        label: "How many cups of chai/coffee did you need to function today?",
      },
      {
        type: "long_text",
        label: "Describe your Monday morning in exactly three words (lying is allowed)",
      },
    ]
  );

  const { form: avengersForm, fields: avengersFields } = await createForm(
    {
      title: "Which Avenger Are You At Work?",
      description:
        "Finally, a performance review that actually makes sense. Find out which Avenger matches your work personality. No infinity stones required.",
      slug: "which-avenger-at-work",
      visibility: "public",
    },
    [
      {
        type: "single_select",
        label: "How do you handle a project deadline?",
        required: true,
        options: [
          { label: "Built a plan 3 weeks ago and executed perfectly", value: "iron_man" },
          { label: "Show up at the last second and somehow save everything", value: "strange" },
          { label: "Smash through it with brute force and energy drinks", value: "hulk" },
          { label: "Quietly handled it while everyone else was panicking", value: "natasha" },
        ],
      },
      {
        type: "single_select",
        label: "A colleague makes a terrible decision in a meeting. You:",
        options: [
          { label: "Interrupt and explain why they are wrong with slides", value: "tony" },
          { label: "Say nothing but fix it silently later", value: "steve" },
          { label: "Laugh and watch it unfold", value: "thor" },
          { label: "Open a portal to a better timeline", value: "strange2" },
        ],
      },
      {
        type: "rating",
        label: "How would you rate your teamwork skills? (Be honest, we can tell)",
        required: true,
      },
      {
        type: "single_select",
        label: "What is your superpower at work?",
        options: [
          { label: "Sarcasm and a functioning arc reactor", value: "iron_man2" },
          { label: "Showing up on time and having a plan", value: "cap" },
          { label: "Solving problems nobody else understands", value: "banner" },
          { label: "Making everyone feel guilty about their choices", value: "wanda" },
        ],
      },
      {
        type: "single_select",
        label: "Your manager asks for an update on your task. You say:",
        options: [
          { label: "Here is a 47 slide deck I prepared this morning", value: "prep" },
          { label: "Done. Already deployed. You're welcome.", value: "done" },
          { label: "I am still calculating the optimal approach", value: "thinking" },
          { label: "What task?", value: "what" },
        ],
      },
      {
        type: "checkbox",
        label: "Have you ever fixed a production bug while everyone else was in a meeting about fixing the bug?",
      },
      {
        type: "long_text",
        label: "Write your own Avenger origin story (work edition, max one paragraph)",
      },
    ]
  );

  const { form: amongUsForm, fields: amongUsFields } = await createForm(
    {
      title: "Among Us But It's Your Office",
      description:
        "Someone on your team is the impostor. They attend all the meetings, reply to all the emails, and have never actually shipped anything. This form will help identify them.",
      slug: "among-us-office-edition",
      visibility: "public",
    },
    [
      {
        type: "single_select",
        label: "How often does your team call emergency meetings?",
        required: true,
        options: [
          { label: "Never, we trust each other", value: "never" },
          { label: "Once a week, just to check vibes", value: "weekly" },
          { label: "Daily, someone is always sus", value: "daily" },
          { label: "We are permanently in a meeting", value: "always" },
        ],
      },
      {
        type: "single_select",
        label: "What does the impostor on your team do?",
        options: [
          { label: "Attends every standup but nobody knows what they do", value: "mystery" },
          { label: "Replies to emails with just 'noted'", value: "noted" },
          { label: "Always 'almost done' for three sprints in a row", value: "almost" },
          { label: "Joins the call, says nothing, leaves", value: "ghost" },
        ],
      },
      {
        type: "rating",
        label: "Rate the level of suspicion in your current team (1 = totally chill, 5 = everyone is the impostor)",
        required: true,
      },
      {
        type: "multi_select",
        label: "Which tasks have you been assigned as your 'crewmate duties'?",
        options: [
          { label: "Fix the bug nobody else can reproduce", value: "bug" },
          { label: "Update the documentation (the horror)", value: "docs" },
          { label: "Review PRs that have 47 files changed", value: "pr" },
          { label: "Onboard the new intern", value: "intern" },
          { label: "Respond to that one client email everyone is avoiding", value: "client" },
        ],
      },
      {
        type: "single_select",
        label: "You got voted out of the last project. What actually happened?",
        options: [
          { label: "Politics. Pure politics.", value: "politics" },
          { label: "I was too efficient and it made others uncomfortable", value: "efficient" },
          { label: "I asked too many questions in planning", value: "questions" },
          { label: "Honestly I have no idea I was not paying attention", value: "distracted" },
        ],
      },
      {
        type: "checkbox",
        label: "Have you ever reported someone to HR by accident during a team vote?",
      },
      {
        type: "long_text",
        label: "Describe the most sus thing a teammate has ever done (names optional, details mandatory)",
      },
    ]
  );

  const { form: workingForm, fields: workingFields } = await createForm(
    {
      title: "Are You Actually Working Right Now?",
      description:
        "This is a confidential survey. Your manager cannot see your answers. (We cannot guarantee this.)",
      slug: "are-you-actually-working",
      visibility: "unlisted",
    },
    [
      {
        type: "single_select",
        label: "What are you actually doing right now?",
        required: true,
        options: [
          { label: "Working, obviously", value: "working" },
          { label: "Pretending to work", value: "pretending" },
          { label: "Filling out random forms online", value: "forms" },
          { label: "All of the above simultaneously", value: "all" },
        ],
      },
      {
        type: "number",
        label: "How many browser tabs do you have open right now? (Be honest)",
        required: true,
      },
      {
        type: "checkbox",
        label: "Are you in a meeting while filling out this form?",
      },
      {
        type: "single_select",
        label: "When did you last actually complete a task?",
        options: [
          { label: "This morning", value: "morning" },
          { label: "Yesterday, I think", value: "yesterday" },
          { label: "Sometime last sprint", value: "sprint" },
          { label: "The concept of 'done' is a social construct", value: "philosophical" },
        ],
      },
      {
        type: "multi_select",
        label: "What apps are running in the background right now?",
        options: [
          { label: "Slack (muted)", value: "slack" },
          { label: "YouTube (very low volume)", value: "youtube" },
          { label: "Twitter / X", value: "twitter" },
          { label: "A game I can alt-tab out of quickly", value: "game" },
          { label: "Nothing suspicious at all", value: "nothing" },
        ],
      },
      {
        type: "rating",
        label: "How productive do you feel right now? (1 = a rock, 5 = I have fooled everyone)",
      },
      {
        type: "long_text",
        label: "Write a convincing excuse for why you were not productive today. We will review and grade it.",
      },
    ]
  );

  console.log("created 4 forms (3 public, 1 unlisted)");

  async function addResponse(
    formId: string,
    answers: { fieldId: string; value: string }[],
    daysAgo: number
  ) {
    const submittedAt = new Date();
    submittedAt.setDate(submittedAt.getDate() - daysAgo);

    const [response] = await db
      .insert(formResponsesTable)
      .values({ formId, submittedAt })
      .returning();

    await db.insert(responseAnswersTable).values(
      answers.map((a) => ({
        responseId: response!.id,
        fieldId: a.fieldId,
        value: a.value,
      }))
    );
  }

  await addResponse(
    mondayForm.id,
    [
      { fieldId: mondayFields[0]!.id, value: "aggressively_hate" },
      { fieldId: mondayFields[1]!.id, value: "2" },
      { fieldId: mondayFields[2]!.id, value: JSON.stringify(["coffee", "more_coffee", "clock"]) },
      { fieldId: mondayFields[3]!.id, value: "sick" },
      { fieldId: mondayFields[4]!.id, value: "false" },
      { fieldId: mondayFields[5]!.id, value: "4" },
    ],
    1
  );

  await addResponse(
    mondayForm.id,
    [
      { fieldId: mondayFields[0]!.id, value: "strongly_hate" },
      { fieldId: mondayFields[1]!.id, value: "1" },
      { fieldId: mondayFields[2]!.id, value: JSON.stringify(["crying", "pretending"]) },
      { fieldId: mondayFields[3]!.id, value: "farmer" },
      { fieldId: mondayFields[4]!.id, value: "false" },
      { fieldId: mondayFields[5]!.id, value: "6" },
    ],
    3
  );

  await addResponse(
    mondayForm.id,
    [
      { fieldId: mondayFields[0]!.id, value: "hate" },
      { fieldId: mondayFields[1]!.id, value: "3" },
      { fieldId: mondayFields[2]!.id, value: JSON.stringify(["coffee", "pretending"]) },
      { fieldId: mondayFields[3]!.id, value: "5_min" },
      { fieldId: mondayFields[4]!.id, value: "true" },
      { fieldId: mondayFields[5]!.id, value: "2" },
    ],
    7
  );

  await addResponse(
    avengersForm.id,
    [
      { fieldId: avengersFields[0]!.id, value: "strange" },
      { fieldId: avengersFields[1]!.id, value: "thor" },
      { fieldId: avengersFields[2]!.id, value: "3" },
      { fieldId: avengersFields[3]!.id, value: "banner" },
      { fieldId: avengersFields[4]!.id, value: "done" },
      { fieldId: avengersFields[5]!.id, value: "true" },
    ],
    2
  );

  await addResponse(
    avengersForm.id,
    [
      { fieldId: avengersFields[0]!.id, value: "iron_man" },
      { fieldId: avengersFields[1]!.id, value: "tony" },
      { fieldId: avengersFields[2]!.id, value: "4" },
      { fieldId: avengersFields[3]!.id, value: "iron_man2" },
      { fieldId: avengersFields[4]!.id, value: "prep" },
      { fieldId: avengersFields[5]!.id, value: "false" },
    ],
    5
  );

  await addResponse(
    avengersForm.id,
    [
      { fieldId: avengersFields[0]!.id, value: "hulk" },
      { fieldId: avengersFields[1]!.id, value: "steve" },
      { fieldId: avengersFields[2]!.id, value: "2" },
      { fieldId: avengersFields[3]!.id, value: "wanda" },
      { fieldId: avengersFields[4]!.id, value: "what" },
      { fieldId: avengersFields[5]!.id, value: "true" },
    ],
    9
  );

  await addResponse(
    amongUsForm.id,
    [
      { fieldId: amongUsFields[0]!.id, value: "daily" },
      { fieldId: amongUsFields[1]!.id, value: "noted" },
      { fieldId: amongUsFields[2]!.id, value: "5" },
      { fieldId: amongUsFields[3]!.id, value: JSON.stringify(["bug", "pr", "client"]) },
      { fieldId: amongUsFields[4]!.id, value: "politics" },
      { fieldId: amongUsFields[5]!.id, value: "false" },
    ],
    1
  );

  await addResponse(
    amongUsForm.id,
    [
      { fieldId: amongUsFields[0]!.id, value: "always" },
      { fieldId: amongUsFields[1]!.id, value: "almost" },
      { fieldId: amongUsFields[2]!.id, value: "4" },
      { fieldId: amongUsFields[3]!.id, value: JSON.stringify(["docs", "intern"]) },
      { fieldId: amongUsFields[4]!.id, value: "efficient" },
      { fieldId: amongUsFields[5]!.id, value: "true" },
    ],
    4
  );

  await addResponse(
    workingForm.id,
    [
      { fieldId: workingFields[0]!.id, value: "forms" },
      { fieldId: workingFields[1]!.id, value: "23" },
      { fieldId: workingFields[2]!.id, value: "true" },
      { fieldId: workingFields[3]!.id, value: "sprint" },
      { fieldId: workingFields[4]!.id, value: JSON.stringify(["slack", "youtube", "game"]) },
      { fieldId: workingFields[5]!.id, value: "2" },
    ],
    1
  );

  await addResponse(
    workingForm.id,
    [
      { fieldId: workingFields[0]!.id, value: "all" },
      { fieldId: workingFields[1]!.id, value: "47" },
      { fieldId: workingFields[2]!.id, value: "true" },
      { fieldId: workingFields[3]!.id, value: "philosophical" },
      { fieldId: workingFields[4]!.id, value: JSON.stringify(["twitter", "nothing"]) },
      { fieldId: workingFields[5]!.id, value: "5" },
    ],
    2
  );

  console.log("seeded responses across all 4 forms");
  console.log("");
  console.log("done!");
  console.log("  demo login  : demo@chaiforms.dev / Demo@1234");
  console.log("  public forms: monday-morning-feelings, which-avenger-at-work, among-us-office-edition");
  console.log("  unlisted    : are-you-actually-working (direct link only)");

  process.exit(0);
}

seed().catch((err) => {
  console.error("seed failed:", err);
  process.exit(1);
});