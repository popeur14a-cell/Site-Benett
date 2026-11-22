import { getSpamPresentation } from "./contactSpam.js";

const SITE_URL = "https://www.benett-peintre.fr";
const CATEGORY_LABELS = {
  artwork: "Demande concernant une œuvre",
  exhibition: "Proposition d’exposition",
  project: "Projet artistique",
  other: "Autre sujet",
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function safeArtworkUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && ["www.benett-peintre.fr", "benett-peintre.fr"].includes(url.hostname)) {
      return url.href;
    }
  } catch {
    return "";
  }
  return "";
}

function linkifyEmailText(value) {
  return String(value).split(/(https?:\/\/[^\s<>()]+)/gi).map((part) => {
    if (!/^https?:\/\//i.test(part)) return escapeHtml(part).replaceAll("\n", "<br>");
    const trailingPunctuation = part.match(/[.,!?;:]+$/)?.[0] || "";
    const url = trailingPunctuation ? part.slice(0, -trailingPunctuation.length) : part;
    return `<a href="${escapeHtml(url)}" style="color:#725d36;text-decoration:underline">${escapeHtml(url)}</a>${escapeHtml(trailingPunctuation)}`;
  }).join("");
}

export function buildOwnerSubject({ subjectCode, customSubject, artwork, groupedWorks, spamAssessment }) {
  const base = subjectCode === "other"
    ? `François Benett — Nouvelle demande : ${customSubject}`
    : artwork
      ? `François Benett — Demande concernant ${artwork}`
      : groupedWorks
        ? "François Benett — Demande concernant plusieurs œuvres"
        : `François Benett — ${CATEGORY_LABELS[subjectCode] || "Nouvelle demande"}`;
  const alert = spamAssessment?.status === "available"
    ? getSpamPresentation(spamAssessment.score)
    : null;
  return `${alert ? `${alert.prefix} ` : ""}${base}`;
}

export function buildOwnerEmail({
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
}) {
  const category = CATEGORY_LABELS[subjectCode] || "Demande";
  const customSubjectLabel = subjectCode === "other" ? customSubject : "";
  const presentation = spamAssessment?.status === "available"
    ? getSpamPresentation(spamAssessment.score)
    : null;
  const subject = buildOwnerSubject({ subjectCode, customSubject, artwork, groupedWorks, spamAssessment });
  const safeUrl = safeArtworkUrl(artworkUrl);

  const details = [
    ["Nom", nom],
    ["Adresse e-mail", email],
    ["Langue du site", language === "en" ? "Anglais" : "Français"],
    ["Date et heure", date],
    ["Catégorie", category],
    ...(customSubjectLabel ? [["Objet personnalisé", customSubjectLabel]] : []),
    ...(artwork || groupedWorks ? [["Œuvre(s) concernée(s)", artwork || groupedWorks]] : []),
    ...(dimensions ? [["Format", dimensions]] : []),
    ...(collection ? [["Collection", collection]] : []),
  ];
  const detailRowsHtml = details.map(([label, value]) => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #ece6dd;color:#766e64;font:600 11px/1.5 Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;vertical-align:top;width:34%">${escapeHtml(label)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #ece6dd;color:#26231f;font:14px/1.55 Arial,sans-serif;word-break:break-word;vertical-align:top">${escapeHtml(value)}</td>
    </tr>`).join("");

  const messageParagraphsHtml = String(message)
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((paragraph) => `<p style="margin:0 0 14px;color:#302b26;font:15px/1.75 Arial,sans-serif;white-space:normal">${linkifyEmailText(paragraph)}</p>`)
    .join("");
  const linkHtml = safeUrl
    ? `<a href="${escapeHtml(safeUrl)}" style="color:#725d36;text-decoration:underline">Consulter la fiche de l’œuvre</a>`
    : "";
  const riskHtml = spamAssessment?.status === "unavailable"
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px"><tr><td style="padding:14px 16px;border:1px solid #d9d2c8;background:#f5f2ed;color:#514b43;font:13px/1.55 Arial,sans-serif"><strong>Analyse indisponible</strong><br>L’analyse automatique n’a pas pu être effectuée. Vérifiez le contenu normalement.</td></tr></table>`
    : presentation
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 20px"><tr><td style="padding:16px 18px;border:2px solid ${presentation.border};background:${presentation.background};color:${presentation.foreground};font:14px/1.6 Arial,sans-serif"><div style="font:bold 15px/1.45 Arial,sans-serif">${escapeHtml(presentation.title)}</div><div style="margin-top:5px;font-weight:bold">Risque estimé : ${spamAssessment.score} % de suspicion de spam</div><div style="margin-top:8px">${escapeHtml(presentation.body)}</div>${spamAssessment.signals?.length ? `<div style="margin-top:8px;font-size:12px"><strong>Indices relevés :</strong> ${escapeHtml(spamAssessment.signals.map((item) => item.label).join(" · "))}</div>` : ""}</td></tr></table>`
      : "";

  const textDetails = details.map(([label, value]) => `${label} : ${value}`).join("\n");
  const riskText = spamAssessment?.status === "unavailable"
    ? "ANALYSE INDISPONIBLE\nL’analyse automatique n’a pas pu être effectuée. Vérifiez le contenu normalement.\n\n"
    : presentation
      ? `${presentation.title}\nRisque estimé : ${spamAssessment.score} % de suspicion de spam\n${presentation.body}${spamAssessment.signals?.length ? `\nIndices relevés : ${spamAssessment.signals.map((item) => item.label).join(" · ")}` : ""}\n\n`
      : "";
  const plainMessage = String(message).replace(/\r\n?/g, "\n");
  const text = [
    ...(riskText ? [riskText.trimEnd(), ""] : []),
    "FRANÇOIS BENETT",
    "Nouvelle demande depuis le site",
    "",
    `SUJET : ${subjectCode === "other" ? customSubject : category}`,
    "",
    "INFORMATIONS DU VISITEUR",
    textDetails,
    ...(safeUrl ? ["", `Fiche de l’œuvre : ${safeUrl}`] : []),
    "",
    "MESSAGE",
    plainMessage,
    "",
    "Message reçu depuis le formulaire de contact du site François Benett.",
    SITE_URL,
  ].filter((line, index, all) => !(line === "" && all[index - 1] === ""))
    .join("\n");

  const html = `<!doctype html><html lang="fr"><body style="margin:0;padding:0;background:#f3f0ea"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f3f0ea"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;background:#ffffff;border:1px solid #e8e1d7">${riskHtml ? `<tr><td style="padding:20px 24px 0">${riskHtml}</td></tr>` : ""}<tr><td style="padding:27px 30px;background:#25231f;color:#f8f5ef"><div style="font:600 12px/1.4 Arial,sans-serif;letter-spacing:.24em">FRANÇOIS BENETT</div><div style="margin-top:7px;color:#d7cbb6;font:14px/1.5 Arial,sans-serif">Nouvelle demande depuis le site</div></td></tr><tr><td style="padding:24px 30px 8px"><div style="margin:0 0 7px;color:#8a7960;font:600 10px/1.5 Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase">Sujet de la demande</div><div style="padding:15px 17px;border-left:3px solid #ad9565;background:#f8f6f2;color:#25231f;font:500 20px/1.4 Georgia,'Times New Roman',serif">${escapeHtml(customSubjectLabel || category)}</div></td></tr><tr><td style="padding:16px 30px 24px"><div style="margin:0 0 9px;color:#8a7960;font:600 10px/1.5 Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase">Informations du visiteur</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #ece6dd">${detailRowsHtml}</table>${linkHtml ? `<div style="margin-top:14px;font:13px/1.5 Arial,sans-serif">${linkHtml}</div>` : ""}</td></tr><tr><td style="padding:0 30px 28px"><div style="margin:0 0 10px;color:#8a7960;font:600 10px/1.5 Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase">Message</div><div style="padding:18px 19px;border:1px solid #ece6dd;background:#fdfcfb">${messageParagraphsHtml}</div></td></tr><tr><td style="padding:17px 30px;border-top:1px solid #ece6dd;color:#82796e;font:11px/1.6 Arial,sans-serif">Message reçu depuis le formulaire de contact du site François Benett.<br><a href="${SITE_URL}" style="color:#725d36">${SITE_URL}</a></td></tr></table></td></tr></table></body></html>`;

  return { subject, html, text };
}

export function escapeEmailHtml(value) {
  return escapeHtml(value);
}
