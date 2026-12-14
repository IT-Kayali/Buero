// KI-Werkstatt: bearbeitet Nachrichten an „KI (Claude)“ automatisch in einer KOPIE des Büros.
// Die Kopie liegt AUSSERHALB des Projektordners (Temp-Ordner), damit die Regeln des Chief of Staff
// (CLAUDE.md, Sperren in .claude/settings.json) dort nicht gelten. Im echten Büro ändert sich nichts,
// bis der Inhaber im Messenger „Übernehmen“ klickt.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync, execFile } from 'node:child_process';

let C = null; // { ROOT, OFFICE, CLAUDE, model(), auto(), MS, send }
let timer = null, running = false, child = null, stopped = false, progress = '';
const SKIP = new Set(['data', 'inbox', 'node_modules', '_backup', 'board.json', 'board.json.lock']);
const BASE = () => path.join(os.tmpdir(), 'ki-buero-werkstatt');
const OUT = () => path.join(C.OFFICE, 'data', 'ki-laeufe');
const BACKUP = () => path.join(C.OFFICE, '_backup');

function listFiles(dir, rel = '') {
  let out = [];
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    if (!rel && SKIP.has(e.name)) continue;
    if (e.name === 'node_modules' || e.name === '.git' || e.name.endsWith('.tmp')) continue;
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) out = out.concat(listFiles(dir, r)); else if (e.isFile()) out.push(r);
  }
  return out;
}
const hash = f => { try { return crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex'); } catch { return ''; } };
const rm = p => { try { fs.rmSync(p, { recursive: true, force: true }); } catch {} };
const say = (text, extra = {}) => C.MS.addMessage({ thread: 'ki', from: 'ki', kind: 'ki', text, ...extra });
function setProgress(t) { progress = t; try { C.send('kiprogress', { busy: running, text: t }); } catch {} }

export function init(cfg) {
  C = cfg;
  const pending = new Set(C.MS.listMessages().filter(m => m.kiRun && m.kiState === 'offen').map(m => m.kiRun));
  // Aufräumen: alte Arbeitskopien im Projekt (frühere Version) und verwaiste Läufe
  rm(path.join(C.ROOT, 'arbeit', '_intern', 'ki-werkstatt'));
  try { for (const f of fs.readdirSync(OUT())) if (!pending.has(f.replace(/\.json$/, ''))) rm(path.join(OUT(), f)); } catch {}
  try { for (const d of fs.readdirSync(BASE())) if (!pending.has(d)) rm(path.join(BASE(), d)); } catch {}
  const stale = C.MS.kiList().filter(e => e.status === 'in Arbeit').map(e => e.id);
  if (stale.length) C.MS.kiPatch(stale, { status: 'offen' });
  // Wächter: startet offene Wünsche, auch wenn sie von außen (Datei) dazukommen
  setInterval(() => { if (C.auto() && !running && C.MS.kiList().some(e => e.status === 'offen')) schedule(1000); }, 20000).unref();
}
export function schedule(delay = 6000) {
  if (!C || !C.auto()) return;
  clearTimeout(timer); timer = setTimeout(() => { run().catch(() => {}); }, delay); timer.unref?.();
}
export const busy = () => running;
export const status = () => ({ busy: running, progress, undo: lastBackup() ? true : false });

export function stop() {
  if (!running || !child) return false; stopped = true;
  try { if (process.platform === 'win32') execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }, () => {}); else child.kill(); } catch {}
  return true;
}

function history() {
  const ms = C.MS.listMessages().filter(m => m.thread === 'ki' && !m.error && !/^(📥|⏳)/.test(m.text || '')).slice(-16);
  return ms.map(m => (m.from === 'chef' ? 'Inhaber: ' : 'Du: ') + String(m.text || '').replace(/\s+/g, ' ').slice(0, 400)).join('\n') || '(noch kein Gespräch)';
}

