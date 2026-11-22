/* eslint-disable react-refresh/only-export-components -- private views are intentionally colocated in this isolated app */
/* eslint-disable react-hooks/set-state-in-effect -- effects synchronize async auth/data loading state */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { create, csvDownload, downloadPrivateDocument, getDashboard, getStats, list, remove, request, update } from "./api.js";
import "./staff.css";

const NAV = [
  ["overview", "Vue d’ensemble", "⌂"], ["galleries", "Galeries", "◇"], ["contacts", "Contacts", "○"], ["interactions", "Échanges", "↔"],
  ["messages", "Messages", "✉"], ["tasks", "Tâches et relances", "◷"], ["documents", "Documents", "▤"], ["stats", "Statistiques", "▥"],
];

const STATUS_LABELS = {
  to_research: "À rechercher", to_contact: "À contacter", contacted: "Contactée", awaiting_reply: "En attente", follow_up: "Relance nécessaire",
  in_discussion: "En discussion", interested: "Intéressée", partnership: "Partenariat", declined: "Refusée", archived: "Archivée",
  new: "Nouveau", to_process: "À traiter", in_progress: "En cours", replied: "Répondu", open: "À faire", done: "Terminée", cancelled: "Annulée",
};

const FORM_FIELDS = {
  galleries: [
    ["name", "Nom de la galerie", "text", true], ["website", "Site Internet", "url"], ["address", "Adresse", "text"], ["city", "Ville", "text"],
    ["country", "Pays", "text"], ["email", "E-mail professionnel", "email"], ["manager_name", "Responsable", "text"], ["specialties", "Spécialités artistiques", "text"],
    ["gallery_type", "Type de galerie", "text"], ["status", "Statut", "select", false, Object.entries(STATUS_LABELS).slice(0, 10)], ["priority", "Priorité (1–5)", "number"],
    ["first_contact_at", "Premier contact", "date"], ["last_interaction_at", "Dernier échange", "date"], ["next_followup_at", "Prochaine relance", "date"], ["notes", "Notes privées", "textarea"],
  ],
  contacts: [["name", "Nom", "text", true], ["gallery_id", "Galerie associée (référence)", "text"], ["role", "Fonction", "text"], ["email", "E-mail professionnel", "email"], ["phone", "Téléphone", "tel"], ["notes", "Notes privées", "textarea"]],
  messages: [["sender_name", "Nom de l’expéditeur", "text", true], ["sender_email", "E-mail de l’expéditeur", "email", true], ["subject", "Sujet", "text", true], ["received_at", "Reçu le", "datetime-local", true], ["status", "Statut", "select", false, [["new", "Nouveau"], ["to_process", "À traiter"], ["in_progress", "En cours"], ["replied", "Répondu"], ["archived", "Archivé"]]], ["body", "Message", "textarea", true], ["internal_notes", "Notes privées", "textarea"], ["gallery_id", "Galerie associée (référence)", "text"], ["contact_id", "Contact associé (référence)", "text"]],
  tasks: [["title", "Tâche ou relance", "text", true], ["description", "Description", "textarea"], ["due_at", "Échéance", "datetime-local"], ["priority", "Priorité (1–5)", "number"], ["status", "Statut", "select", false, [["open", "À faire"], ["in_progress", "En cours"], ["done", "Terminée"], ["cancelled", "Annulée"]]], ["gallery_id", "Galerie associée (référence)", "text"], ["contact_id", "Contact associé (référence)", "text"], ["notes", "Notes privées", "textarea"]],
  interactions: [["kind", "Type d’échange", "select", true, [["email", "E-mail"], ["call", "Appel"], ["meeting", "Rendez-vous"], ["note", "Note"], ["other", "Autre"]]], ["summary", "Résumé", "textarea", true], ["occurred_at", "Date de l’échange", "datetime-local", true], ["gallery_id", "Galerie associée (référence)", "text"], ["contact_id", "Contact associé (référence)", "text"]],
};

