// Gemeinsame Funktionen für Aufgabentafel, Hooks und Server (ohne Abhängigkeiten)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const OFFICE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.dirname(OFFICE);
export const BOARD = path.join(OFFICE, 'board.json');
export const TEAM = path.join(OFFICE, 'team.json');

export const STATUS = ['new', 'doing', 'review', 'done'];
export const STATUS_DE = { new: 'neu', doing: 'in Arbeit', review: 'wartet auf Freigabe', done: 'erledigt' };

export const now = () => new Date().toISOString();
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function team() {
  try { return JSON.parse(fs.readFileSync(TEAM, 'utf8')); } catch { return { departments: [], agents: [] }; }
}
export function knownSlug(s) {
  return s === 'inhaber' || s === 'chief-of-staff' || team().agents.some(a => a.slug === s);
}

const empty = () => ({ rev: 0, seq: 0, tasks: [], activity: [], agents: {} });
export function load() {
  for (let i = 0; i < 5; i++) {
    try { return { ...empty(), ...JSON.parse(fs.readFileSync(BOARD, 'utf8')) }; }
    catch (e) { if (e.code === 'ENOENT') return empty(); sleep(30); }
  }
  return empty();
}
function sleep(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }

// Liest, ändert und schreibt die Tafel. Einfache Sperrdatei gegen gleichzeitige Schreiber (parallele Agenten).
export function update(fn) {
  const lock = BOARD + '.lock';
  let fd = null;
  for (let i = 0; i < 100 && fd === null; i++) {
    try { fd = fs.openSync(lock, 'wx'); }
    catch {
      try { if (Date.now() - fs.statSync(lock).mtimeMs > 5000) fs.rmSync(lock, { force: true }); } catch {}
      sleep(25);
    }
  }
  try {
    const b = load();
    const out = fn(b);
    b.rev++;
    b.activity = b.activity.slice(-300);
    const tmp = BOARD + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(b, null, 1));
    for (let i = 0; i < 10; i++) {
      try { fs.renameSync(tmp, BOARD); break; }
      catch (e) { if (i === 9) { fs.writeFileSync(BOARD, JSON.stringify(b, null, 1)); fs.rmSync(tmp, { force: true }); } else sleep(30); }
    }
    return out;
  } finally {
    if (fd !== null) { try { fs.closeSync(fd); } catch {} try { fs.rmSync(lock, { force: true }); } catch {} }
  }
}

export function log(b, agent, text, extra = {}) {
  b.activity.push({ at: now(), agent, text, ...extra });
}
