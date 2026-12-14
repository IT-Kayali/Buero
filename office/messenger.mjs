// Messenger-Logik des KI-Büros: Nachrichtenspeicher, Anhänge, Projekte, KI-Anfragen, Bewertungen.
// Keine Abhängigkeiten. Alles liegt in office/data/ (nur der Inhaber ändert es über die Oberfläche).
import fs from 'node:fs';
import path from 'node:path';
import { OFFICE, ROOT, team, load, now } from './lib.mjs';

const DATA = path.join(OFFICE, 'data');
fs.mkdirSync(DATA, { recursive: true });
const F = { msg: path.join(DATA, 'messages.json'), proj: path.join(DATA, 'projects.json'), ki: path.join(DATA, 'ki-anfragen.json'), rate: path.join(DATA, 'ratings.json') };
const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const wr = (f, v) => { const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(v, null, 1)); fs.renameSync(t, f); };
let broadcast = () => {};
export const setBroadcast = fn => { broadcast = fn; };
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clip = (s, n) => String(s ?? '').slice(0, n);

/* ---------- Dateien sicher ausliefern ---------- */
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8', csv: 'text/plain; charset=utf-8', json: 'text/plain; charset=utf-8', html: 'text/html; charset=utf-8', css: 'text/plain; charset=utf-8', js: 'text/plain; charset=utf-8', mjs: 'text/plain; charset=utf-8', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', zip: 'application/zip', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
export const mimeOf = f => MIME[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream';
export const kindOf = f => { const e = path.extname(f).slice(1).toLowerCase(); return ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(e) ? 'image' : ['mp4', 'webm'].includes(e) ? 'video' : e === 'pdf' ? 'pdf' : ['docx', 'xlsx', 'pptx', 'csv', 'md', 'txt', 'json', 'html'].includes(e) ? 'doc' : 'file'; };
const realRoots = () => ['arbeit', 'projekte'].map(d => { try { return fs.realpathSync(path.join(ROOT, d)); } catch { return null; } }).filter(Boolean);
export function safePath(rel) {
  const p = path.posix.normalize(String(rel || '').replace(/\\/g, '/'));
  if (!p || p.startsWith('..') || path.isAbsolute(p) || !/^(arbeit|projekte)(\/|$)/.test(p)) return null;
  if (p.split('/').some(s => (s.startsWith('.') && s !== '.') || s === 'node_modules')) return null;
  const abs = path.join(ROOT, p);
  try { const real = fs.realpathSync(abs); if (!realRoots().some(r => real === r || real.startsWith(r + path.sep))) return null; return { rel: p, abs: real }; } catch { return null; }
}
export function fileInfo(rel) {
  const s = safePath(rel); if (!s) return null;
  try { const st = fs.statSync(s.abs); if (!st.isFile()) return null; return { path: s.rel, name: path.basename(s.rel), size: st.size, kind: kindOf(s.rel) }; } catch { return null; }
}
export function listDir(rel) {
  const s = safePath(rel); if (!s) throw new Error('Ordner nicht erlaubt');
  let out = []; try { out = fs.readdirSync(s.abs, { withFileTypes: true }); } catch { return []; }
  return out.filter(e => !e.name.startsWith('.') && e.name !== 'node_modules').slice(0, 400).map(e => { const p = s.rel + '/' + e.name; try { const st = fs.statSync(path.join(s.abs, e.name)); return e.isDirectory() ? { name: e.name, path: p, dir: true, mtime: st.mtimeMs } : { name: e.name, path: p, kind: kindOf(e.name), size: st.size, mtime: st.mtimeMs }; } catch { return null; } }).filter(Boolean).sort((a, b) => (b.mtime || 0) - (a.mtime || 0)).slice(0, 200);
}
export function extract(text) {
  text = String(text || '');
  const links = [...new Set([...text.matchAll(/https?:\/\/[^\s<>"'`)\]]+/g)].map(m => m[0].replace(/[.,;:!?]+$/, '')))].slice(0, 8);
  const files = [];
  for (const m of text.matchAll(/(?:^|[\s`'"(\[])((?:arbeit|projekte)\/[^\s`'"<>()\[\]]+\.[A-Za-z0-9]{1,6})/g)) { const fi = fileInfo(m[1].replace(/[.,;:!?]+$/, '')); if (fi && !files.some(f => f.path === fi.path)) files.push(fi); }
  return { links, files: files.slice(0, 10) };
}

/* ---------- Nachrichten ---------- */
let MSGS = rd(F.msg, []);
{ // Aufräumen: Fehlerschleife im KI-Chat (alte Version) entfernen, gleiche Statusmeldungen zusammenfassen
  const n = MSGS.length;
  MSGS = MSGS.filter((m, i, a) => !(m.thread === 'ki' && m.from === 'ki' && (/unknown option '--check/.test(m.text || '') || (/^(⏳|📥)/.test(m.text || '') && a.slice(i + 1).some(x => x.thread === 'ki' && x.text === m.text)) || m.text === 'offen')));
  if (MSGS.length !== n) setTimeout(() => { try { wr(F.msg, MSGS); } catch {} }, 0);
}
let saveT = null;
const saveMsgs = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { wr(F.msg, MSGS); } catch {} }, 300); };
export const listMessages = () => MSGS;
export function addMessage(m) {
  const msg = { id: uid('m'), at: now(), kind: 'chat', text: '', files: [], links: [], ...m, text: clip(m.text, 6000) };
  msg.files = (m.files || []).map(f => typeof f === 'string' ? fileInfo(f) : f).filter(Boolean).slice(0, 12);
  msg.links = (m.links || []).slice(0, 8);
  MSGS.push(msg);
  const same = MSGS.filter(x => x.thread === msg.thread); if (same.length > 400) { const drop = new Set(same.slice(0, same.length - 400)); MSGS = MSGS.filter(x => !drop.has(x)); }
  if (MSGS.length > 4000) MSGS = MSGS.slice(-3500);
  saveMsgs(); broadcast('msg', msg); return msg;
}
export const threadOfTo = to => to === 'chief' || !to ? 'chief' : to;

// Ergebnisse eines Auftrags als Nachrichten verteilen (Chat mit Dateien und Links)
export function onRunFinished(r) {
  const tm = team(), isAgent = s => tm.agents.some(a => a.slug === s);
  const per = new Map(); let allFiles = [];
  for (const l of r.lines || []) {
    const who = l.who === 'chief' ? 'chief-of-staff' : l.who;
    if (!per.has(who)) per.set(who, { text: '', files: [] });
    const e = per.get(who);
    if (l.kind === 'text') e.text = l.text;
    const m = l.kind === 'tool' && /^(Write|Edit|MultiEdit|NotebookEdit): (.+)$/.exec(l.text || '');
    if (m) { const fi = fileInfo(m[2]); if (fi && !e.files.some(f => f.path === fi.path)) e.files.push(fi); }
  }
  for (const [who, e] of per) { allFiles.push(...e.files.filter(f => !f.path.startsWith('arbeit/_intern/'))); }
  const res = (r.lines || []).filter(l => l.kind === 'result').pop();
  const resText = res ? res.text : (r.status === 'failed' ? 'Der Auftrag ist fehlgeschlagen.' : r.status === 'stopped' ? 'Der Auftrag wurde gestoppt.' : '');
  const th = r.thread || threadOfTo(r.to), direct = isAgent(th);
  for (const [who, e] of per) {
    if (!isAgent(who) || who === th || (!e.files.length && !e.text)) continue;
    const ex = extract(e.text);
    addMessage({ thread: th === 'all' ? 'all' : who, from: who, text: e.text, files: [...e.files, ...ex.files], links: ex.links, run: r.id, kind: 'result' });
  }
  const ex = extract(resText);
  const files = []; for (const f of [...allFiles, ...ex.files]) if (!files.some(x => x.path === f.path)) files.push(f);
  const lead = th.startsWith('dept:') ? ((tm.departments.find(d => d.id === th.slice(5)) || {}).lead) : '';
  addMessage({ thread: th, from: direct ? th : (lead || 'chief-of-staff'), text: (r.status === 'failed' ? '⚠ ' : r.status === 'stopped' ? '⏹ ' : '') + (resText || 'Fertig.'), files, links: ex.links, run: r.id, kind: 'result', error: r.status === 'failed' });
}

// Wenn eine Aufgabe zur Freigabe bereit ist, meldet sich der Mitarbeiter im Chat
const seen = new Map(); let seenInit = false;
export function onBoard(b) {
  for (const t of b.tasks) {
    const prev = seen.get(t.id); seen.set(t.id, t.status);
    if (!seenInit || prev === t.status || t.status !== 'review') continue;
    const ex = extract(t.output || ''); const files = [...ex.files];
    if (t.project && /^[\w .-]+$/.test(t.project)) {
      const dir = 'arbeit/' + t.project.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
      for (const d of [dir, 'arbeit/' + t.project]) { try { for (const e of listDir(d)) if (!e.dir && e.mtime > Date.parse(t.created) - 60000 && !files.some(f => f.path === e.path)) files.push(fileInfo(e.path)); } catch {} }
    }
    addMessage({ thread: team().agents.some(a => a.slug === t.owner) ? t.owner : 'chief', from: t.owner, text: `Fertig: ${t.title}. Bitte prüfen und freigeben.`, files: files.filter(Boolean).slice(0, 8), links: ex.links, task: t.id, kind: 'task' });
  }
  seenInit = true;
}

/* ---------- Projekte ---------- */
const slugify = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
export const listProjects = () => rd(F.proj, []);
export function saveProject(b) {
  const list = listProjects(), tm = team();
  const valid = m => /^dept:/.test(m) ? tm.departments.some(d => d.id === m.slice(5)) : tm.agents.some(a => a.slug === m);
  if (b.action === 'add') {
    const name = clip(b.name, 60).trim(); if (!name) throw new Error('Projektname fehlt');
    let id = slugify(name); if (!id) throw new Error('Projektname ungültig'); while (list.some(p => p.id === id)) id += '-2';
    const p = { id, name, desc: clip(b.desc, 600), color: /^#[0-9a-fA-F]{6}$/.test(b.color || '') ? b.color : '#0b5d63', members: (b.members || []).map(String).filter(valid).slice(0, 40), status: 'aktiv', created: now() };
    list.push(p); fs.mkdirSync(path.join(ROOT, 'arbeit', id), { recursive: true }); wr(F.proj, list); broadcast('projects', list); return p;
  }
  const p = list.find(x => x.id === b.id); if (!p) throw new Error('Projekt nicht gefunden');
  if (b.action === 'update') { if (b.name) p.name = clip(b.name, 60).trim(); if (b.desc !== undefined) p.desc = clip(b.desc, 600); if (/^#[0-9a-fA-F]{6}$/.test(b.color || '')) p.color = b.color; if (b.members) p.members = b.members.map(String).filter(valid).slice(0, 40); }
  else if (b.action === 'archive') p.status = 'archiv'; else if (b.action === 'restore') p.status = 'aktiv';
  else throw new Error('Unbekannte Aktion');
  wr(F.proj, list); broadcast('projects', list); return p;
}
export function projectContext(id) {
  const p = listProjects().find(x => x.id === id); if (!p) return null;
  const tm = team(), who = p.members.map(m => m.startsWith('dept:') ? 'Abteilung ' + ((tm.departments.find(d => d.id === m.slice(5)) || {}).name || m) : ((tm.agents.find(a => a.slug === m) || {}).name || m));
  return { p, text: `Projekt „${p.name}“ (Kennung ${p.id}, Ordner arbeit/${p.id}/).${p.desc ? ' Beschreibung: ' + p.desc + '.' : ''}${who.length ? ' Beteiligte: ' + who.join(', ') + '.' : ''} Lege Aufgaben dafür mit --project ${p.id} an und speichere Ergebnisse unter arbeit/${p.id}/.` };
}

/* ---------- Anfragen an die KI (Claude) ---------- */
export const kiList = () => rd(F.ki, []);
export function kiAdd(text, files) {
  const list = kiList(); const e = { id: uid('k'), time: now(), text: clip(text, 4000), files: (files || []).slice(0, 8), status: 'offen', antwort: '' };
  list.push(e); wr(F.ki, list); kiSnap.set(e.id, e.status + '|'); return e;
}
export function kiPatch(ids, patch) {
  const list = kiList(); for (const e of list) if (ids.includes(e.id)) { Object.assign(e, patch); kiSnap.set(e.id, e.status + '|' + (e.antwort || '')); }
  wr(F.ki, list);
}
export function patchMessages(pred, patch) {
  for (const m of MSGS) if (pred(m)) { Object.assign(m, patch); broadcast('msgupdate', m); }
  saveMsgs();
}
const kiSnap = new Map(kiList().map(e => [e.id, e.status + '|' + (e.antwort || '')]));
export function watchKi() {
  setInterval(() => {
    for (const e of kiList()) {
      const k = e.status + '|' + (e.antwort || ''); if (kiSnap.get(e.id) === k) continue; const first = !kiSnap.has(e.id); kiSnap.set(e.id, k); if (first) continue;
      if (e.status !== 'erledigt' || !e.antwort || /^(Übernommen|Verworfen)\.$/.test(e.antwort)) continue;
      const ex = extract(e.antwort || '');
      addMessage({ thread: 'ki', from: 'ki', text: (e.status === 'erledigt' ? '✔ Erledigt: ' : e.status === 'in Arbeit' ? '⏳ Ich arbeite daran: ' : '') + (e.antwort || e.status), files: [...(e.dateien || []), ...ex.files], links: ex.links, kind: 'ki' });
    }
  }, 2500).unref();
}

/* ---------- Bewertungen ---------- */
export const listRatings = () => rd(F.rate, { entries: [] });
export function addRating(b) {
  const tm = team(); const agent = String(b.agent || '');
  if (!tm.agents.some(a => a.slug === agent) && agent !== 'chief-of-staff') throw new Error('Unbekannter Mitarbeiter');
  const stars = Math.round(+b.stars); if (!(stars >= 1 && stars <= 5)) throw new Error('Sterne: 1 bis 5');
  const d = listRatings(); const task = b.task ? String(b.task).slice(0, 20) : '';
  if (task) d.entries = d.entries.filter(e => !(e.agent === agent && e.task === task));
  const e = { id: uid('r'), at: now(), agent, stars, task, note: clip(b.note, 300) }; d.entries.push(e); d.entries = d.entries.slice(-3000); wr(F.rate, d);
  broadcast('rating', { agent }); return e;
}
// Wertung 0–100: Qualität (Sterne des Inhabers) 50 %, Rückläufer 20 %, Abschlussquote 20 %, Pünktlichkeit 10 %
export function ratingStats() {
  const b = load(), d = listRatings(), tm = team(), out = {};
  for (const slug of [...tm.agents.map(a => a.slug), 'chief-of-staff']) {
    const mine = b.tasks.filter(t => t.owner === slug), es = d.entries.filter(e => e.agent === slug);
    const done = mine.filter(t => t.status === 'done').length, rev = mine.filter(t => t.status === 'review').length;
    const back = mine.reduce((n, t) => n + (t.log || []).filter(l => /^Zurück/.test(l.what || '')).length, 0);
    const withDue = mine.filter(t => t.due && t.status === 'done' && t.doneAt), onTime = withDue.filter(t => t.doneAt <= t.due).length;
    const avg = es.length ? es.reduce((s, e) => s + e.stars, 0) / es.length : null;
    const parts = [];
    if (avg !== null) parts.push({ k: 'Qualität', w: 50, v: (avg - 1) / 4 * 100, info: `Ø ${avg.toFixed(1)} von 5 Sternen (${es.length} Bewertungen)` });
    if (done + rev + back > 0) parts.push({ k: 'Wenig Rückläufer', w: 20, v: 100 * (1 - back / Math.max(1, done + rev + back)), info: `${back} Mal zurückgegeben` });
    if (mine.length) parts.push({ k: 'Abschluss', w: 20, v: 100 * (done + rev) / mine.length, info: `${done + rev} von ${mine.length} Aufgaben fertig` });
    if (withDue.length) parts.push({ k: 'Pünktlichkeit', w: 10, v: 100 * onTime / withDue.length, info: `${onTime} von ${withDue.length} termingerecht` });
    const W = parts.reduce((s, p) => s + p.w, 0), score = W ? Math.round(parts.reduce((s, p) => s + p.v * p.w, 0) / W) : null;
    const level = score === null ? 'noch keine Bewertung' : score >= 85 ? 'Spitze' : score >= 70 ? 'Sehr gut' : score >= 55 ? 'Gut' : score >= 40 ? 'Ausbaufähig' : 'Kritisch';
    out[slug] = { score, stars: score === null ? null : Math.round(score / 10) / 2, level, parts: parts.map(p => ({ ...p, v: Math.round(p.v) })), tasks: { total: mine.length, done, review: rev, back }, ratings: es.length, avg: avg === null ? null : Math.round(avg * 10) / 10, last: es.slice(-3).reverse() };
  }
  return out;
}