const DISPLAY_COLUMNS = {
  galleries: [["name", "Galerie"], ["city", "Ville"], ["country", "Pays"], ["status", "Étape"], ["priority", "Priorité"], ["next_followup_at", "Relance"]],
  contacts: [["name", "Contact"], ["role", "Fonction"], ["email", "E-mail"], ["gallery_id", "Galerie liée"], ["phone", "Téléphone"]],
  messages: [["sender_name", "Expéditeur"], ["subject", "Sujet"], ["received_at", "Réception"], ["status", "Statut"]],
  tasks: [["title", "À faire"], ["due_at", "Échéance"], ["priority", "Priorité"], ["status", "Statut"]],
  interactions: [["kind", "Type"], ["summary", "Échange"], ["occurred_at", "Date"]],
};

const MODULES = { galleries: "Galeries", contacts: "Contacts", interactions: "Historique des échanges", messages: "Messages", tasks: "Tâches et relances" };

function friendly(value) {
  if (value == null || value === "") return "—";
  if (STATUS_LABELS[value]) return STATUS_LABELS[value];
  if (/^\d{4}-\d{2}-\d{2}/u.test(String(value))) return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(value));
  return String(value);
}

function PreviewBar() {
  return import.meta.env.DEV ? <div className="preview-banner"><strong>Aperçu local</strong><span>Les saisies restent en mémoire dans ce navigateur de test et disparaissent au rechargement. Aucune donnée n’est envoyée.</span></div> : null;
}

function PreviewStore() {
  const [records, setRecords] = useState({ galleries: [], contacts: [], messages: [], tasks: [], documents: [] });
  const [files, setFiles] = useState({});
  const save = (next) => setRecords((current) => ({ ...current, ...next }));
  const api = useMemo(() => ({
    dashboard: async () => ({ galleries: records.galleries.length, contacts: records.contacts.length, toContact: records.galleries.filter((x) => ["to_contact", "to_research"].includes(x.status)).length, contacted: records.galleries.filter((x) => x.status !== "to_research").length, replies: records.messages.length, discussions: records.galleries.filter((x) => x.status === "in_discussion").length, followupsToday: records.tasks.filter((x) => x.status === "open").length, overdueTasks: 0, inboundMessages: records.messages.length, recent: [] }),
    list: async (table, q = "") => (records[table] || []).filter((row) => !q || Object.values(row).some((value) => String(value || "").toLowerCase().includes(q.toLowerCase()))),
    create: async (table, value) => { const row = { ...value, id: crypto.randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() }; save({ [table]: [...(records[table] || []), row] }); return row; },
    update: async (table, id, value) => { const rows = (records[table] || []).map((row) => row.id === id ? { ...row, ...value, updated_at: new Date().toISOString() } : row); save({ [table]: rows }); return rows.find((row) => row.id === id); },
    remove: async (table, id) => save({ [table]: (records[table] || []).filter((row) => row.id !== id) }),
    stats: async () => ({ scope: "prospection", pipeline: Object.entries(records.galleries.reduce((out, row) => ({ ...out, [row.status || "to_research"]: (out[row.status || "to_research"] || 0) + 1 }), {})).map(([status, total]) => ({ status, total })), activity: [], publicSite: { available: false, reason: "Les mesures du site public ne sont pas connectées." } }),
    me: async () => ({ email: "mode aperçu local" }),
    exportAll: async () => ({ format: "francois-benett-staff-preview-v1", exportedAt: new Date().toISOString(), data: records }),
    upload: async (form) => { const file = form.get("file"); const row = { id: crypto.randomUUID(), file_name: file.name, mime_type: file.type, byte_size: file.size, category: form.get("category"), created_at: new Date().toISOString() }; setFiles((current) => ({ ...current, [row.id]: file })); save({ documents: [...records.documents, row] }); },
    download: async (id, name) => { const file = files[id]; if (!file) throw new Error("Document absent de l’aperçu local."); const link = document.createElement("a"); link.href = URL.createObjectURL(file); link.download = name; link.click(); URL.revokeObjectURL(link.href); },
  }), [records, files]);
  return api;
}

