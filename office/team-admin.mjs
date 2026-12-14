// Team-Verwaltung (Abteilungen, Mitarbeiter, Skills). Wird vom Live-Büro benutzt, wenn der Inhaber dort klickt,
// und vom Einrichtungs-Assistenten (nach Bestätigung durch den Inhaber). Agenten selbst rufen das nie auf.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, TEAM, team, load } from './lib.mjs';

const AG = path.join(ROOT, '.claude', 'agents'), SK = path.join(ROOT, '.claude', 'skills');
export const TOOLS = ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash', 'WebSearch', 'WebFetch'];
export const MODELS = ['inherit', 'sonnet', 'opus', 'haiku'];
const SLUG = /^[a-z][a-z0-9-]{2,40}$/, DID = /^[a-z][a-z0-9-]{1,30}$/, COLOR = /^#[0-9a-fA-F]{6}$/, SKN = /^[a-z0-9][a-z0-9-]{1,60}$/;
const PROTECTED = new Set(['chief-of-staff', 'inhaber']);
const one = s => String(s ?? '').replace(/\s+/g, ' ').trim();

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
const MARK = '\n## Zusammenarbeit im Team';

/* ---------- Lesen ---------- */
export function listSkills() {
  let dirs = []; try { dirs = fs.readdirSync(SK, { withFileTypes: true }).filter(d => d.isDirectory()); } catch { return []; }
  const used = {};
  for (const a of team().agents) for (const s of a.skills || []) (used[s] ||= []).push(a.slug);
  return dirs.map(d => {
    let desc = ''; try { const m = fs.readFileSync(path.join(SK, d.name, 'SKILL.md'), 'utf8').replace(/\r/g, '').match(/^description:\s*(.+)$/m); desc = m ? m[1].trim() : ''; } catch { return null; }
    return { name: d.name, description: desc.slice(0, 300), usedBy: used[d.name] || [] };
  }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
}
export function readAgent(slug) {
  const p = path.join(AG, slug + '.md');
  const raw = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!m) throw new Error('Datei von ' + slug + ' ist kaputt');
  const fm = {}, skills = []; let inSk = false;
  for (const l of m[1].split('\n')) { if (/^skills:\s*$/.test(l)) { inSk = true; continue; } if (inSk && /^  - /.test(l)) { skills.push(l.slice(4).trim()); continue; } inSk = false; const k = l.match(/^(\w+):\s*(.*)$/); if (k) fm[k[1]] = k[2]; }
  let body = m[2]; const i = body.indexOf(MARK); if (i >= 0) body = body.slice(0, i);
  body = body.replace(/^\s*# .*\n/, '').replace(/^Abteilung:.*\n/, '').trim();
  return { slug, description: fm.description || '', tools: fm.tools || 'Read, Glob, Grep, Write', model: fm.model || 'inherit', skills, role: body };
}
function writeAgentFile(a, deptName) {
  const skills = a.skills || [];
  const body = `---\nname: ${a.slug}\ndescription: ${one(a.description)}\ntools: ${a.tools}\nmodel: ${a.model || 'inherit'}\n${skills.length ? 'skills:\n' + skills.map(x => '  - ' + x).join('\n') + '\n' : ''}---\n\n# ${one(a.name)} – ${one(a.title)}\nAbteilung: ${deptName}${a.lead ? ' (Abteilungsleitung)' : ''}\n\n${String(a.role || '').trim()}\n${PROTO.replaceAll('{slug}', a.slug)}`;
  fs.mkdirSync(AG, { recursive: true });
  fs.writeFileSync(path.join(AG, a.slug + '.md'), body);
}

/* ---------- Änderungen (erst prüfen, dann schreiben) ---------- */
export function fullTeam() {
  const t = team();
  return { chief: t.chief, firma: t.firma, departments: t.departments.map(d => ({ ...d })), agents: t.agents.map(a => { let x = {}; try { x = readAgent(a.slug); } catch {} return { slug: a.slug, name: a.name, title: a.title, dept: a.dept, lead: !!a.lead, description: x.description ?? a.description, tools: x.tools || 'Read, Glob, Grep, Write', model: x.model || 'inherit', skills: x.skills || a.skills || [], role: x.role || '', person: a.person, stelle: a.stelle, fach: a.fach }; }) };
}

export function planOps(ops) {
  const errs = [], steps = [];
  const st = fullTeam(); st.skillSet = new Set(listSkills().map(s => s.name)); st.newSkills = {}; st.removeSkills = new Set(); st.removed = new Set();
  const dept = id => st.departments.find(d => d.id === id), ag = s => st.agents.find(a => a.slug === s);
  const chkTools = (s, t) => { const l = String(t).split(',').map(x => x.trim()).filter(Boolean); if (!l.length) errs.push(s + ': mindestens ein Werkzeug'); for (const x of l) if (!TOOLS.includes(x)) errs.push(`${s}: Werkzeug nicht erlaubt: ${x}`); return l.join(', '); };
  const chkSk = (s, l) => { for (const k of l || []) if (!st.skillSet.has(k)) errs.push(`${s}: Skill „${k}“ gibt es nicht`); };
  const fixLeads = () => { for (const d of st.departments) { const m = st.agents.filter(a => a.dept === d.id); if (!m.length) { d.lead = ''; continue; } if (!m.some(a => a.slug === d.lead)) d.lead = m[0].slug; for (const a of m) a.lead = a.slug === d.lead; } };
  if (!Array.isArray(ops) || !ops.length) return { errs: ['Keine Änderungen angegeben'], steps, st };
  for (const o of ops) {
    switch (o.op) {
      case 'add_dept':
        if (!DID.test(o.id || '') || !one(o.name) || !COLOR.test(o.color || '')) { errs.push('Abteilung ungültig (id, name, color #rrggbb)'); break; }
        if (dept(o.id)) { errs.push('Abteilung existiert schon: ' + o.id); break; }
        st.departments.push({ id: o.id, name: one(o.name), color: o.color, lead: '' }); steps.push(`Neue Abteilung: ${one(o.name)}`); break;
      case 'update_dept': {
        const d = dept(o.id); if (!d) { errs.push('Abteilung unbekannt: ' + o.id); break; }
        if (o.name !== undefined) { if (!one(o.name)) { errs.push('Abteilungsname leer'); break; } d.name = one(o.name); }
        if (o.color !== undefined) { if (!COLOR.test(o.color)) { errs.push('Farbe ungültig'); break; } d.color = o.color; }
        if (o.lead !== undefined) { const a = ag(o.lead); if (!a || a.dept !== d.id) { errs.push('Leitung muss Mitarbeiter der Abteilung sein'); break; } d.lead = o.lead; for (const x of st.agents.filter(x => x.dept === d.id)) x.lead = x.slug === o.lead; }
        steps.push(`Abteilung ändern: ${d.name}`); break;
      }
      case 'remove_dept': {
        const d = dept(o.id); if (!d) { errs.push('Abteilung unbekannt: ' + o.id); break; }
        if (st.agents.some(a => a.dept === o.id)) { errs.push(`Abteilung „${d.name}“ hat noch Mitarbeiter. Verschiebe oder entlasse sie zuerst.`); break; }
        st.departments = st.departments.filter(x => x.id !== o.id); steps.push(`Abteilung entfernen: ${d.name}`); break;
      }
      case 'add_agent': {
        if (!SLUG.test(o.slug || '')) { errs.push('Ungültiger Kürzel-Name: ' + o.slug + ' (klein, Bindestriche, 3–40 Zeichen)'); break; }
        if (ag(o.slug) || PROTECTED.has(o.slug) || fs.existsSync(path.join(AG, o.slug + '.md'))) { errs.push('Mitarbeiter existiert schon: ' + o.slug); break; }
        if (!one(o.name) || !one(o.title) || !one(o.description) || !one(o.role)) { errs.push(o.slug + ': Name, Titel, Beschreibung und Aufgabe sind Pflicht'); break; }
        if (!dept(o.dept)) { errs.push(o.slug + ': Abteilung unbekannt: ' + o.dept); break; }
        if (!MODELS.includes(o.model || 'inherit')) { errs.push(o.slug + ': Modell ungültig'); break; }
        const tools = chkTools(o.slug, o.tools || 'Read, Glob, Grep, Write'); chkSk(o.slug, o.skills);
        st.agents.push({ slug: o.slug, name: one(o.name), title: one(o.title), dept: o.dept, lead: !!o.lead, description: one(o.description), tools, model: o.model || 'inherit', skills: [...new Set(o.skills || [])], role: String(o.role).trim() });
        if (o.lead) { const d = dept(o.dept); d.lead = o.slug; for (const x of st.agents.filter(x => x.dept === o.dept)) x.lead = x.slug === o.slug; }
        steps.push(`Neuer Mitarbeiter: ${one(o.name)} (${dept(o.dept).name})`); break;
      }
      case 'update_agent': {
        const a = ag(o.slug); if (!a) { errs.push('Mitarbeiter unbekannt: ' + o.slug); break; }
        for (const k of ['name', 'title', 'description']) if (o[k] !== undefined) { if (!one(o[k])) { errs.push(`${o.slug}: ${k} leer`); } else a[k] = one(o[k]); }
        if (a.person && o.name !== undefined && one(o.name)) { const p = one(o.name).split(' '); a.person.vorname = p[0]; a.person.nachname = p.slice(1).join(' '); }
        if (a.person && (o.geschlecht === 'w' || o.geschlecht === 'm') && o.geschlecht !== a.person.geschlecht) { a.person.geschlecht = o.geschlecht; a.person.pronomen = o.geschlecht === 'w' ? 'sie/ihr' : 'er/ihm'; if (a.stelle && (o.title === undefined || o.title === a.title)) a.title = globalThis.KIP ? globalThis.KIP.gendern(a.stelle, o.geschlecht) : a.title; }
        if (o.role !== undefined) { if (!one(o.role)) errs.push(o.slug + ': Aufgabe leer'); else a.role = String(o.role).trim(); }
        if (o.tools !== undefined) a.tools = chkTools(o.slug, o.tools);
        if (o.model !== undefined) { if (!MODELS.includes(o.model)) errs.push(o.slug + ': Modell ungültig'); else a.model = o.model; }
        if (o.skills !== undefined) { chkSk(o.slug, o.skills); a.skills = [...new Set(o.skills)]; }
        if (o.add_skills) { chkSk(o.slug, o.add_skills); a.skills = [...new Set([...a.skills, ...o.add_skills])]; }
        if (o.dept !== undefined && o.dept !== a.dept) { if (!dept(o.dept)) errs.push(o.slug + ': Abteilung unbekannt: ' + o.dept); else { const od = dept(a.dept); a.dept = o.dept; a.lead = false; if (od && od.lead === a.slug) od.lead = ''; } }
        if (o.lead === true) { const d = dept(a.dept); d.lead = a.slug; for (const x of st.agents.filter(x => x.dept === a.dept)) x.lead = x.slug === a.slug; }
        steps.push(`Mitarbeiter ändern: ${a.name}`); break;
      }
      case 'remove_agent': {
        const a = ag(o.slug); if (!a) { errs.push('Mitarbeiter unbekannt: ' + o.slug); break; }
        if (PROTECTED.has(o.slug)) { errs.push('Der Chief of Staff kann nicht entfernt werden'); break; }
        const open = load().tasks.filter(t => t.owner === o.slug && t.status !== 'done');
        if (open.length) { errs.push(`${a.name} hat noch offene Aufgaben (${open.map(t => t.id).join(', ')}). Gib sie zuerst frei oder übergib sie.`); break; }
        st.agents = st.agents.filter(x => x.slug !== o.slug); st.removed.add(o.slug); steps.push(`Mitarbeiter entlassen: ${a.name}`); break;
      }
      case 'add_skill': {
        if (!SKN.test(o.name || '')) { errs.push('Skill-Name ungültig (klein, Bindestriche)'); break; }
        if (st.skillSet.has(o.name)) { errs.push('Skill existiert schon: ' + o.name); break; }
        const c = String(o.content || '');
        if (!/^---\nname: ?[\w-]+\ndescription: ?.+/m.test(c.replace(/\r/g, '')) || c.length > 40000) { errs.push(`Skill „${o.name}“: SKILL.md braucht Kopfzeilen name und description`); break; }
        st.skillSet.add(o.name); st.newSkills[o.name] = c; steps.push('Neuer Skill: ' + o.name); break;
      }
      case 'remove_skill': {
        if (!st.skillSet.has(o.name)) { errs.push('Skill unbekannt: ' + o.name); break; }
        st.removeSkills.add(o.name); st.skillSet.delete(o.name); for (const a of st.agents) a.skills = a.skills.filter(s => s !== o.name); steps.push('Skill entfernen: ' + o.name); break;
      }
      default: errs.push('Unbekannte Änderung: ' + o.op);
    }
  }
  fixLeads();
  for (const a of st.agents) for (const s of a.skills) if (!st.skillSet.has(s)) errs.push(`${a.slug}: Skill „${s}“ gibt es nicht mehr`);
  return { errs: [...new Set(errs)], steps, st };
}

export function applyOps(ops) {
  const { errs, steps, st } = planOps(ops);
  if (errs.length) return { ok: false, errs, steps };
  for (const [n, c] of Object.entries(st.newSkills)) { const d = path.join(SK, n); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'SKILL.md'), c); }
  for (const n of st.removeSkills) fs.rmSync(path.join(SK, n), { recursive: true, force: true });
  const dn = id => (st.departments.find(d => d.id === id) || {}).name || id;
  const before = fullTeam(), bdn = id => (before.departments.find(d => d.id === id) || {}).name || id, bag = Object.fromEntries(before.agents.map(a => [a.slug, a]));
  for (const a of st.agents) { const o = bag[a.slug]; if (!o || JSON.stringify(o) !== JSON.stringify(a) || bdn(o.dept) !== dn(a.dept)) writeAgentFile(a, dn(a.dept)); }
  for (const s of st.removed) fs.rmSync(path.join(AG, s + '.md'), { force: true });
  const t = team();
  t.departments = st.departments.map(d => ({ id: d.id, name: d.name, color: d.color, lead: d.lead }));
  t.agents = st.agents.map(a => { const o = { slug: a.slug, name: a.name, title: a.title, dept: a.dept, lead: !!a.lead, description: a.description, skills: a.skills }; if (a.person) { o.person = a.person; o.stelle = a.stelle; o.fach = a.fach; } return o; });
  fs.writeFileSync(TEAM, JSON.stringify(t, null, 1));
  return { ok: true, steps };
}
