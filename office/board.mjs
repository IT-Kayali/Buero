#!/usr/bin/env node
// Aufgabentafel der Agentur. Beispiele:
//   node office/board.mjs add --title "Startseite gestalten" --owner ui-designer --project kunde-x --output "Prototyp" --due 2026-12-20 --by projektmanager
//   node office/board.mjs status A-3 doing
//   node office/board.mjs handoff A-3 --to frontend-entwickler --what "Prototyp in arbeit/kunde-x/ui/" [--status doing]
//   node office/board.mjs note --agent seo-spezialist --text "Keywords fertig"
//   node office/board.mjs list [--open] [--owner slug] [--project name]
//   node office/board.mjs show A-3
//   node office/board.mjs audit [--min 20]   (Fakten für den Arbeitsprüfer: Stillstand, fehlende Ergebnisse)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, update, load, log, now, today, STATUS, STATUS_DE, knownSlug } from './lib.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const pos = [], opt = {};
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) { const k = rest[i].slice(2); const v = rest[i + 1] && !rest[i + 1].startsWith('--') ? rest[++i] : true; opt[k] = v; }
  else pos.push(rest[i]);
}
const fail = m => { console.error('Fehler: ' + m); process.exit(1); };
const find = (b, id) => b.tasks.find(t => t.id.toLowerCase() === String(id || '').toLowerCase()) || fail('Aufgabe ' + id + ' nicht gefunden');
const line = t => `${t.id} [${STATUS_DE[t.status]}] ${t.title} – ${t.owner}${t.project ? ' · ' + t.project : ''}${t.due ? ' · bis ' + t.due : ''}${t.output ? '\n     Ergebnis: ' + t.output : ''}`;

switch (cmd) {
  case 'add': {
    if (!opt.title || !opt.owner) fail('--title und --owner sind Pflicht');
    if (!knownSlug(opt.owner)) fail('Unbekannter Verantwortlicher: ' + opt.owner + ' (siehe office/team.json)');
    const t = update(b => {
      const t = { id: 'A-' + (++b.seq), title: opt.title, owner: opt.owner, project: opt.project || '', output: opt.output || '', due: opt.due || '', status: 'new', created: now(), updated: now(), by: opt.by || 'chief-of-staff', log: [] };
      b.tasks.push(t); log(b, t.by, `neue Aufgabe ${t.id} für ${t.owner}: ${t.title}`, { task: t.id });
      return t;
    });
    console.log('Angelegt: ' + line(t));
    break;
  }
  case 'status': {
    const [id, st] = pos;
    if (!STATUS.includes(st)) fail('Status muss einer davon sein: ' + STATUS.join(', '));
    const t = update(b => {
      const t = find(b, id); const by = opt.by || t.owner;
      t.status = st; t.updated = now(); if (st === 'done') t.doneAt = today();
      t.log.push({ at: now(), from: by, to: t.owner, what: 'Status: ' + STATUS_DE[st], status: st });
      log(b, by, `${t.id} → ${STATUS_DE[st]}: ${t.title}`, { task: t.id });
      return t;
    });
    console.log('Aktualisiert: ' + line(t));
    break;
  }
  case 'handoff': {
    const [id] = pos;
    if (!opt.to || !opt.what) fail('--to und --what sind Pflicht');
    if (!knownSlug(opt.to)) fail('Unbekannter Empfänger: ' + opt.to);
    const t = update(b => {
      const t = find(b, id); const from = opt.by || t.owner;
      const st = STATUS.includes(opt.status) ? opt.status : (opt.to === 'inhaber' ? 'review' : 'new');
      t.log.push({ at: now(), from, to: opt.to, what: opt.what, status: st });
      t.owner = opt.to; t.status = st; t.updated = now();
      log(b, from, `übergibt ${t.id} an ${opt.to}: ${opt.what}`, { task: t.id, to: opt.to });
      return t;
    });
    console.log('Übergeben: ' + line(t));
    break;
  }
  case 'note': {
    if (!opt.agent || !opt.text) fail('--agent und --text sind Pflicht');
    update(b => log(b, opt.agent, opt.text));
    console.log('Notiz gespeichert.');
    break;
  }
  case 'list': {
    const b = load();
    let ts = b.tasks;
    if (opt.open) ts = ts.filter(t => t.status !== 'done');
    if (opt.owner) ts = ts.filter(t => t.owner === opt.owner);
    if (opt.project) ts = ts.filter(t => t.project === opt.project);
    console.log(ts.length ? ts.map(line).join('\n') : 'Keine passenden Aufgaben.');
    break;
  }
  case 'show': {
    const t = find(load(), pos[0]);
    console.log(line(t) + '\n' + t.log.map(l => `  ${l.at.slice(0, 16)} ${l.from} → ${l.to}: ${l.what}`).join('\n'));
    break;
  }
  case 'audit': {
    const b = load(), min = Number(opt.min) || 20, nowMs = Date.now();
    const age = iso => (nowMs - Date.parse(iso || 0)) / 60000;
    const out = [];
    for (const t of b.tasks) {
      if (t.status === 'done') continue;
      const a = Math.round(age(t.updated));
      const st = (b.agents[t.owner] || {}).state;
      if (t.status === 'new' && a > min) out.push(`NICHT BEGONNEN  ${t.id} ${t.owner}: seit ${a} Min. unverändert – ${t.title}`);
      if (t.status === 'doing' && a > min * 3 && st !== 'working') out.push(`STILLSTAND      ${t.id} ${t.owner}: „in Arbeit“, aber seit ${a} Min. ohne Änderung und Mitarbeiter ist ${st || 'unbekannt'} – ${t.title}`);
      if (t.status === 'review') out.push(`ZUR PRÜFUNG     ${t.id} wartet seit ${a} Min. auf den Inhaber – ${t.title}`);
    }
    for (const t of b.tasks.filter(t => t.status === 'review' || t.status === 'done')) {
      for (const m of String(t.output || '').match(/(?:arbeit|projekte)\/[^\s,;"'()]+/g) || []) {
        if (!fs.existsSync(path.join(ROOT, m.replace(/[.:]+$/, '')))) out.push(`ERGEBNIS FEHLT  ${t.id} ${t.owner}: ${m} existiert nicht`);
      }
    }
    for (const [slug, a] of Object.entries(b.agents)) {
      if (a.state === 'working') {
        const since = Math.round(age(a.since)), tool = a.tool ? Math.round(age(a.tool.at)) : null;
        if (since > 30) out.push(`LANGE AKTIV     ${slug}: arbeitet seit ${since} Min. an „${a.task || ''}“`);
        if (tool !== null && tool > 10) out.push(`KEINE AKTIVITÄT ${slug}: letzte Aktion vor ${tool} Min. („${a.tool.text}“)`);
      }
    }
    console.log(`Prüfung ${now().slice(0, 16)} · ${b.tasks.filter(t => t.status !== 'done').length} offene Aufgaben · Schwelle ${min} Min.\n` + (out.length ? out.join('\n') : 'Keine Auffälligkeiten in den Tafeldaten. Ergebnisse trotzdem inhaltlich prüfen.'));
    break;
  }
  default:
    console.log('Befehle: add, status, handoff, note, list, show, audit  (Details oben in office/board.mjs)');
}