function RecordDialog({ type, initial, onClose, onSave }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // eslint-disable-next-line react-hooks/refs -- Escape handler reads the latest close callback.
  closeRef.current = onClose;
  const fields = FORM_FIELDS[type] || [];
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = dialogRef.current;
    const focusable = () => [...(dialog?.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])") || [])];
    focusable()[0]?.focus();
    function handleKeydown(event) {
      if (event.key === "Escape") { event.preventDefault(); closeRef.current(); }
      if (event.key === "Tab") {
        const items = focusable();
        if (!items.length) { event.preventDefault(); dialog?.focus(); return; }
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
      }
    }
    document.addEventListener("keydown", handleKeydown);
    return () => { document.removeEventListener("keydown", handleKeydown); if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, []);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    for (const key of ["priority"]) if (data[key]) data[key] = Number(data[key]);
    try { await onSave(data); onClose(); } catch (cause) { setError(cause.message); } finally { setBusy(false); }
  }
  return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}><section className="dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="record-dialog-title"><button className="dialog-close" type="button" onClick={onClose} aria-label="Fermer">×</button><p className="eyebrow">FICHE PRIVÉE</p><h2 id="record-dialog-title">{initial ? "Modifier la fiche" : `Ajouter — ${MODULES[type] || type}`}</h2><form onSubmit={submit} className="record-form"><div className="form-grid">{fields.map(([name, label, kind, required, options]) => <label className={kind === "textarea" ? "form-field form-field-wide" : "form-field"} key={name}><span>{label}{required ? " *" : ""}</span>{kind === "textarea" ? <textarea name={name} defaultValue={initial?.[name] || ""} required={required} rows={name === "body" || name === "notes" ? 5 : 3} /> : kind === "select" ? <select name={name} defaultValue={initial?.[name] || options?.[0]?.[0]}>{(options || []).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select> : <input name={name} type={kind} min={kind === "number" ? 1 : undefined} max={kind === "number" ? 5 : undefined} step={kind === "number" ? 1 : undefined} required={required} defaultValue={kind === "datetime-local" && initial?.[name] ? String(initial[name]).slice(0, 16) : initial?.[name] || (name === "priority" ? 3 : "")} />}</label>)}</div>{error && <p className="form-error" role="alert">{error}</p>}<div className="dialog-actions"><button className="button button-quiet" type="button" onClick={onClose}>Annuler</button><button className="button button-primary" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer"}</button></div></form></section></div>;
}