const RULES = `# Rolle
Du bist „KI (Claude)“, der persönliche Entwickler-Assistent des Inhabers der Büro-Software „KI-Büro“.
Du sprichst mit ihm direkt im Messenger, wie in einem Chat, auf Deutsch, persönlich und klar.
Du bist hier der Entwickler: Du DARFST und SOLLST die Dateien unter office/ ändern.

# Aufbau
- office/server.mjs: Node-Server ohne Abhängigkeiten (API, SSE). office/messenger.mjs: Messenger-Daten.
- office/public/index.html: 3D-Büro (three.js, Szene, Figuren, Gebäude, Außenbereich).
- office/public/admin.html: Verwaltung (Team, Skills, Einstellungen). office/public/messenger.js/.css: Messenger.
- office/public/menschen.js + office/public/menschen/: echte 3D-Menschenmodelle (CC0) mit Bewegungen; nicht verändern oder ersetzen, nur nutzen.
- office/public/personen.js: Personen (Namen, Geschlecht, Aussehen, Porträts). Figuren und Umgebung stehen in index.html (figure(), buildEnv(), parking(), signs(), Tagesablauf schedTick()).
- README.md beschreibt alles.

# Regeln
- Nur Dateien unter office/ ändern oder anlegen. Kein npm install, kein Netzwerk, nichts veröffentlichen.
- Sicherheitsregeln des Servers einhalten (nur localhost, Dateizugriff nur in arbeit/ und projekte/, Uploads prüfen).
- Nach Änderungen an .mjs: node --check <datei>.
- Setze Wünsche in DIESER Sitzung vollständig um, auch wenn sie groß sind. Es gibt kein „später“:
  Wenn du antwortest, ist die Sitzung zu Ende. Kündige nichts an, baue es.
- Fallen dir dabei kleine, sichere Verbesserungen auf, baue sie mit ein und nenne sie unter „Zusätzlich verbessert“.
  Größere Ideen nennst du unter „Vorschläge“ (je ein Satz).
- Ist die Nachricht nur eine Frage, ein Gruß oder „ok“, ändere nichts und antworte kurz.
- Ist ein Wunsch wirklich unklar, frage nach und ändere nichts.

# Antwort
2 bis 6 kurze Sätze in einfachem Deutsch: was jetzt anders ist und wo er es sieht. Keine Dateipfade.
Die LETZTE Zeile ist genau eine von:
STATUS: GEBAUT    (du hast Dateien geändert)
STATUS: FRAGE     (du brauchst eine Antwort von ihm)
STATUS: ANTWORT   (nur Gespräch, nichts zu bauen)
`;

function prompt(entries, retry) {
  return `${retry ? 'ACHTUNG: Im ersten Versuch wurde NICHTS geändert, obwohl ein Wunsch vorlag. Setze ihn jetzt wirklich im Code um.\n\n' : ''}BISHERIGES GESPRÄCH:
${history()}

NEUE NACHRICHTEN DES INHABERS:
${entries.map((e, i) => `${i + 1}. ${e.text}${(e.files || []).length ? '\n   Anhänge (im Ordner anhaenge/): ' + e.files.map(f => path.basename(f)).join(', ') : ''}`).join('\n')}`;
}

const TOOLNAME = { Read: 'liest', Edit: 'bearbeitet', Write: 'schreibt', MultiEdit: 'bearbeitet', Grep: 'sucht in', Glob: 'sucht Dateien', Bash: 'prüft' };
function claude(dir, text, args) {
  return new Promise(resolve => {
    let res = null, buf = '', err = '', turns = 0;
    child = spawn(C.CLAUDE, args, { cwd: dir, shell: process.platform === 'win32', windowsHide: true });
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
    child.stdout.on('data', d => {
      buf += d; let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line) continue;
        let ev; try { ev = JSON.parse(line); } catch { continue; }
        if (ev.type === 'assistant') for (const c of ev.message?.content || []) if (c.type === 'tool_use') {
          turns++; const f = c.input?.file_path || c.input?.path || c.input?.pattern || c.input?.command || '';
          setProgress(`${TOOLNAME[c.name] || c.name} ${path.basename(String(f)).slice(0, 60)}`.trim() + ` · Schritt ${turns}`);
        }
        if (ev.type === 'result') res = ev;
      }
    });
    child.stderr.on('data', d => { err += d; if (err.length > 3000) err = err.slice(-3000); });
    const t = setTimeout(() => stop(), 40 * 60 * 1000);
    child.on('error', e => { clearTimeout(t); resolve({ ok: false, text: e.code === 'ENOENT' ? 'Claude Code wurde nicht gefunden.' : e.message }); });
    child.on('close', code => {
      clearTimeout(t); child = null;
      if (res) resolve({ ok: !res.is_error, text: String(res.result || '').trim(), sub: res.subtype, turns: res.num_turns });
      else resolve({ ok: false, text: (err.trim() || buf.trim() || 'Claude Code wurde beendet (Code ' + code + ').').slice(-1500) });
    });
    child.stdin.end(text);
  });
}

