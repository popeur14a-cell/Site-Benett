import { verifyAccessToken } from "./access.js";
import { safeFileName, validateRecord } from "./validation.js";

const TABLES = {
  galleries: { fields: ["name", "website", "address", "city", "country", "email", "manager_name", "specialties", "gallery_type", "notes", "status", "priority", "date_added", "first_contact_at", "last_interaction_at", "next_followup_at"], search: ["name", "city", "country", "email"] },
  contacts: { fields: ["gallery_id", "name", "role", "email", "phone", "notes"], search: ["name", "role", "email"] },
  messages: { fields: ["gallery_id", "contact_id", "sender_name", "sender_email", "subject", "body", "received_at", "status", "internal_notes"], search: ["sender_name", "sender_email", "subject", "body"] },
  tasks: { fields: ["gallery_id", "contact_id", "message_id", "title", "description", "due_at", "priority", "status", "notes"], search: ["title", "description", "notes"] },
  interactions: { fields: ["gallery_id", "contact_id", "kind", "summary", "occurred_at"], search: ["summary", "kind"] },
};

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY", "Permissions-Policy": "camera=(), microphone=(), geolocation=()" };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const MAX_JSON_BYTES = 64 * 1024;
const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain", "application/rtf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]);
const DOC_CATEGORIES = new Set(["biography", "portfolio", "artistic_file", "catalogue", "photographs", "administrative", "correspondence", "press", "other"]);

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}

function nowIso() {
  return new Date().toISOString();
}

function getDb(env) {
  if (!env.DB || typeof env.DB.prepare !== "function") throw new Error("D1 binding is missing.");
  return env.DB;
}