function App() {
  const preview = import.meta.env.DEV && new URLSearchParams(location.search).get("preview") === "1";
  const previewApi = PreviewStore();
  const api = useMemo(() => preview ? previewApi : ({
    dashboard: getDashboard, list, create, update, remove, stats: getStats,
    me: () => request("/me"),
    exportAll: () => request("/export"),
    upload: async (form) => request("/documents", { method: "POST", body: form }),
    download: downloadPrivateDocument,
  }), [preview, previewApi]);
  const [section, setSection] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [identity, setIdentity] = useState(null);
  const currentIdentity = preview ? { email: "aperçu local" } : identity;
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [dialog, setDialog] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (preview) return;
    if (import.meta.env.DEV) { setError("Aucun service Cloudflare n’est connecté. Ouvre ?preview=1 pour explorer l’interface avec des données éphémères."); setLoading(false); return; }
    api.me().then(setIdentity).catch((cause) => setError(cause.message));
  }, [api, preview]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError("");
    if (import.meta.env.DEV && !preview) {
      setError("Aucun service Cloudflare n’est connecté. Ouvre ?preview=1 pour explorer l’interface avec des données éphémères.");
      setLoading(false);
      return () => { cancelled = true; };
    }
    if (import.meta.env.DEV && !preview) {
      setError("Aucun service Cloudflare n’est connecté. Ouvre ?preview=1 pour explorer l’interface avec des données éphémères.");
      setLoading(false);
      return () => { cancelled = true; };
    }
    const run = async () => {
      try {
        if (section === "overview") setDashboard(await api.dashboard());
        else if (section === "stats") setStats(await api.stats());
        else if (section === "documents") setRows(await api.list("documents", search ? `q=${encodeURIComponent(search)}` : ""));
        else if (MODULES[section]) {
          const params = new URLSearchParams(); if (search) params.set("q", search); if (status) params.set("status", status);
          setRows(await api.list(section, params.toString()));
        }
      } catch (cause) { if (!cancelled) setError(cause.message); }
      finally { if (!cancelled) setLoading(false); }
    };
    run(); return () => { cancelled = true; };
  }, [api, section, search, status, identity, preview]);

  const title = NAV.find(([key]) => key === section)?.[1] || "Espace Staff";
  const refresh = () => { setIdentity((current) => current ? { ...current } : current); };
  async function saveRecord(type, value, initial) { if (initial) await api.update(type, initial.id, value); else await api.create(type, value); refresh(); }
  async function deleteRecord(type, row) { if (!window.confirm(`Supprimer « ${row.name || row.title || row.subject || row.file_name} » ? Cette action est définitive.`)) return; await api.remove(type, row.id); refresh(); }
  async function uploadDocument(event) { event.preventDefault(); setUploading(true); setError(""); try { await api.upload(new FormData(event.currentTarget)); event.currentTarget.reset(); refresh(); } catch (cause) { setError(cause.message); } finally { setUploading(false); } }
  async function exportBackup() { try { const data = await api.exportAll(); const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `francois-benett-staff-${new Date().toISOString().slice(0, 10)}.json`; link.click(); URL.revokeObjectURL(link.href); } catch (cause) { setError(cause.message); } }

  return <><PreviewBar />{preview && <div className="preview-query-notice">Aperçu de l’interface : aucun service distant n’est contacté. <button type="button" onClick={() => { history.replaceState(null, "", location.pathname); location.reload(); }}>Quitter l’aperçu</button></div>}<div className="staff-shell"><aside className="sidebar"><a className="brand" href="/" aria-label="François Benett, espace Staff"><span className="brand-mark">FB</span><span><strong>FRANÇOIS BENETT</strong><small>ESPACE STAFF</small></span></a><div className="sidebar-caption">ESPACE DE TRAVAIL</div><nav aria-label="Navigation Staff">{NAV.map(([key, label, icon]) => <button className={`nav-link ${section === key ? "is-active" : ""}`} key={key} onClick={() => { setSection(key); setSearch(""); setStatus(""); }} aria-current={section === key ? "page" : undefined}><span className="nav-icon" aria-hidden="true">{icon}</span><span>{label}</span>{key === "tasks" && dashboard?.followupsToday > 0 && <span className="nav-count">{dashboard.followupsToday}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="user-monogram">FB</div><div className="user-info"><strong>François Benett</strong><span>{currentIdentity?.email || "Compte protégé par Access"}</span></div><span className="security-dot" title="Session protégée" /></div></aside>
    <main className="main-area"><header className="topbar"><div><p className="eyebrow">PILOTAGE PRIVÉ</p><h1>{title}</h1></div><div className="topbar-actions"><button className="button button-quiet export-button" onClick={exportBackup}>Exporter les données</button><a className="site-link" href="https://www.benett-peintre.fr" target="_blank" rel="noreferrer">Voir le site ↗</a></div></header>
      {error && <div className="alert" role="alert"><span>{error}</span><button onClick={() => setError("")} aria-label="Fermer l’alerte">×</button></div>}
      {!preview && error.includes("Authentification") && <section className="setup-card"><div className="setup-icon">◇</div><div><h2>Connexion Cloudflare Access requise</h2><p>Cette application locale est isolée. Les connexions Cloudflare et les données D1/R2 ne sont pas configurées dans cette version de développement.</p></div></section>}
      {section === "overview" && <Dashboard data={dashboard} loading={loading} onNavigate={setSection} />}
      {MODULES[section] && <section className="content-section"><div className="section-toolbar"><label className="search-box"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Rechercher dans ${MODULES[section].toLowerCase()}…`} aria-label={`Rechercher dans ${MODULES[section].toLowerCase()}`} /></label><div className="toolbar-actions">{["galleries", "messages", "tasks"].includes(section) && <select className="status-filter" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filtrer par statut"><option value="">Tous les statuts</option>{Object.entries(STATUS_LABELS).map(([value, text]) => <option value={value} key={value}>{text}</option>)}</select>}<button className="button button-primary" onClick={() => setDialog({ type: section })}>＋ Ajouter</button><button className="button button-quiet" onClick={() => rows.length && csvDownload(rows, `${section}-francois-benett.csv`)} disabled={!rows.length}>CSV ↓</button></div></div><RecordList type={section} rows={rows} loading={loading} onEdit={(row) => setDialog({ type: section, initial: row })} onDelete={(row) => deleteRecord(section, row)} /></section>}
      {section === "tasks" && <p className="module-note">Les tâches ouvertes sont également visibles dans « À faire aujourd’hui ». Les rappels restent dans l’espace Staff; aucun courriel ou notification externe n’est envoyé.</p>}
      {section === "messages" && <div className="module-note"><strong>Alimentation des messages :</strong> les demandes existantes restent dans la boîte e-mail Resend. Cette interface permet de suivre des messages ajoutés manuellement. La connexion automatique au formulaire public nécessiterait une modification séparée de son API; elle n’est pas incluse afin de préserver le site public.</div>}
      {section === "documents" && <section className="content-section"><form className="upload-card" onSubmit={uploadDocument}><div><p className="eyebrow">ARCHIVES PRIVÉES</p><h2>Ajouter un document</h2><p>PDF, images, texte ou documents Office · 10 Mo maximum.</p></div><label className="file-picker"><span>Choisir un fichier</span><input name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp,text/plain,application/rtf,.docx,.xlsx" required /></label><select name="category" aria-label="Catégorie du document"><option value="portfolio">Portfolio</option><option value="biography">Biographie</option><option value="artistic_file">Dossier artistique</option><option value="catalogue">Catalogue des œuvres</option><option value="photographs">Photographies</option><option value="administrative">Administratif</option><option value="correspondence">Correspondances</option><option value="press">Presse</option><option value="other">Autres</option></select><button className="button button-primary" disabled={uploading}>{uploading ? "Ajout…" : "Ajouter le document"}</button></form><div className="document-list">{loading ? <Loading /> : rows.length ? rows.map((row) => <article className="document-row" key={row.id}><div className="document-icon">PDF</div><div className="document-info"><strong>{row.file_name}</strong><span>{row.category} · {(row.byte_size / 1024).toFixed(0)} Ko · {friendly(row.created_at)}</span></div><button className="button button-quiet" onClick={() => api.download(row.id, row.file_name).catch((cause) => setError(cause.message))}>Télécharger</button><button className="icon-button danger-text" onClick={() => deleteRecord("documents", row)} aria-label={`Supprimer ${row.file_name}`}>×</button></article>) : <EmptyState title="Aucun document" text="Les fichiers ajoutés apparaîtront dans cette bibliothèque privée." />}</div></section>}
      {section === "stats" && <StatsView stats={stats} loading={loading} />}
      <footer className="staff-footer"><span>François Benett · Espace privé</span><span>{preview ? "Données éphémères de démonstration" : "Données protégées par Cloudflare Access"}</span></footer>
    </main></div>{dialog && <RecordDialog type={dialog.type} initial={dialog.initial} onClose={() => setDialog(null)} onSave={(value) => saveRecord(dialog.type, value, dialog.initial)} />}</>;
}

function Dashboard({ data, loading, onNavigate }) {
  if (loading && !data) return <Loading />;
  const cards = [["Galeries", data?.galleries || 0, "galleries"], ["Contacts", data?.contacts || 0, "contacts"], ["À contacter", data?.toContact || 0, "galleries"], ["Contactées", data?.contacted || 0, "galleries"], ["Réponses suivies", data?.replies || 0, "messages"], ["Discussions", data?.discussions || 0, "galleries"], ["Relances du jour", data?.followupsToday || 0, "tasks"], ["Demandes saisies", data?.inboundMessages || 0, "messages"]];
  return <><section className="welcome-panel"><div><p className="eyebrow">VOTRE ACTIVITÉ</p><h2>Une vision claire de vos échanges.</h2><p>Organisez la prospection, les relations et les prochaines étapes depuis un espace privé.</p></div><div className="welcome-seal" aria-hidden="true">FB<span>ATELIER</span></div></section><section className="metric-grid" aria-label="Indicateurs clés">{cards.map(([label, value, target]) => <button className="metric-card" key={label} onClick={() => onNavigate(target)}><span>{label}</span><strong>{value}</strong><i>Voir le module ↗</i></button>)}</section><section className="dashboard-bottom"><article className="panel today-panel"><div className="panel-heading"><div><p className="eyebrow">À PRIORISER</p><h2>À faire aujourd’hui</h2></div><button className="text-button" onClick={() => onNavigate("tasks")}>Toutes les tâches →</button></div>{data?.overdueTasks > 0 && <div className="overdue-banner">{data.overdueTasks} relance{data.overdueTasks > 1 ? "s" : ""} en retard</div>}{data?.recent?.length ? <ul className="activity-list">{data.recent.map((item) => <li key={item.id}><span className="activity-mark" /><div><strong>{item.summary}</strong><small>{friendly(item.occurred_at)} · {item.entity_type}</small></div></li>)}</ul> : <EmptyState title="Votre espace est prêt" text="Ajoutez une galerie ou une tâche pour commencer à structurer votre prospection." action={<button className="button button-primary" onClick={() => onNavigate("galleries")}>Ajouter une galerie</button>} />}</article><article className="panel quick-panel"><p className="eyebrow">ACCÈS RAPIDE</p><h2>Continuer le suivi</h2><div className="quick-links">{[["galleries", "Ajouter une galerie", "＋"], ["contacts", "Créer un contact", "＋"], ["tasks", "Planifier une relance", "＋"], ["documents", "Archiver un document", "＋"]].map(([key, label, icon]) => <button key={key} onClick={() => onNavigate(key)}><span>{icon}</span>{label}<b>→</b></button>)}</div></article></section></>;
}

function RecordList({ type, rows, loading, onEdit, onDelete }) {
  if (loading) return <Loading />;
  if (!rows.length) return <EmptyState title="Aucune fiche pour le moment" text="Utilisez le bouton « Ajouter » pour créer votre première entrée. Les données sont privées et ne seront pas préremplies avec des coordonnées inventées." />;
  const columns = DISPLAY_COLUMNS[type] || [];
  return <div className="record-grid">{rows.map((row) => <article className="record-card" key={row.id}><div className="record-card-top"><div><h2>{row.name || row.title || row.subject || row.summary}</h2><span className="record-subtitle">{row.email || row.sender_email || row.city || row.sender_name || row.kind || "Fiche privée"}</span></div><div className="record-actions"><button className="icon-button" onClick={() => onEdit(row)} aria-label="Modifier la fiche">✎</button><button className="icon-button danger-text" onClick={() => onDelete(row)} aria-label="Supprimer la fiche">×</button></div></div><dl className="record-details">{columns.filter(([key]) => !["name", "title", "subject", "summary"].includes(key)).map(([key, label]) => <div key={key}><dt>{label}</dt><dd className={key === "status" ? `status-pill status-${row[key]}` : ""}>{friendly(row[key])}</dd></div>)}</dl>{type === "messages" && <p className="message-preview">{row.body}</p>}{type === "tasks" && row.description && <p className="message-preview">{row.description}</p>}</article>)}</div>;
}

function StatsView({ stats, loading }) {
  if (loading) return <Loading />;
  return <section className="content-section"><div className="stats-intro"><p className="eyebrow">INDICATEURS PRIVÉS</p><h2>Le rythme de votre prospection.</h2><p>Ces chiffres décrivent uniquement les données enregistrées dans le Staff. Ils ne suivent pas les visiteurs du site public.</p></div><div className="stats-grid"><article className="panel"><h3>Pipeline des galeries</h3>{stats?.pipeline?.length ? <ul className="pipeline-list">{stats.pipeline.map((row) => <li key={row.status}><span>{STATUS_LABELS[row.status] || row.status}</span><strong>{row.total}</strong></li>)}</ul> : <EmptyState title="Pas encore de données" text="Le pipeline apparaîtra dès que des galeries seront enregistrées." />}</article><article className="panel"><h3>Activité par mois</h3>{stats?.activity?.length ? <ul className="pipeline-list">{stats.activity.map((row, index) => <li key={`${row.month}-${row.entity_type}-${row.action}-${index}`}><span>{row.month} · {row.entity_type} · {row.action}</span><strong>{row.total}</strong></li>)}</ul> : <EmptyState title="Historique vide" text="Les actions enregistrées formeront ici une tendance mensuelle." />}</article></div><div className="module-note"><strong>Statistiques du site public :</strong> non connectées. Les mesures existantes restent gérées par Vercel. Les importer nécessiterait un accès API et une configuration externe qui ne sont pas inclus.</div></section>;
}

function EmptyState({ title, text, action }) { return <div className="empty-state"><span className="empty-emblem" aria-hidden="true">✳</span><h3>{title}</h3><p>{text}</p>{action}</div>; }
function Loading() { return <div className="loading-state" role="status">Chargement des données…</div>; }

createRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);