export async function run(manual = false) {
  if (running) return;
  const entries = C.MS.kiList().filter(e => e.status === 'offen' || (manual && e.status === 'fehlgeschlagen'));
  if (!entries.length) return;
  running = true; stopped = false; let failed = false;
  const ids = entries.map(e => e.id), runId = 'w' + Date.now().toString(36), dir = path.join(BASE(), runId);
  C.MS.kiPatch(ids, { status: 'in Arbeit' }); setProgress('startet …');
  try {
    // Arbeitskopie außerhalb des Projekts
    fs.mkdirSync(dir, { recursive: true });
    const base = {};
    for (const f of listFiles(C.OFFICE)) { const t = path.join(dir, 'office', f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(path.join(C.OFFICE, f), t); base[f] = hash(t); }
    try { fs.copyFileSync(path.join(C.ROOT, 'README.md'), path.join(dir, 'README.md')); } catch {}
    for (const e of entries) for (const f of e.files || []) { try { const src = path.join(C.ROOT, f); if (fs.existsSync(src)) { fs.mkdirSync(path.join(dir, 'anhaenge'), { recursive: true }); fs.copyFileSync(src, path.join(dir, 'anhaenge', path.basename(f))); } } catch {} }
    fs.writeFileSync(path.join(dir, 'CLAUDE.md'), RULES);
    fs.mkdirSync(path.join(dir, '.claude'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude', 'settings.json'), JSON.stringify({ permissions: { allow: ['Read', 'Glob', 'Grep', 'Edit', 'MultiEdit', 'Write', 'Bash(node:*)'], deny: ['WebFetch', 'WebSearch'] } }, null, 1));
    const tools = 'Read,Glob,Grep,Edit,MultiEdit,Write,Bash(node:*)';
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', '--allowedTools', process.platform === 'win32' ? `"${tools}"` : tools, '--max-turns', '150'];
    const m = C.model(); if (m) args.push('--model', m);

    const wd = path.join(dir, 'office');
    const diff = () => listFiles(wd).filter(f => hash(path.join(wd, f)) !== hash(path.join(C.OFFICE, f)));
    let out = await claude(dir, prompt(entries, false), args), changed = diff();
    let st = (/STATUS:\s*(GEBAUT|FRAGE|ANTWORT)/i.exec(out.text || '') || [])[1]?.toUpperCase() || '';
    if (!stopped && out.ok && !changed.length && st !== 'FRAGE' && st !== 'ANTWORT') {
      setProgress('zweiter Versuch …');
      out = await claude(dir, prompt(entries, true), args); changed = diff();
      st = (/STATUS:\s*(GEBAUT|FRAGE|ANTWORT)/i.exec(out.text || '') || [])[1]?.toUpperCase() || '';
    }
    const answer = String(out.text || '').replace(/\n?\s*STATUS:\s*\w+\s*$/i, '').trim();
    const bad = changed.filter(f => f.endsWith('.mjs') && spawnSync(process.execPath, ['--check', path.join(wd, f)], { windowsHide: true }).status);
    const created = changed.filter(f => !fs.existsSync(path.join(C.OFFICE, f)));

    if (stopped) {
      failed = true; C.MS.kiPatch(ids, { status: 'fehlgeschlagen' }); say('⏹ Gestoppt. Nichts wurde übernommen. Mit „Jetzt bearbeiten“ (ⓘ) kann ich neu anfangen.'); rm(dir);
    } else if (!out.ok && !changed.length) {
      failed = true; C.MS.kiPatch(ids, { status: 'fehlgeschlagen' });
      say('⚠ Das hat nicht geklappt: ' + (out.sub === 'error_max_turns' ? 'Die Aufgabe war zu groß für einen Durchgang.' : (out.text || 'unbekannter Fehler')) + '\nSchreib mir noch einmal oder klicke im Profil (ⓘ) auf „Jetzt bearbeiten“.', { error: true }); rm(dir);
    } else if (!changed.length) {
      const done = st === 'FRAGE' || st === 'ANTWORT';
      C.MS.kiPatch(ids, { status: done ? 'erledigt' : 'fehlgeschlagen', antwort: answer });
      say((answer || 'Okay.') + (done ? '' : '\n\n⚠ Ich habe dabei leider nichts geändert. Beschreibe den Wunsch etwas genauer oder klicke im Profil (ⓘ) auf „Jetzt bearbeiten“.'), done ? {} : { error: true });
      if (!done) failed = true; rm(dir);
    } else if (bad.length) {
      failed = true; C.MS.kiPatch(ids, { status: 'fehlgeschlagen' });
      say('⚠ Meine Änderung hatte einen Programmfehler und wird nicht angeboten. Klicke im Profil (ⓘ) auf „Jetzt bearbeiten“, dann versuche ich es neu.', { error: true }); rm(dir);
    } else {
      fs.mkdirSync(OUT(), { recursive: true });
      fs.writeFileSync(path.join(OUT(), runId + '.json'), JSON.stringify({ id: runId, ids, changed, created, dir, base: Object.fromEntries(changed.map(f => [f, base[f] || ''])), time: new Date().toISOString() }, null, 1));
      C.MS.kiPatch(ids, { status: 'zur Prüfung' });
      say(answer + `\n\nGeändert: ${changed.length} Datei${changed.length === 1 ? '' : 'en'}. Mit „Übernehmen“ baue ich es ein (mit Sicherung) und das Büro startet neu.`, { kiRun: runId, kiState: 'offen' });
    }
  } catch (e) {
    failed = true; C.MS.kiPatch(ids, { status: 'fehlgeschlagen' }); say('⚠ Fehler: ' + e.message, { error: true }); rm(dir);
  } finally {
    running = false; child = null; setProgress('');
    if (!failed && C.MS.kiList().some(e => e.status === 'offen')) schedule(3000);
  }
}

export function resolve(runId, action) {
  if (!/^w[a-z0-9]+$/.test(runId)) throw new Error('Ungültiger Lauf');
  const meta = JSON.parse(fs.readFileSync(path.join(OUT(), runId + '.json'), 'utf8'));
  const state = C.MS.listMessages().find(m => m.kiRun === runId);
  if (!state || state.kiState !== 'offen') throw new Error('Bereits entschieden');
  const wd = path.join(meta.dir, 'office');
  if (action === 'apply') {
    // Wurde das Büro seit dem Bau der Änderung anders geändert? Dann nicht überschreiben, sondern neu bauen.
    const stale = !meta.base || meta.changed.some(f => hash(path.join(C.OFFICE, f)) !== (meta.base[f] || ''));
    if (stale) {
      C.MS.kiPatch(meta.ids, { status: 'offen', antwort: '' });
      C.MS.patchMessages(m => m.kiRun === runId, { kiState: 'veraltet' });
      rm(meta.dir); rm(path.join(OUT(), runId + '.json'));
      say('Das Büro wurde inzwischen geändert, deshalb übernehme ich diese Fassung nicht. Ich baue deinen Wunsch jetzt neu auf dem aktuellen Stand.');
      schedule(3000);
      return { ok: true, restart: false, veraltet: true };
    }
    const bk = path.join(BACKUP(), runId);
    for (const f of meta.changed) {
      if (f.includes('..') || path.isAbsolute(f) || /^(data|inbox|_backup)(\/|$)/.test(f)) throw new Error('Unzulässiger Pfad: ' + f);
      const src = path.join(wd, f);
      if (!fs.existsSync(src)) throw new Error('Arbeitskopie fehlt. Bitte neu bearbeiten lassen.');
      if (f.endsWith('.mjs') && spawnSync(process.execPath, ['--check', src], { windowsHide: true }).status) throw new Error('Programmfehler in ' + f);
    }
    for (const f of meta.changed) { const dst = path.join(C.OFFICE, f); if (fs.existsSync(dst)) { fs.mkdirSync(path.dirname(path.join(bk, f)), { recursive: true }); fs.copyFileSync(dst, path.join(bk, f)); } }
    fs.mkdirSync(bk, { recursive: true }); fs.writeFileSync(path.join(bk, '_lauf.json'), JSON.stringify({ changed: meta.changed, created: meta.created || [], time: new Date().toISOString() }));
    for (const f of meta.changed) { const dst = path.join(C.OFFICE, f); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(path.join(wd, f), dst); }
    C.MS.kiPatch(meta.ids, { status: 'erledigt', antwort: 'Übernommen.' });
  } else C.MS.kiPatch(meta.ids, { status: 'verworfen', antwort: 'Verworfen.' });
  C.MS.patchMessages(m => m.kiRun === runId, { kiState: action === 'apply' ? 'übernommen' : 'verworfen' });
  rm(meta.dir); rm(path.join(OUT(), runId + '.json'));
  return { ok: true, restart: action === 'apply' };
}

function lastBackup() {
  try { const l = fs.readdirSync(BACKUP()).filter(d => /^w[a-z0-9]+$/.test(d) && fs.existsSync(path.join(BACKUP(), d, '_lauf.json'))).sort(); return l[l.length - 1] || null; } catch { return null; }
}
// Letzte übernommene Änderung zurücknehmen
export function undo() {
  const id = lastBackup(); if (!id) throw new Error('Es gibt keine Änderung zum Zurücknehmen.');
  const bk = path.join(BACKUP(), id), meta = JSON.parse(fs.readFileSync(path.join(bk, '_lauf.json'), 'utf8'));
  for (const f of meta.changed) {
    if (f.includes('..') || path.isAbsolute(f)) continue;
    const src = path.join(bk, f), dst = path.join(C.OFFICE, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, dst); else if ((meta.created || []).includes(f)) rm(dst);
  }
  fs.renameSync(bk, path.join(BACKUP(), 'zurueckgenommen-' + id));
  say('↩ Die letzte übernommene Änderung ist zurückgenommen. Das Büro startet neu.');
  return { ok: true, restart: true };
}
