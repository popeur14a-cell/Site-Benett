const GENERIC_PROMOTION = /\b(backlinks?|guest posts?|seo (?:services?|agency|optimization)|search engine optimization|rank(?:ing)? (?:on )?google|increase (?:your )?(?:website )?traffic|digital marketing|link building|sponsored posts?|marketing agency|boost (?:your )?(?:online )?presence|business proposal)\b/i;
const SHORTENER = /\b(?:bit\.ly|tinyurl\.com|t\.co|cutt\.ly|is\.gd|rebrand\.ly|rb\.gy)\//i;
const CTA = /\b(?:click here|let me know|contact me|book a call|schedule a call|reply to this email)\b/i;

export function calculateSpamAssessment({
  honeypot = false,
  elapsedMs = Number.POSITIVE_INFINITY,
  previousAttempts = 0,
  email = "",
  message = "",
  subjectCode = "",
}) {
  const signals = [];
  let score = 0;
  const add = (code, label, points) => {
    signals.push({ code, label, points });
    score += points;
  };

  // A filled off-screen field is a strong automation signal, but never a reason to drop a valid request.
  if (honeypot) add("honeypot", "Champ honeypot renseigné", 100);

  // Very fast form completion is only a suspicion signal; the user message is still delivered.
  if (Number.isFinite(elapsedMs) && elapsedMs < 1500) {
    add("fast_completion", "Formulaire rempli très rapidement", 25);
  } else if (Number.isFinite(elapsedMs) && elapsedMs < 4000) {
    add("quick_completion", "Formulaire rempli rapidement", 10);
  }

  const repeatCount = Math.max(0, Math.floor(Number(previousAttempts) || 0));
  if (repeatCount > 0) {
    add("repeated_submission", "Demandes récentes depuis cette adresse IP", Math.min(36, repeatCount * 12));
  }

  const normalizedMessage = String(message).toLocaleLowerCase("fr");
  const promotionMatch = GENERIC_PROMOTION.test(normalizedMessage);
  if (promotionMatch) add("promotion_pitch", "Vocabulaire de promotion ou de référencement", 38);

  const links = String(message).match(/https?:\/\/[^\s<>()]+/gi) || [];
  if (links.length >= 3) add("multiple_links", "Plusieurs liens externes dans le message", 15);
  if (SHORTENER.test(String(message))) add("shortened_link", "Lien raccourci difficile à vérifier", 18);
  if (links.length > 0 && CTA.test(normalizedMessage) && promotionMatch) {
    add("promotional_link_call_to_action", "Lien associé à une sollicitation promotionnelle", 12);
  }

  const lines = normalizedMessage.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const uniqueLines = new Set(lines);
  if (lines.length >= 3 && uniqueLines.size <= Math.ceil(lines.length / 2)) {
    add("repeated_blocks", "Blocs de texte répétés", 20);
  }
  if (/(.)\1{19,}/u.test(String(message))) add("repeated_characters", "Suite de caractères répétée de façon inhabituelle", 15);

  // Invalid email syntax is a normal server validation failure. This signal remains available for
  // standalone assessment and tests, but valid messages are assessed independently of email style.
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
    add("invalid_email_syntax", "Syntaxe d’adresse e-mail invalide", 50);
  }

  // A clear sales pitch in an artwork enquiry is a mild context mismatch, not an automatic rejection.
  if (subjectCode === "artwork" && promotionMatch) {
    add("request_context_mismatch", "Contenu promotionnel dans une demande concernant une œuvre", 12);
  }

  return {
    status: "available",
    score: Math.max(0, Math.min(100, Math.round(score))),
    signals,
    explanation: "Indice heuristique de suspicion, et non probabilité statistique vérifiée.",
  };
}

export function safeAnalyzeSpam(input, analyzer = calculateSpamAssessment) {
  try {
    const result = analyzer(input);
    if (!Number.isInteger(result?.score) || result.score < 0 || result.score > 100) {
      throw new Error("invalid-assessment");
    }
    return { ...result, status: "available" };
  } catch {
    return {
      status: "unavailable",
      score: null,
      signals: [],
      explanation: "Analyse indisponible",
    };
  }
}

export function getSpamPresentation(score) {
  if (!Number.isInteger(score) || score < 0 || score > 100 || score < 50) return null;

  if (score >= 95) {
    return {
      level: "critical",
      prefix: "[ALERTE SPAM — RISQUE TRÈS ÉLEVÉ]",
      title: "ALERTE — RISQUE TRÈS ÉLEVÉ DE SPAM AUTOMATISÉ",
      body: "Cette demande présente de nombreux signes caractéristiques d'une soumission automatisée. Il est fortement recommandé de ne pas cliquer sur les liens présents dans ce message avant vérification. Vérifiez attentivement l'expéditeur et le contenu avant toute réponse.",
      background: "#fff0ef",
      border: "#a3211b",
      foreground: "#741812",
    };
  }
  if (score >= 70) {
    return {
      level: "high",
      prefix: "[RISQUE ÉLEVÉ DE SPAM]",
      title: "ATTENTION — RISQUE ÉLEVÉ DE SPAM",
      body: "Plusieurs caractéristiques de cette demande ressemblent à des soumissions automatisées. Soyez particulièrement vigilant avant de répondre ou de consulter les liens présents.",
      background: "#fff3e3",
      border: "#bd690c",
      foreground: "#754006",
    };
  }
  return {
    level: "notice",
    prefix: "[VIGILANCE SPAM]",
    title: "VIGILANCE — RISQUE DE SPAM SUSPECTÉ",
    body: "Cette demande présente certains indices pouvant correspondre à un message automatisé. Vérifiez son contenu avant de répondre.",
    background: "#f7f1e5",
    border: "#a58a4f",
    foreground: "#51452b",
  };
}
