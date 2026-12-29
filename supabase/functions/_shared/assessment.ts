// The "2-minute" questions a family can answer after sending an inquiry.
//
// One definition, used by the website form (src/pages/NextSteps.tsx), the
// lead-next-step function that saves the answers, the team email, and the
// admin. Pure code: no Deno or browser APIs.

export interface AssessmentQuestion {
  id: string;
  label: string;
  /** Short label for the admin and the team email. */
  shortLabel: string;
  help?: string;
  type: "one" | "many" | "text";
  options?: readonly string[];
}

export const ASSESSMENT_QUESTIONS: readonly AssessmentQuestion[] = [
  {
    id: "who",
    label: "Who needs care?",
    shortLabel: "Who needs care",
    type: "one",
    options: ["My mom", "My dad", "Both parents", "My spouse or partner", "Myself", "Someone else"],
  },
  {
    id: "help",
    label: "What do they need help with?",
    shortLabel: "Help needed",
    help: "Choose all that apply.",
    type: "many",
    options: [
      "Bathing or dressing",
      "Using the bathroom",
      "Walking or getting up",
      "Taking medicine",
      "Meals and housekeeping",
      "Help during the night",
      "Not sure yet",
    ],
  },
  {
    id: "memory",
    label: "Are there any memory concerns?",
    shortLabel: "Memory",
    type: "one",
    options: [
      "No concerns",
      "Some forgetfulness",
      "Diagnosed with dementia or Alzheimer's",
      "Wanders or gets lost",
      "Not sure",
    ],
  },
  {
    id: "timing",
    label: "How soon do you need a place?",
    shortLabel: "Timing",
    type: "one",
    options: ["Immediately", "Within 30 days", "1-3 months", "Just researching"],
  },
  {
    id: "area",
    label: "What area would work best?",
    shortLabel: "Area",
    help: "A city, a ZIP code, or \"near my house in Roseville\" is fine.",
    type: "text",
  },
  {
    id: "budget",
    label: "About how much can you spend each month?",
    shortLabel: "Budget",
    help: "A rough guess is fine. You can change it later.",
    type: "one",
    options: [
      "Under $3,000 / mo",
      "$3,000 – $4,500 / mo",
      "$4,500 – $6,000 / mo",
      "$6,000 – $8,000 / mo",
      "$8,000+ / mo",
      "Not sure yet",
    ],
  },
];

export type AssessmentAnswers = Record<string, string | string[]>;

const MAX_TEXT = 200;

/** Keep only known questions and offered options. Null when nothing is left. */
export function cleanAnswers(raw: unknown): AssessmentAnswers | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const input = raw as Record<string, unknown>;
  const out: AssessmentAnswers = {};
  for (const q of ASSESSMENT_QUESTIONS) {
    const value = Object.prototype.hasOwnProperty.call(input, q.id) ? input[q.id] : undefined;
    if (q.type === "one") {
      if (typeof value === "string" && q.options!.includes(value)) out[q.id] = value;
    } else if (q.type === "many") {
      if (Array.isArray(value)) {
        const picked = q.options!.filter((o) => value.includes(o));
        if (picked.length) out[q.id] = picked;
      }
    } else if (typeof value === "string") {
      const text = value.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
      if (text) out[q.id] = text;
    }
  }
  return Object.keys(out).length ? out : null;
}

/** [label, answer] pairs in question order, for the admin and team email. */
export function describeAnswers(answers: AssessmentAnswers | null | undefined): Array<[string, string]> {
  if (!answers) return [];
  return ASSESSMENT_QUESTIONS.flatMap((q): Array<[string, string]> => {
    const value = answers[q.id];
    if (!value) return [];
    return [[q.shortLabel, Array.isArray(value) ? value.join(", ") : value]];
  });
}

/** Start the form from what the family already told us in the inquiry. */
export function prefillFromLead(lead: {
  relationship?: string | null;
  move_in_timeline?: string | null;
  budget_range?: string | null;
  inquiry_for_city?: string | null;
}): AssessmentAnswers {
  const who: Record<string, string> = { Self: "Myself", Spouse: "My spouse or partner" };
  return (
    cleanAnswers({
      who: who[lead.relationship ?? ""],
      timing: lead.move_in_timeline,
      area: lead.inquiry_for_city,
      budget: lead.budget_range,
    }) ?? {}
  );
}
