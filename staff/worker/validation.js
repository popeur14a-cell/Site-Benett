export const ENUMS = {
  galleries: {
    status: ["to_research", "to_contact", "contacted", "awaiting_reply", "follow_up", "in_discussion", "interested", "partnership", "declined", "archived"],
  },
  messages: { status: ["new", "to_process", "in_progress", "replied", "archived"] },
  tasks: { status: ["open", "in_progress", "done", "cancelled"] },
  interactions: { kind: ["email", "call", "meeting", "note", "other"] },
  documents: { category: ["biography", "portfolio", "artistic_file", "catalogue", "photographs", "administrative", "correspondence", "press", "other"] },
};

const RULES = {
  galleries: {
    name: ["text", 160], website: ["url", 300], address: ["text", 240], city: ["text", 120], country: ["text", 120],
    email: ["email", 254], manager_name: ["text", 160], specialties: ["text", 500], gallery_type: ["text", 100], notes: ["text", 5000],
    status: ["enum", "status"], priority: ["priority"], date_added: ["date"], first_contact_at: ["date"], last_interaction_at: ["date"], next_followup_at: ["date"],
  },
  contacts: { gallery_id: ["uuid"], name: ["text", 160], role: ["text", 120], email: ["email", 254], phone: ["text", 60], notes: ["text", 3000] },
  messages: {
    gallery_id: ["uuid"], contact_id: ["uuid"], sender_name: ["text", 160], sender_email: ["email", 254], subject: ["text", 240],
    body: ["text", 15000], received_at: ["date_required"], status: ["enum", "status"], internal_notes: ["text", 5000],
  },
  tasks: {
    gallery_id: ["uuid"], contact_id: ["uuid"], message_id: ["uuid"], title: ["text", 200], description: ["text", 3000], due_at: ["date"],
    priority: ["priority"], status: ["enum", "status"], notes: ["text", 3000],
  },
  interactions: {
    gallery_id: ["uuid"], contact_id: ["uuid"], kind: ["enum", "kind"], summary: ["text", 3000], occurred_at: ["date_required"],
  },
};
const REQUIRED = {
  galleries: ["name"], contacts: ["name"],
  messages: ["sender_name", "sender_email", "subject", "body", "received_at"],
  tasks: ["title"], interactions: ["summary", "occurred_at", "kind"],
};

export function validateRecord(type, input, { partial = false } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, error: "Le formulaire est invalide." };
  const rules = RULES[type];
  if (!rules) return { ok: false, error: "Type de donnée inconnu." };
  const keys = Object.keys(input);
  if (keys.some((key) => !Object.hasOwn(rules, key))) return { ok: false, error: "Le formulaire contient un champ non autorisé." };
  const value = {};
  for (const [field, rule] of Object.entries(rules)) {
    if (!Object.hasOwn(input, field)) {
      if (!partial && REQUIRED[type].includes(field)) {
        return { ok: false, error: `Le champ ${field} est obligatoire.` };
      }
      continue;
    }
    let raw = input[field];
    if (raw === "" || raw === null) {
      if (!partial && REQUIRED[type].includes(field)) return { ok: false, error: `Le champ ${field} est obligatoire.` };
      value[field] = null;
      continue;
    }
    const [kind, arg] = rule;
    if (kind === "text") {
      /* eslint-disable no-control-regex -- reject control bytes in user-supplied fields and filenames */
      if (typeof raw !== "string" || raw.length > arg || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(raw)) return { ok: false, error: `Le champ ${field} contient une valeur invalide ou trop longue.` };
      raw = raw.trim();
      if (!raw && ["name", "sender_name", "title", "summary"].includes(field)) return { ok: false, error: `Le champ ${field} est obligatoire.` };
      value[field] = raw || null;
    } else if (kind === "email") {
      if (typeof raw !== "string" || raw.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(raw)) return { ok: false, error: `L’adresse e-mail du champ ${field} est invalide.` };
      value[field] = raw.trim().toLowerCase();
    } else if (kind === "url") {
      if (typeof raw !== "string" || raw.length > arg) return { ok: false, error: `L’adresse du site est trop longue.` };
      try {
        const parsed = new URL(raw);
        if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error("Invalid URL");
        value[field] = parsed.toString();
      } catch {
        return { ok: false, error: "Le site doit utiliser une adresse http ou https valide." };
      }
    } else if (kind === "uuid") {
      if (typeof raw !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(raw)) return { ok: false, error: `La référence ${field} est invalide.` };
      value[field] = raw;
    } else if (kind === "date" || kind === "date_required") {
      if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/u.test(raw) || Number.isNaN(Date.parse(raw))) return { ok: false, error: `La date ${field} est invalide.` };
      value[field] = raw;
    } else if (kind === "enum") {
      if (!ENUMS[type][arg].includes(raw)) return { ok: false, error: `La valeur du champ ${field} n’est pas autorisée.` };
      value[field] = raw;
    } else if (kind === "priority") {
      const number = Number(raw);
      if (!Number.isInteger(number) || number < 1 || number > 5) return { ok: false, error: "La priorité doit être comprise entre 1 et 5." };
      value[field] = number;
    }
  }
  return { ok: true, value };
}

export function csvCell(value) {
  const clean = value == null ? "" : String(value).replace(/[\u0000-\u001F\u007F]/gu, " ");
  return `"${clean.replaceAll('"', '""')}"`;
}

export function safeFileName(value) {
  return String(value || "document").normalize("NFKC").replace(/[\\/:*?"<>|\u0000-\u001F]/gu, "_").slice(0, 160) || "document";
}