async function bodyJson(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_JSON_BYTES) throw new HttpError(413, "Le formulaire dépasse la taille autorisée.");
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_JSON_BYTES) throw new HttpError(413, "Le formulaire dépasse la taille autorisée.");
  try { return JSON.parse(raw); } catch { throw new HttpError(400, "Le corps JSON est invalide."); }
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function logActivity(db, type, id, action, summary) {
  await db.prepare("INSERT INTO activity_log (id, entity_type, entity_id, action, summary, occurred_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), type, id, action, summary.slice(0, 240), nowIso()).run();
}

async function listRecords(db, type, url) {
  const { fields, search } = TABLES[type];
  const clauses = [];
  const values = [];
  const q = (url.searchParams.get("q") || "").trim().slice(0, 120);
  if (q) {
    clauses.push(`instr(lower(${search.map((field) => `coalesce(${field}, '')`).join(" || ' ' || ")}), lower(?)) > 0`);
    values.push(q);
  }
  const status = (url.searchParams.get("status") || "").trim();
  if (status && ["galleries", "messages", "tasks"].includes(type)) {
    clauses.push("status = ?");
    values.push(status);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const limit = Math.max(1, Math.min(200, Number.parseInt(url.searchParams.get("limit") || "100", 10) || 100));
  const rows = await db.prepare(`SELECT id, ${fields.join(", ")}, created_at, updated_at FROM ${type} ${where} ORDER BY updated_at DESC LIMIT ?`)
    .bind(...values, limit).all();
  return rows.results || [];
}

async function createOrUpdate(request, env, type, id = null) {
  const db = getDb(env);
  const input = await bodyJson(request);
  const result = validateRecord(type, input, { partial: Boolean(id) });
  if (!result.ok) throw new HttpError(400, result.error);
  const timestamp = nowIso();
  if (!id && type === "galleries" && !result.value.date_added) result.value.date_added = timestamp.slice(0, 10);
  if (!id && type === "messages" && !result.value.received_at) result.value.received_at = timestamp;
  if (!id && type === "interactions" && !result.value.occurred_at) result.value.occurred_at = timestamp;
  const fields = Object.keys(result.value);
  if (!fields.length) throw new HttpError(400, "Aucun champ à enregistrer.");
  if (id) {
    const assignments = fields.map((field) => `${field} = ?`).join(", ");
    const values = fields.map((field) => result.value[field]);
    const update = await db.prepare(`UPDATE ${type} SET ${assignments}, updated_at = ? WHERE id = ? RETURNING *`)
      .bind(...values, timestamp, id).first();
    if (!update) throw new HttpError(404, "Cette fiche est introuvable.");
    await logActivity(db, type, id, "updated", `Fiche modifiée : ${type}`);
    return update;
  }
  const keyNames = [...fields, "id", "created_at", "updated_at"];
  const vals = [...fields.map((field) => result.value[field]), crypto.randomUUID(), timestamp, timestamp];
  const insert = await db.prepare(`INSERT INTO ${type} (${keyNames.join(", ")}) VALUES (${keyNames.map(() => "?").join(", ")}) RETURNING *`)
    .bind(...vals).first();
  await logActivity(db, type, insert.id, "created", `Nouvelle fiche : ${type}`);
  return insert;
}

async function deleteRecord(db, type, id) {
  const row = await db.prepare(`DELETE FROM ${type} WHERE id = ? RETURNING id`).bind(id).first();
  if (!row) throw new HttpError(404, "Cette fiche est introuvable.");
  await logActivity(db, type, id, "deleted", `Fiche supprimée : ${type}`);
  return { deleted: true };
}

async function dashboard(db) {
  const count = async (table, clause = "") => {
    const row = await db.prepare(`SELECT COUNT(*) AS total FROM ${table} ${clause}`).first();
    return Number(row?.total || 0);
  };
  const today = new Date().toISOString().slice(0, 10);
  const [galleries, contacts, toContact, contacted, replies, discussions, followupsToday, overdueTasks, inboundMessages, recent] = await Promise.all([
    count("galleries"), count("contacts"), count("galleries", "WHERE status IN ('to_research','to_contact')"),
    count("galleries", "WHERE status IN ('contacted','awaiting_reply','follow_up','in_discussion','interested','partnership')"),
    count("messages", "WHERE status IN ('new','to_process','in_progress','replied')"), count("galleries", "WHERE status IN ('in_discussion','interested')"),
    count("tasks", "WHERE status IN ('open','in_progress') AND due_at LIKE '" + today + "%'"),
    count("tasks", "WHERE status IN ('open','in_progress') AND due_at < '" + today + "'"), count("messages"),
    db.prepare("SELECT id, entity_type, entity_id, action, summary, occurred_at FROM activity_log ORDER BY occurred_at DESC LIMIT 8").all(),
  ]);
  return { galleries, contacts, toContact, contacted, replies, discussions, followupsToday, overdueTasks, inboundMessages, recent: recent.results || [] };
}

async function exportAll(db) {
  const names = [...Object.keys(TABLES), "documents", "activity_log"];
  const data = {};
  for (const name of names) data[name] = (await db.prepare(`SELECT * FROM ${name} ORDER BY rowid`).all()).results || [];
  return { format: "francois-benett-staff-backup-v1", exportedAt: nowIso(), data };
}

async function handleDocuments(request, env, url, segments) {
  const db = getDb(env);
  if (!env.DOCUMENTS) throw new HttpError(503, "Le stockage de documents n’est pas configuré.");
  if (segments.length === 1 && request.method === "GET") {
    const query = (url.searchParams.get("q") || "").trim().slice(0, 120);
    const rows = query
      ? await db.prepare("SELECT id, gallery_id, file_name, mime_type, byte_size, category, created_at FROM documents WHERE instr(lower(file_name || ' ' || category), lower(?)) > 0 ORDER BY created_at DESC LIMIT 200").bind(query).all()
      : await db.prepare("SELECT id, gallery_id, file_name, mime_type, byte_size, category, created_at FROM documents ORDER BY created_at DESC LIMIT 200").all();
    return json(rows.results || []);
  }
  if (segments.length === 1 && request.method === "POST") {
    const contentType = request.headers.get("content-type") || "";
    if (!contentType.startsWith("multipart/form-data;")) throw new HttpError(415, "Envoie un fichier avec le formulaire de téléversement.");
    const declared = Number(request.headers.get("content-length") || 0);
    if (declared > MAX_DOCUMENT_BYTES + 16_384) throw new HttpError(413, "La taille maximale d’un document est de 10 Mo.");
    const form = await request.formData();
    const file = form.get("file");
    const category = String(form.get("category") || "other");
    const galleryId = String(form.get("gallery_id") || "");
    if (!file || typeof file.arrayBuffer !== "function" || file.size < 1 || file.size > MAX_DOCUMENT_BYTES) throw new HttpError(413, "Choisis un document de 1 octet à 10 Mo.");
    if (!MIME_TYPES.has(file.type) || !DOC_CATEGORIES.has(category)) throw new HttpError(400, "Ce format ou cette catégorie de document n’est pas autorisé.");
    if (galleryId && !UUID_PATTERN.test(galleryId)) throw new HttpError(400, "La galerie associée est invalide.");
    const id = crypto.randomUUID();
    const key = `${id}/${safeFileName(file.name)}`;
    await env.DOCUMENTS.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
    const timestamp = nowIso();
    try {
      await db.prepare("INSERT INTO documents (id, gallery_id, object_key, file_name, mime_type, byte_size, category, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, galleryId || null, key, safeFileName(file.name), file.type, file.size, category, timestamp).run();
      await logActivity(db, "documents", id, "created", "Nouveau document ajouté");
    } catch (error) {
      await env.DOCUMENTS.delete(key);
      throw error;
    }
    return json({ id, gallery_id: galleryId || null, file_name: safeFileName(file.name), mime_type: file.type, byte_size: file.size, category, created_at: timestamp }, 201);
  }
  if (segments.length === 2 && !UUID_PATTERN.test(segments[1])) throw new HttpError(400, "Référence de document invalide.");
  if (segments.length === 2 && request.method === "GET") {
    const metadata = await db.prepare("SELECT * FROM documents WHERE id = ?").bind(segments[1]).first();
    if (!metadata) throw new HttpError(404, "Ce document est introuvable.");
    const object = await env.DOCUMENTS.get(metadata.object_key);
    if (!object) throw new HttpError(404, "Le fichier correspondant est introuvable dans le stockage privé.");
    return new Response(object.body, { headers: { ...JSON_HEADERS, "Content-Type": metadata.mime_type, "Content-Length": String(metadata.byte_size), "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(metadata.file_name)}` } });
  }
  if (segments.length === 2 && request.method === "DELETE") {
    const metadata = await db.prepare("SELECT id, object_key FROM documents WHERE id = ?").bind(segments[1]).first();
    if (!metadata) throw new HttpError(404, "Ce document est introuvable.");
    await env.DOCUMENTS.delete(metadata.object_key);
    await db.prepare("DELETE FROM documents WHERE id = ?").bind(metadata.id).run();
    await logActivity(db, "documents", metadata.id, "deleted", "Document supprimé");
    return json({ deleted: true });
  }
  throw new HttpError(405, "Méthode non autorisée.");
}

async function api(request, env, url, identity) {
  const segments = url.pathname.split("/").filter(Boolean).slice(1);
  if (segments[0] === "documents") return handleDocuments(request, env, url, segments);
  if (segments.length === 1 && segments[0] === "me" && request.method === "GET") return json({ email: identity.email });
  if (segments.length === 1 && segments[0] === "dashboard" && request.method === "GET") return json(await dashboard(getDb(env)));
  if (segments.length === 1 && segments[0] === "export" && request.method === "GET") return json(await exportAll(getDb(env)), 200, { "Content-Disposition": "attachment; filename=francois-benett-staff-backup.json" });
  if (segments.length === 1 && segments[0] === "stats" && request.method === "GET") {
    const db = getDb(env);
    const [pipeline, activity] = await Promise.all([
      db.prepare("SELECT status, COUNT(*) AS total FROM galleries GROUP BY status ORDER BY status").all(),
      db.prepare("SELECT substr(occurred_at, 1, 7) AS month, entity_type, action, COUNT(*) AS total FROM activity_log GROUP BY month, entity_type, action ORDER BY month DESC LIMIT 120").all(),
    ]);
    return json({ scope: "prospection", pipeline: pipeline.results || [], activity: activity.results || [], publicSite: { available: false, reason: "Les mesures du site public restent dans Vercel et ne sont pas connectées à l’espace Staff." } });
  }
  const type = segments[0];
  const config = TABLES[type];
  if (!config) throw new HttpError(404, "Cette route Staff n’existe pas.");
  const db = getDb(env);
  if (segments.length === 1 && request.method === "GET") return json(await listRecords(db, type, url));
  if (segments.length === 1 && request.method === "POST") return json(await createOrUpdate(request, env, type), 201);
  if (segments.length === 2 && !UUID_PATTERN.test(segments[1])) throw new HttpError(400, "Référence invalide.");
  if (segments.length === 2 && request.method === "GET") {
    const record = await db.prepare(`SELECT * FROM ${type} WHERE id = ?`).bind(segments[1]).first();
    if (!record) throw new HttpError(404, "Cette fiche est introuvable.");
    return json(record);
  }
  if (segments.length === 2 && request.method === "PATCH") return json(await createOrUpdate(request, env, type, segments[1]));
  if (segments.length === 2 && request.method === "DELETE") return json(await deleteRecord(db, type, segments[1]));
  throw new HttpError(405, "Méthode non autorisée.");
}

function secureStaticHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set("Content-Security-Policy", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; upgrade-insecure-requests");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const assertion = request.headers.get("cf-access-jwt-assertion");
    if (!assertion) return json({ error: "Authentification requise via Cloudflare Access." }, 401);
    let identity;
    try {
      identity = await verifyAccessToken(assertion, env);
    } catch {
      return json({ error: "L’authentification Staff est temporairement indisponible." }, 503);
    }
    if (!identity) return json({ error: "Jeton Access invalide ou compte non autorisé." }, 403);
    if (url.pathname.startsWith("/api/")) {
      if (!env.APP_ORIGIN) return json({ error: "Configuration d’origine absente." }, 503);
      const origin = request.headers.get("origin");
      if ((origin && origin !== env.APP_ORIGIN) || (!origin && !["GET", "HEAD"].includes(request.method))) return json({ error: "Origine non autorisée." }, 403);
      const fetchSite = request.headers.get("sec-fetch-site");
      if (fetchSite && fetchSite !== "same-origin") return json({ error: "Requête inter-origine refusée." }, 403);
      try {
        return await api(request, env, url, identity);
      } catch (error) {
        if (error instanceof HttpError) return json({ error: error.message }, error.status);
        return json({ error: "Une erreur interne est survenue. Aucun détail confidentiel n’a été journalisé." }, 500);
      }
    }
    if (!env.ASSETS) return new Response("Staff static assets are not configured.", { status: 503 });
    const assetRequest = new Request(request);
    assetRequest.headers.set("X-Staff-Identity", identity.email);
    return secureStaticHeaders(await env.ASSETS.fetch(assetRequest));
  },
};
