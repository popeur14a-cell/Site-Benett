import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, beforeEach, test } from "node:test";
import contactHandler, { createContactHandler } from "../api/contact.js";
import { buildOwnerEmail, buildOwnerSubject } from "../api/contactEmail.js";
import { calculateSpamAssessment, getSpamPresentation, safeAnalyzeSpam } from "../api/contactSpam.js";

const originalFetch = globalThis.fetch;
const originalEnvironment = {
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  CONTACT_TO_EMAIL: process.env.CONTACT_TO_EMAIL,
  CONTACT_BCC_EMAIL: process.env.CONTACT_BCC_EMAIL,
};
let sentPayloads = [];
let ownerStatus = 200;
let confirmationStatus = 200;
let requestCount = 0;

process.env.RESEND_API_KEY = "mock-only-not-a-real-key";
process.env.CONTACT_TO_EMAIL = "main@example.test";
process.env.CONTACT_BCC_EMAIL = "copy@example.test";

beforeEach(() => {
  sentPayloads = [];
  ownerStatus = 200;
  confirmationStatus = 200;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails", "email transport must be intercepted");
    const payload = JSON.parse(options.body);
    sentPayloads.push(payload);
    const status = payload.to[0] === "main@example.test" ? ownerStatus : confirmationStatus;
    return new Response(status !== 200 ? "mock failure" : '{"id":"mock"}', { status });
  };
});

