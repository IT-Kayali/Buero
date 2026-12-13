#!/usr/bin/env node
// Personalverwaltung: Einstellungsanträge des Personalleiters prüfen und anwenden.
//   node office/personal.mjs list                       – Anträge anzeigen
//   node office/personal.mjs check <antrag.json>        – prüfen, nichts ändern
//   node office/personal.mjs apply <antrag.json>        – neue Abteilungen/Mitarbeiter anlegen, Skills erweitern
//   node office/personal.mjs skills <agent> <skill>...  – Skills eines Agenten erweitern
// Nur der Inhaber startet das (Rückfrage von Claude Code), Agenten ändern .claude nicht selbst.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, TEAM, team } from './lib.mjs';

const AG = path.join(ROOT, '.claude', 'agents'), SK = path.join(ROOT, '.claude', 'skills');
const DIR = path.join(ROOT, 'arbeit', '_intern', 'personal');
const TOOLS = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash', 'WebSearch', 'WebFetch'];
const SLUG = /^[a-z][a-z0-9-]{2,40}$/;
const PROTO = `
## Zusammenarbeit im Team (für alle Agenten gleich)
- Du bist Teil der Agentur in \`office/team.json\`. Der Chief of Staff (Hauptsitzung) gibt dir Aufträge, der Inhaber entscheidet.
- **Aufgabentafel** (live im Büro unter http://localhost:4317 sichtbar):
  - Eigene Aufgaben ansehen: \`node office/board.mjs list --owner {slug}\`
  - Status setzen: \`node office/board.mjs status <id> doing\` (später \`review\`, wenn der Inhaber freigeben soll)
  - Übergabe an Kollegen: \`node office/board.mjs handoff <id> --to <agent-slug> --what "Was du übergibst"\`
  - Neue Aufgabe für Kollegen: \`node office/board.mjs add --title "..." --owner <agent-slug> --project <projekt> --output "Ergebnis" --by {slug}\`
  - Kurze Notiz: \`node office/board.mjs note --agent {slug} --text "..."\`
- Lies vor dem Start die Ergebnisse deiner Vorgänger unter \`arbeit/<projekt>/\`. Schreibe deine Ergebnisse dorthin.
- Du veröffentlichst, versendest, deployst und kaufst nichts, und du änderst nichts außerhalb dieses Ordners. Das macht nur der Inhaber.
- Ende jeder Arbeit: Antworte dem Chief of Staff kurz mit (1) was erledigt ist und wo es liegt, (2) wer als Nächstes dran ist, (3) offene Fragen an den Inhaber.
`;
const [cmd, ...args] = process.argv.slice(2);
const fail = m => { console.error('Fehler: ' + m); process.exit(1); };
const one = s => String(s || '').replace(/\s+/g, ' ').trim();
const skillExists = n => /^[a-z0-9-]+$/.test(n) && fs.existsSync(path.join(SK, n, 'SKILL.md'));
const draftExists = n => fs.existsSync(path.join(DIR, 'skills', n, 'SKILL.md'));
const file = a => path.resolve(ROOT, a || fail('Antragsdatei angeben'));

function plan(spec) {
  const t = team(), errs = [], steps = [];
  const depts = new Set(t.departments.map(d => d.id)), slugs = new Set(t.agents.map(a => a.slug));
  const newSkills = new Set();
  for (const d of spec.abteilungen || []) {
    if (!/^[a-z][a-z0-9-]{1,30}$/.test(d.id || '') || !d.name || !/^#[0-9a-fA-F]{6}$/.test(d.color || '')) errs.push('Abteilung ungültig: ' + JSON.stringify(d));
    else if (depts.has(d.id)) errs.push('Abteilung existiert schon: ' + d.id);
    else { depts.add(d.id); steps.push(`Neue Abteilung: ${d.name} (${d.id})`); }
  }
  const need = n => { if (skillExists(n)) return true; if (draftExists(n)) { newSkills.add(n); return true; } errs.push(`Skill „${n}“ existiert nicht (weder in .claude/skills noch als Entwurf in arbeit/_intern/personal/skills)`); return false; };
  for (const a of spec.einstellen || []) {
    if (!SLUG.test(a.slug || '')) { errs.push('Ungültiger Slug: ' + a.slug); continue; }
    if (slugs.has(a.slug) || fs.existsSync(path.join(AG, a.slug + '.md'))) { errs.push('Mitarbeiter existiert schon: ' + a.slug); continue; }
    if (!a.name || !a.title || !a.description || !a.role) errs.push(a.slug + ': name, title, description und role sind Pflicht');
    if (!depts.has(a.dept)) errs.push(a.slug + ': Abteilung unbekannt: ' + a.dept);
    const tools = String(a.tools || 'Read, Glob, Grep, Write').split(',').map(x => x.trim());
    for (const x of tools) if (!TOOLS.includes(x)) errs.push(`${a.slug}: Werkzeug nicht erlaubt: ${x}`);
    if (!['inherit', 'sonnet', 'haiku', 'opus'].includes(a.model || 'inherit')) errs.push(a.slug + ': Modell ungültig');
    for (const s of a.skills || []) need(s);
    slugs.add(a.slug);
    steps.push(`Neuer Mitarbeiter: ${a.name} (${a.slug}) in ${a.dept}${a.lead ? ' als Leitung' : ''}, Werkzeuge: ${tools.join(', ')}, Skills: ${(a.skills || []).join(', ') || '–'}`);
  }
  for (const e of spec.skills_erweitern || []) {
    if (!slugs.has(e.agent) || !(fs.existsSync(path.join(AG, e.agent + '.md')) || (spec.einstellen || []).some(a => a.slug === e.agent))) { errs.push('Agent unbekannt: ' + e.agent); continue; }
    for (const s of e.skills || []) need(s);
    steps.push(`Skills erweitern: ${e.agent} + ${(e.skills || []).join(', ')}`);
  }
  for (const s of newSkills) steps.push(`Neuer Skill aus Entwurf: ${s}`);
  return { errs, steps, newSkills };
}

function addSkills(slug, list) {
  const p = path.join(AG, slug + '.md');
  let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const m = s.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) fail('Frontmatter fehlt in ' + slug);
  let fm = m[1];
  const have = new Set((fm.match(/^  - .+$/gm) || []).map(x => x.slice(4).trim()));
  const add = list.filter(x => !have.has(x));
  if (!add.length) return [];
  if (/^skills:\s*$/m.test(fm)) fm = fm.replace(/^(skills:\s*\n(?:  - .+\n?)*)/m, g => g.replace(/\n?$/, '\n') + add.map(x => '  - ' + x).join('\n') + '\n').replace(/\n\n/g, '\n');
  else fm += '\nskills:\n' + add.map(x => '  - ' + x).join('\n');
  fs.writeFileSync(p, `---\n${fm.replace(/\n+$/, '')}\n---\n` + s.slice(m[0].length));
  return add;
}

