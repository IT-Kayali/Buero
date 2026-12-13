#!/usr/bin/env node
// Installiert einen Skill aus einem öffentlichen GitHub-Ordner nach .claude/skills/<name>.
// Nur vom Inhaber im Terminal ausführen, nachdem er den Vorschlag des Skill-Scouts gelesen hat.
//   node office/skill-install.mjs anthropics/skills/skills/pdf
//   node office/skill-install.mjs owner/repo/pfad/zum/skill [--ref main] [--force]
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib.mjs';
import { scanDir } from './skill-scan.mjs';

const args = process.argv.slice(2);
const spec = args.find(a => !a.startsWith('--'));
const flag = n => { const i = args.indexOf('--' + n); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : false; };
if (!spec || spec.split('/').length < 3) { console.log('Aufruf: node office/skill-install.mjs <owner>/<repo>/<pfad-zum-skill-ordner> [--ref main] [--force] [--trotzdem]'); process.exit(1); }
const [owner, repo, ...rest] = spec.split('/');
const sub = rest.join('/'), name = rest[rest.length - 1];
if (!/^[a-z0-9][a-z0-9._-]*$/i.test(name)) { console.error('Ungültiger Skill-Name: ' + name); process.exit(1); }
const dest = path.join(ROOT, '.claude', 'skills', name);
if (fs.existsSync(dest) && !flag('force')) { console.error('Existiert schon: ' + dest + ' (mit --force überschreiben)'); process.exit(1); }
const ref = flag('ref') || '';
const hdr = { 'User-Agent': 'ki-buero-skill-install', Accept: 'application/vnd.github+json' };
let files = 0, bytes = 0;

async function walk(p, to) {
  const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${p}${ref ? '?ref=' + ref : ''}`, { headers: hdr });
  if (!r.ok) throw new Error(`GitHub ${r.status} für ${p}`);
  const list = await r.json();
  if (!Array.isArray(list)) throw new Error('Das ist kein Ordner: ' + p);
  fs.mkdirSync(to, { recursive: true });
  for (const e of list) {
    const target = path.join(to, path.basename(e.name));
    if (e.type === 'dir') await walk(e.path, target);
    else if (e.type === 'file' && e.download_url) {
      const f = await fetch(e.download_url, { headers: { 'User-Agent': hdr['User-Agent'] } });
      if (!f.ok) throw new Error('Download fehlgeschlagen: ' + e.path);
      const buf = Buffer.from(await f.arrayBuffer());
      if (buf.length > 20 * 1024 * 1024) throw new Error('Datei zu groß: ' + e.path);
      fs.writeFileSync(target, buf); files++; bytes += buf.length;
    }
  }
}
try {
  if (flag('force')) fs.rmSync(dest, { recursive: true, force: true });
  await walk(sub, dest);
  if (!fs.existsSync(path.join(dest, 'SKILL.md'))) { fs.rmSync(dest, { recursive: true, force: true }); throw new Error('Kein SKILL.md gefunden – abgebrochen und entfernt.'); }
  // Sicherheitsprüfung mit SkillSpector (statisch, ohne KI-Anbieter). Ab 40 Punkten nur mit --trotzdem.
  const sc = scanDir(dest);
  if (!sc.available) console.log('Hinweis: Nicht auf Risiken geprüft, weil SkillSpector fehlt (pip install skillspector).');
  else if (sc.error) console.log('Hinweis: Sicherheitsprüfung fehlgeschlagen: ' + sc.error);
  else {
    console.log(`Sicherheitsprüfung (SkillSpector): Risiko-Wert ${sc.score}/100 (${sc.severity}).`);
    for (const f of sc.findings.slice(0, 8)) console.log(`  - ${f.severity}: ${f.title} (${f.where})`);
    if (sc.score >= 40 && !flag('trotzdem')) {
      fs.rmSync(dest, { recursive: true, force: true });
      console.error(`Risiko-Wert ${sc.score}/100: nicht installiert. Lies die Fundstellen oben. Viele Treffer sind Muster (z. B. Programmaufrufe) und kein Schadcode, auch bei offiziellen Skills. Wenn du dem Skill vertraust, wiederhole mit --trotzdem.`);
      process.exit(4);
    }
  }
  console.log(`Installiert: .claude/skills/${name} (${files} Dateien, ${Math.round(bytes / 1024)} KB)`);
  console.log('Wichtig: Lies SKILL.md und die Lizenz (LICENSE) und alle Skripte, bevor du einem Agenten den Skill zuweist.');
  console.log(`Zuweisen: in .claude/agents/<agent>.md unter "skills:" den Eintrag "  - ${name}" ergänzen.`);
} catch (e) { console.error('Fehler: ' + e.message); process.exit(1); }