after(() => {
  globalThis.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

async function submit(overrides = {}, ip, { elapsedMs = 2500, handler = contactHandler } = {}) {
  const startedAt = Date.now() - elapsedMs;
  const requestId = `local-test-${Date.now()}-${++requestCount}`;
  let proofNonce = 0;
  while (!createHash("sha256")
    .update(`${startedAt}:${requestId}:${proofNonce}`)
    .digest("hex")
    .startsWith("000")) proofNonce += 1;

  const request = {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip || `192.0.2.${requestCount % 250 + 1}`,
      origin: "https://example.test",
      "x-forwarded-host": "example.test",
      "sec-fetch-site": "same-origin",
    },
    body: {
      nom: "Visiteur de test",
      email: "visitor@example.test",
      sujet: "artwork",
      message: "Bonjour, je souhaite recevoir des informations sur cette œuvre.",
      startedAt,
      requestId,
      proofNonce,
      ...overrides,
    },
  };
  const response = {
    statusCode: 200,
    setHeader() {},
    status(statusCode) { this.statusCode = statusCode; return this; },
    json(body) { this.body = body; return this; },
  };

  await handler(request, response);
  return response;
}

test("keeps the standard category and sends the optional BCC only with the owner message", async () => {
  const response = await submit();
  assert.equal(response.statusCode, 200);
  assert.equal(sentPayloads.length, 2);
  assert.deepEqual(sentPayloads[0].to, ["main@example.test"]);
  assert.deepEqual(sentPayloads[0].bcc, ["copy@example.test"]);
  assert.match(sentPayloads[0].subject, /Demande concernant une œuvre/);
  assert.deepEqual(sentPayloads[1].to, ["visitor@example.test"]);
  assert.equal("bcc" in sentPayloads[1], false);
});

test("includes a custom subject in the email subject and message body", async () => {
  const response = await submit({ sujet: "other", sujetPersonnalise: "À propos d’une œuvre" });
  assert.equal(response.statusCode, 200);
  assert.equal(sentPayloads[0].subject, "François Benett — Nouvelle demande : À propos d’une œuvre");
  assert.match(sentPayloads[0].text, /Objet personnalisé : À propos d’une œuvre/);
  assert.match(sentPayloads[0].html, /Objet personnalisé/);
  assert.match(sentPayloads[0].html, /À propos d’une œuvre/);
  assert.deepEqual(sentPayloads[0].bcc, ["copy@example.test"]);
});

test("removes control characters from a custom subject before using it in a header", async () => {
  const response = await submit({ sujet: "other", sujetPersonnalise: "Info\r\nBcc: attacker@example.test" });
  assert.equal(response.statusCode, 200);
  assert.equal(/[\r\n]/.test(sentPayloads[0].subject), false);
  assert.equal(sentPayloads[0].subject.startsWith("François Benett — Nouvelle demande : "), true);
});

test("rejects an empty or overlong custom subject without sending", async (t) => {
  await t.test("empty", async () => {
    const response = await submit({ sujet: "other", sujetPersonnalise: "  " });
    assert.equal(response.statusCode, 400);
    assert.equal(sentPayloads.length, 0);
  });
  await t.test("overlong", async () => {
    const response = await submit({ sujet: "other", sujetPersonnalise: "x".repeat(121) });
    assert.equal(response.statusCode, 400);
    assert.equal(sentPayloads.length, 0);
  });
});

test("delivers a valid request even when the honeypot gives it maximum suspicion", async () => {
  const response = await submit({ siteWeb: "robot-filled-this" });
  assert.equal(response.statusCode, 200);
  assert.equal(sentPayloads.length, 2);
  assert.match(sentPayloads[0].subject, /^\[ALERTE SPAM — RISQUE TRÈS ÉLEVÉ\]/);
  assert.match(sentPayloads[0].text, /Risque estimé : 100 % de suspicion de spam/);
  assert.equal("bcc" in sentPayloads[1], false);
});

test("allows a legitimate URL in a message and escapes it in HTML", async () => {
  const response = await submit({
    sujet: "project",
    message: "Bonjour, voici https://example.org <img src=x onerror=alert(1)> pour illustrer ce projet artistique.",
  });
  assert.equal(response.statusCode, 200);
  assert.equal(sentPayloads.length, 2);
  assert.match(sentPayloads[0].text, /https:\/\/example\.org/);
  assert.match(sentPayloads[0].html, /https:\/\/example\.org/);
  assert.match(sentPayloads[0].html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.equal(sentPayloads[0].html.includes("<img src=x"), false);
});

test("rejects oversized name and email fields server-side", async (t) => {
  await t.test("name", async () => {
    const response = await submit({ nom: "x".repeat(101) });
    assert.equal(response.statusCode, 400);
    assert.equal(sentPayloads.length, 0);
  });
  await t.test("email", async () => {
    const response = await submit({ email: `${"x".repeat(190)}@example.test` });
    assert.equal(response.statusCode, 400);
    assert.equal(sentPayloads.length, 0);
  });
});

test("returns an understandable validation error for an overlong message", async () => {
  const response = await submit({ message: "mot ".repeat(1251) });
  assert.equal(response.statusCode, 400);
  assert.match(response.body.error, /5 000/);
  assert.equal(sentPayloads.length, 0);
});

test("scores a rapid but valid request without blocking it and rejects invalid proof", async (t) => {
  await t.test("rapid completion remains deliverable", async () => {
    const response = await submit({}, undefined, { elapsedMs: 500 });
    assert.equal(response.statusCode, 200);
    assert.equal(sentPayloads.length, 2);
    assert.equal(sentPayloads[0].subject.startsWith("["), false);
  });
  await t.test("proof of work", async () => {
    const response = await submit({ proofNonce: 10_000_001 });
    assert.equal(response.statusCode, 400);
    assert.equal(sentPayloads.length, 0);
  });
});

test("stops and returns a gateway error when Resend rejects the owner message", async () => {
  ownerStatus = 500;
  const response = await submit();
  assert.equal(response.statusCode, 502);
  assert.equal(sentPayloads.length, 1);
});

test("keeps the enquiry successful if only the visitor confirmation fails", async () => {
  confirmationStatus = 500;
  const response = await submit();
  assert.equal(response.statusCode, 200);
  assert.equal(sentPayloads.length, 2);
  assert.equal("bcc" in sentPayloads[1], false);
});

test("limits repeated submissions for one runtime instance", async () => {
  const ip = "203.0.113.254";
  for (let index = 0; index < 5; index += 1) {
    assert.equal((await submit({}, ip)).statusCode, 200);
  }
  const before = sentPayloads.length;
  assert.equal((await submit({}, ip)).statusCode, 429);
  assert.equal(sentPayloads.length, before);
});

test("uses exact warning and subject-prefix thresholds", () => {
  const expected = new Map([
    [0, null],
    [49, null],
    [50, "[VIGILANCE SPAM]"],
    [69, "[VIGILANCE SPAM]"],
    [70, "[RISQUE ÉLEVÉ DE SPAM]"],
    [94, "[RISQUE ÉLEVÉ DE SPAM]"],
    [95, "[ALERTE SPAM — RISQUE TRÈS ÉLEVÉ]"],
    [100, "[ALERTE SPAM — RISQUE TRÈS ÉLEVÉ]"],
  ]);
  for (const [score, prefix] of expected) {
    const presentation = getSpamPresentation(score);
    if (prefix === null) assert.equal(presentation, null);
    else assert.equal(presentation.prefix, prefix);
    const ownerSubject = buildOwnerSubject({ subjectCode: "other", customSubject: "Question", spamAssessment: { status: "available", score } });
    assert.equal(ownerSubject.startsWith(prefix || "["), prefix !== null);
  }
});

test("does not score a useful single link or a legitimate commercial enquiry as spam", () => {
  const link = calculateSpamAssessment({
    email: "buyer+art@example.test",
    message: "Bonjour, voici mon portfolio https://example.org afin de vous montrer la pièce qui m’intéresse.",
    subjectCode: "artwork",
    elapsedMs: 10_000,
  });
  const commercial = calculateSpamAssessment({
    email: "gallery@example.test",
    message: "Bonjour, je vous propose une exposition collective autour de la peinture contemporaine.",
    subjectCode: "exhibition",
    elapsedMs: 10_000,
  });
  assert.equal(link.score, 0);
  assert.equal(commercial.score, 0);
  assert.equal(calculateSpamAssessment({
    email: "visitor@example.test",
    message: "Bonjour, prix ?",
    subjectCode: "artwork",
    elapsedMs: 10_000,
  }).score, 0);
});

test("keeps malformed email syntax in the technical validation path", async () => {
  const response = await submit({ email: "not-an-address" });
  assert.equal(response.statusCode, 400);
  assert.equal(sentPayloads.length, 0);
  assert.ok(calculateSpamAssessment({ email: "not-an-address" }).signals.some((item) => item.code === "invalid_email_syntax"));
});

test("explains promotional and automated signals without claiming statistical probability", () => {
  const assessment = calculateSpamAssessment({
    email: "contact@example.test",
    message: "We offer SEO services, backlinks and guest posts. Click here: https://bit.ly/example",
    subjectCode: "project",
    elapsedMs: 900,
    previousAttempts: 2,
  });
  assert.ok(assessment.score >= 70);
  assert.equal(assessment.score <= 100, true);
  assert.ok(assessment.signals.some((signal) => signal.code === "promotion_pitch"));
  assert.match(assessment.explanation, /non probabilité statistique/);
});

test("continues with an explicit unavailable status if the spam analysis fails", () => {
  const assessment = safeAnalyzeSpam({}, () => { throw new Error("simulated-analysis-error"); });
  assert.deepEqual(assessment, {
    status: "unavailable",
    score: null,
    signals: [],
    explanation: "Analyse indisponible",
  });
  const email = buildOwnerEmail({
    nom: "Visiteur",
    email: "visitor@example.test",
    language: "fr",
    date: "Aujourd’hui",
    subjectCode: "project",
    customSubject: "",
    artwork: "",
    groupedWorks: "",
    dimensions: "",
    collection: "",
    artworkUrl: "",
    message: "Une demande de projet artistique tout à fait valide.",
    spamAssessment: assessment,
  });
  assert.match(email.text, /ANALYSE INDISPONIBLE/);
  assert.match(email.html, /Analyse indisponible/);
  assert.equal(email.subject.startsWith("["), false);
});

test("sends a valid enquiry when the handler's spam analyzer fails", async () => {
  const failingHandler = createContactHandler({
    analyzeSpam: (input) => safeAnalyzeSpam(input, () => { throw new Error("simulated-analysis-error"); }),
  });
  const response = await submit({}, undefined, { handler: failingHandler });
  assert.equal(response.statusCode, 200);
  assert.equal(sentPayloads.length, 2);
  assert.match(sentPayloads[0].text, /ANALYSE INDISPONIBLE/);
  assert.equal("bcc" in sentPayloads[1], false);
});

test("builds a structured HTML and plain-text client request without rendering visitor markup", () => {
  const email = buildOwnerEmail({
    nom: "Visiteur <script>",
    email: "visitor@example.test",
    language: "en",
    date: "Dimanche 22 novembre 2026",
    subjectCode: "other",
    customSubject: "Question sur une œuvre",
    artwork: "",
    groupedWorks: "",
    dimensions: "",
    collection: "",
    artworkUrl: "javascript:alert(1)",
    message: "Premier paragraphe avec un lien https://example.org.\n\nSecond paragraphe.",
    spamAssessment: { status: "available", score: 50, signals: [{ label: "Indice simulé" }] },
  });
  assert.match(email.html, /FRANÇOIS BENETT/);
  assert.match(email.html, /Risque estimé : 50 %/);
  assert.ok(email.html.indexOf("VIGILANCE — RISQUE DE SPAM SUSPECTÉ") < email.html.indexOf("FRANÇOIS BENETT"));
  assert.match(email.html, /&lt;script&gt;/);
  assert.equal(email.html.includes("<script>"), false);
  assert.equal(email.html.includes("javascript:"), false);
  assert.match(email.html, /Premier paragraphe/);
  assert.match(email.html, /<a href="https:\/\/example\.org"/);
  assert.match(email.html, /Second paragraphe/);
  assert.match(email.text, /Premier paragraphe[\s\S]*Second paragraphe/);
  assert.match(email.text, /Message reçu depuis le formulaire/);
});