function apply(spec) {
  const { errs, steps, newSkills } = plan(spec);
  if (errs.length) { console.error('Antrag abgelehnt:\n- ' + errs.join('\n- ')); process.exit(1); }
  const t = team();
  for (const n of newSkills) fs.cpSync(path.join(DIR, 'skills', n), path.join(SK, n), { recursive: true });
  for (const d of spec.abteilungen || []) t.departments.push({ id: d.id, name: d.name, color: d.color, lead: '' });
  for (const a of spec.einstellen || []) {
    const dep = t.departments.find(d => d.id === a.dept);
    const skills = a.skills || [];
    const body = `---\nname: ${a.slug}\ndescription: ${one(a.description)}\ntools: ${String(a.tools || 'Read, Glob, Grep, Write').split(',').map(x => x.trim()).join(', ')}\nmodel: ${a.model || 'inherit'}\n${skills.length ? 'skills:\n' + skills.map(x => '  - ' + x).join('\n') + '\n' : ''}---\n\n# ${one(a.name)} – ${one(a.title)}\nAbteilung: ${dep.name}${a.lead ? ' (Abteilungsleitung)' : ''}\n\n${String(a.role).trim()}\n${PROTO.replaceAll('{slug}', a.slug)}`;
    fs.writeFileSync(path.join(AG, a.slug + '.md'), body);
    const lead = !!a.lead && (!dep.lead || !t.agents.some(x => x.slug === dep.lead));
    if (lead) dep.lead = a.slug;
    t.agents.push({ slug: a.slug, name: one(a.name), title: one(a.title), dept: a.dept, lead, description: one(a.description), skills });
  }
  for (const d of t.departments) if (!d.lead) { const f = t.agents.find(a => a.dept === d.id); if (f) { d.lead = f.slug; f.lead = true; } }
  for (const e of spec.skills_erweitern || []) {
    const added = addSkills(e.agent, e.skills || []);
    const ag = t.agents.find(a => a.slug === e.agent); if (ag) ag.skills = [...new Set([...(ag.skills || []), ...added])];
  }
  fs.writeFileSync(TEAM, JSON.stringify(t, null, 1));
  console.log('Umgesetzt:\n- ' + steps.join('\n- ') + '\nStarte `claude` neu, damit neue Mitarbeiter geladen werden, und lade das Büro neu (Server neu starten).');
}

const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { fail('Antrag nicht lesbar: ' + e.message); } };
switch (cmd) {
  case 'list': {
    const l = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(f => /^antrag-.*\.json$/.test(f)) : [];
    console.log(l.length ? l.map(f => 'arbeit/_intern/personal/' + f).join('\n') : 'Keine Anträge.');
    break;
  }
  case 'check': { const { errs, steps } = plan(read(file(args[0]))); console.log(steps.length ? 'Geplant:\n- ' + steps.join('\n- ') : 'Nichts geplant.'); if (errs.length) { console.error('Probleme:\n- ' + errs.join('\n- ')); process.exit(1); } break; }
  case 'apply': apply(read(file(args[0]))); break;
  case 'skills': { const [agent, ...sk] = args; if (!agent || !sk.length) fail('Aufruf: skills <agent> <skill>...'); apply({ skills_erweitern: [{ agent, skills: sk }] }); break; }
  default: console.log('Befehle: list, check <antrag>, apply <antrag>, skills <agent> <skill>...');
}
