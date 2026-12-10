/**
 * The client consultation form (from Hair_Salon_Client_Consultation_Form.docx).
 * Clients fill it online after paying for the online consultation; staff see
 * the answers on the booking in the Studio Desk. Client-safe.
 */

export type FormField =
  | { id: string; label: string; kind: "text" | "longtext" | "date"; optional?: boolean; placeholder?: string }
  | { id: string; label: string; kind: "choice" | "multi"; options: readonly string[]; optional?: boolean };

export interface FormSection {
  title: string;
  fields: readonly FormField[];
}

export const CONSULTATION_INTRO =
  "Thank you for choosing our salon! Please fill out this short questionnaire to help us understand your hair goals and personalize your service. All responses are confidential.";

export const CONSULTATION_SECTIONS: readonly FormSection[] = [
  {
    title: "Client Details",
    fields: [
      { id: "fullName", label: "Full name", kind: "text" },
      { id: "phone", label: "Phone number / WhatsApp", kind: "text" },
      { id: "email", label: "Email address", kind: "text", optional: true },
      { id: "visitDate", label: "Date of consultation", kind: "date", optional: true },
      { id: "heardAbout", label: "How did you hear about us?", kind: "choice", options: ["Referral", "Social Media", "Walk-in", "Other"] },
    ],
  },
  {
    title: "Hair History & Routine",
    fields: [
      {
        id: "hairType",
        label: "How would you describe your current hair type?",
        kind: "choice",
        options: ["Natural", "Relaxed", "Locs", "Color-treated", "Transitioning", "Other"],
      },
      { id: "hairLength", label: "Current hair length", kind: "choice", options: ["Short", "Medium", "Long"] },
      { id: "shampoo", label: "Shampoo you use at home", kind: "text", optional: true },
      { id: "conditioner", label: "Conditioner you use at home", kind: "text", optional: true },
      { id: "oilsCreams", label: "Oils / creams you use at home", kind: "text", optional: true },
      { id: "treatments", label: "Treatments you use at home", kind: "text", optional: true },
      {
        id: "salonFrequency",
        label: "How often do you visit a salon or do your hair?",
        kind: "choice",
        options: ["Weekly", "Bi-weekly", "Monthly", "Occasionally"],
      },
      { id: "chemical", label: "Have you had any recent chemical treatments?", kind: "choice", options: ["Yes", "No"] },
      { id: "chemicalWhen", label: "If yes, when?", kind: "text", optional: true },
    ],
  },
  {
    title: "Service Goals & Expectations",
    fields: [
      {
        id: "services",
        label: "What service(s) are you interested in?",
        kind: "multi",
        options: ["Wash & Treatment", "Braids", "Loc Maintenance", "Relaxer", "Coloring", "Haircut", "Other"],
      },
      { id: "goal", label: "What's your goal or inspiration?", kind: "longtext" },
      { id: "referencePhoto", label: "Do you have a reference photo or idea of your desired outcome?", kind: "choice", options: ["Yes", "No"] },
      {
        id: "concerns",
        label: "Do you have any concerns or sensitivities (e.g. scalp tenderness, allergies)? Please explain.",
        kind: "longtext",
        optional: true,
      },
    ],
  },
  {
    title: "Lifestyle & Maintenance",
    fields: [
      {
        id: "maintenanceTime",
        label: "How much time are you willing to spend maintaining your hair weekly?",
        kind: "choice",
        options: ["Less than 30 mins", "30 mins – 1 hour", "Over 1 hour"],
      },
      { id: "maintenanceStyle", label: "Do you prefer low-maintenance or high-maintenance styles?", kind: "choice", options: ["Low", "High", "Open to either"] },
      {
        id: "activities",
        label: "Do you engage in activities that impact your hair?",
        kind: "multi",
        options: ["Swimming", "Gym", "Head covering", "None"],
      },
    ],
  },
  {
    title: "Trust & Follow-up",
    fields: [
      {
        id: "badExperience",
        label: "Have you had any previous bad experiences at a salon you'd like us to be aware of?",
        kind: "longtext",
        optional: true,
      },
      {
        id: "important",
        label: "What's most important to you in a salon experience?",
        kind: "multi",
        options: ["Comfort", "Time management", "Product quality", "Stylist professionalism", "Hair education", "Other"],
      },
      {
        id: "tips",
        label: "Would you like to receive hair care tips, aftercare advice, or product recommendations from us?",
        kind: "choice",
        options: ["Yes", "No"],
      },
      { id: "followUps", label: "Would you like to be contacted for follow-ups or promotions?", kind: "choice", options: ["Yes", "No"] },
    ],
  },
  {
    title: "Submission",
    fields: [{ id: "signature", label: "Type your full name as your signature", kind: "text" }],
  },
];

export const CONSULTATION_FIELDS = CONSULTATION_SECTIONS.flatMap((s) => s.fields);

export type ConsultationAnswers = Record<string, string | string[]>;

/** Keeps only known fields with sensible lengths; returns an error for a missing required answer. */
export function cleanConsultationAnswers(input: unknown): { answers: ConsultationAnswers; error?: string } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const answers: ConsultationAnswers = {};
  for (const f of CONSULTATION_FIELDS) {
    const v = raw[f.id];
    if (f.kind === "multi") {
      const list = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && f.options.includes(x)) : [];
      if (list.length) answers[f.id] = list;
    } else if (f.kind === "choice") {
      if (typeof v === "string" && f.options.includes(v)) answers[f.id] = v;
    } else if (typeof v === "string" && v.trim()) {
      answers[f.id] = v.trim().slice(0, f.kind === "longtext" ? 1500 : 200);
    }
    if (answers[f.id] === undefined && !f.optional) return { answers, error: `Please answer: ${f.label}` };
  }
  return { answers };
}
