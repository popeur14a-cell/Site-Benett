import { createHash } from "node:crypto";
import { buildOwnerEmail } from "./contactEmail.js";
import { safeAnalyzeSpam } from "./contactSpam.js";

const SUBJECTS = {
  artwork: "Demande concernant une œuvre",
  exhibition: "Proposition d’exposition",
  project: "Projet artistique",
  other: "Autre sujet",
};

const MAX_CUSTOM_SUBJECT_LENGTH = 120;
const MAX_MESSAGE_LENGTH = 5000;

const rateLimits = new Map();

function clean(value, maxLength, preserveLineBreaks = false) {
  return typeof value === "string"
    ? [...value]
      .filter((character) => {
        const code = character.charCodeAt(0);
        return (code > 31 && code !== 127) || (preserveLineBreaks && code === 10);
      })
      .join("")
      .trim()
      .slice(0, maxLength)
    : "";
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function recordRequest(request) {
  const ip = clean(
    request.headers["x-forwarded-for"]?.split(",")[0] ||
      request.headers["x-real-ip"] ||
      "unknown",
    100
  );
  const now = Date.now();
  const recent = (rateLimits.get(ip) || []).filter((time) => now - time < 15 * 60 * 1000);
  if (recent.length >= 5) return { limited: true, previousAttempts: recent.length };
  rateLimits.delete(ip);
  rateLimits.set(ip, [...recent, now]);
  if (rateLimits.size > 1000) {
    for (const [storedIp, attempts] of rateLimits) {
      if (!attempts.some((time) => now - time < 15 * 60 * 1000)) rateLimits.delete(storedIp);
      if (rateLimits.size <= 1000) break;
    }
  }
  return { limited: false, previousAttempts: recent.length };
}

function hasValidOrigin(request) {
  const origin = clean(request.headers.origin, 300);
  if (!origin) return true;

  const host = clean(
    request.headers["x-forwarded-host"] || request.headers.host,
    300
  );

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function hasSafeFetchContext(request) {
  const fetchSite = clean(request.headers["sec-fetch-site"], 30);
  return !fetchSite || fetchSite === "same-origin" || fetchSite === "same-site";
}

function hasValidProof(startedAt, requestId, proofNonce) {
  if (!requestId || !Number.isInteger(proofNonce) || proofNonce < 0 || proofNonce > 10_000_000) {
    return false;
  }
  const digest = createHash("sha256")
    .update(`${startedAt}:${requestId}:${proofNonce}`)
    .digest("hex");
  return digest.startsWith("000");
}

async function sendEmail(apiKey, payload, idempotencyKey) {
  return fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
}

export function createContactHandler({ analyzeSpam = safeAnalyzeSpam } = {}) {
  return async function contactHandler(request, response) {
  response.setHeader("Cache-Control", "no-store, max-age=0");
  response.setHeader("X-Robots-Tag", "noindex, nofollow");

  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Méthode non autorisée." });
  }
  if (!request.headers["content-type"]?.toLowerCase().includes("application/json")) {
    return response.status(415).json({ error: "Format de requête non accepté." });
  }
  const contentLength = Number(request.headers["content-length"] || 0);
  if (Number.isFinite(contentLength) && contentLength > 12_000) {
    return response.status(413).json({ error: "Message trop volumineux." });
  }
  if (!hasValidOrigin(request) || !hasSafeFetchContext(request)) {
    return response.status(403).json({ error: "Origine de la requête non autorisée." });
  }
  if (!process.env.RESEND_API_KEY) {
    return response.status(503).json({ error: "Service e-mail non configuré." });
  }

  const rawName = request.body?.nom;
  const rawEmail = request.body?.email;
  const nom = clean(rawName, 100);
  const email = clean(rawEmail, 200).toLowerCase();
  const subjectCode = clean(request.body?.sujet, 30);
  const rawMessage = request.body?.message;
  const message = clean(rawMessage, MAX_MESSAGE_LENGTH, true).replace(/\r\n?/g, "\n");
  const customSubjectInput = request.body?.sujetPersonnalise;
  const customSubject = clean(customSubjectInput, MAX_CUSTOM_SUBJECT_LENGTH);
  const website = clean(request.body?.siteWeb, 200);
  const artwork = clean(request.body?.artwork, 200);
  const groupedWorks = clean(request.body?.groupedWorks, 1000);
  const dimensions = clean(request.body?.dimensions, 100);
  const collection = clean(request.body?.collection, 100);
  const artworkUrl = clean(request.body?.artworkUrl, 500);
  const language = clean(request.body?.language, 5) === "en" ? "en" : "fr";
  const requestId = clean(request.body?.requestId, 120).replace(/[^a-zA-Z0-9-]/g, "");
  const proofNonce = Number(request.body?.proofNonce);
  const startedAt = Number(request.body?.startedAt);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const messageWordCount = message.split(/\s+/).filter(Boolean).length;

  const elapsed = Date.now() - startedAt;
  if (!Number.isFinite(startedAt) || elapsed < 0 || elapsed > 24 * 60 * 60 * 1000) {
    return response.status(400).json({ error: "La durée de remplissage n’est pas valide. Rechargez le formulaire." });
  }
  if (!hasValidProof(startedAt, requestId, proofNonce)) {
    return response.status(400).json({ error: "Vérification antispam invalide." });
  }
  if (
    typeof rawName !== "string" || rawName.length > 100 || !nom ||
    typeof rawEmail !== "string" || rawEmail.length > 200 || !emailValid ||
    !SUBJECTS[subjectCode]
  ) {
    return response.status(400).json({ error: "Vérifiez votre nom, votre adresse e-mail et le sujet choisi." });
  }
  if (typeof rawMessage !== "string" || rawMessage.length > MAX_MESSAGE_LENGTH || messageWordCount < 5) {
    return response.status(400).json({ error: "Le message doit contenir au moins cinq mots et ne pas dépasser 5 000 caractères." });
  }
  if (subjectCode === "other" && (!customSubject || customSubjectInput.length > MAX_CUSTOM_SUBJECT_LENGTH)) {
    return response.status(400).json({ error: "Indiquez un objet de demande de 120 caractères maximum." });
  }
  if (subjectCode !== "other" && customSubjectInput) {
    return response.status(400).json({ error: "Un objet personnalisé n’est accepté qu’avec le sujet « Autre sujet »." });
  }
  const rateLimit = recordRequest(request);
  if (rateLimit.limited) {
    return response.status(429).json({ error: "Trop de demandes. Réessayez plus tard." });
  }

  const spamAssessment = analyzeSpam({
    honeypot: Boolean(website),
    elapsedMs: elapsed,
    previousAttempts: rateLimit.previousAttempts,
    email,
    message,
    subjectCode,
  });
  const sender =
    process.env.CONTACT_FROM_EMAIL ||
    (process.env.RESEND_EMAIL_DOMAIN
      ? `Galerie François Benett <contact@${process.env.RESEND_EMAIL_DOMAIN}>`
      : "Galerie François Benett <onboarding@resend.dev>");
  const date = new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  }).format(new Date());

  const key = requestId || `${Date.now()}-${email.replace(/[^a-z0-9]/g, "")}`;
  const contactRecipient = process.env.CONTACT_TO_EMAIL || "benett.peintre@hotmail.fr";
  const contactBccRecipient = clean(
    process.env.CONTACT_BCC_EMAIL || "servicebenettgallery@gmail.com",
    320
  );
  const ownerEmail = buildOwnerEmail({
    nom,
    email,
    language,
    date,
    subjectCode,
    customSubject,
    artwork,
    groupedWorks,
    dimensions,
    collection,
    artworkUrl,
    message,
    spamAssessment,
  });

  try {
    const ownerResponse = await sendEmail(
      process.env.RESEND_API_KEY,
      {
        from: sender,
        to: [contactRecipient],
        ...(contactBccRecipient ? { bcc: [contactBccRecipient] } : {}),
        reply_to: email,
        subject: ownerEmail.subject,
        text: ownerEmail.text,
        html: ownerEmail.html,
      },
      `benett-owner-${key}`
    );

    if (!ownerResponse.ok) {
      console.error("Échec de l’envoi du message principal via Resend (HTTP %s).", ownerResponse.status);
      return response.status(502).json({ error: "Échec de l’envoi." });
    }

    const confirmationSubject =
      language === "en" ? "Your enquiry has been received — François Benett" : "Votre demande a bien été reçue — François Benett";
    const confirmationText =
      language === "en"
        ? `Hello ${nom},\n\nYour enquiry${artwork ? ` about “${artwork}”` : ""} has been received. François Benett will reply as soon as possible.\n\nThis message is not a purchase or reservation confirmation.`
        : `Bonjour ${nom},\n\nVotre demande${artwork ? ` concernant « ${artwork} »` : ""} a bien été reçue. François Benett vous répondra dès que possible.\n\nCe message ne constitue ni une confirmation d’achat ni une réservation.`;

    const confirmationResponse = await sendEmail(
      process.env.RESEND_API_KEY,
      {
        from: sender,
        to: [email],
        subject: confirmationSubject,
        text: confirmationText,
        html: `<div style="font-family:Arial,sans-serif;line-height:1.7;color:#171512;max-width:600px"><h1 style="font-size:24px;font-weight:500">${escapeHtml(confirmationSubject)}</h1><p>${escapeHtml(confirmationText).replaceAll("\n", "<br>")}</p></div>`,
      },
      `benett-confirmation-${key}`
    );
    if (!confirmationResponse.ok) {
      console.error("Échec de l’envoi de la confirmation via Resend (HTTP %s).", confirmationResponse.status);
    }

    return response.status(200).json({ success: true });
  } catch (error) {
    console.error("Erreur de transport du formulaire (%s).", error instanceof Error ? error.name : "inconnue");
    return response.status(500).json({ error: "Échec de l’envoi." });
  }
  };
}

export default createContactHandler();
