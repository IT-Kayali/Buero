#!/usr/bin/env node
// Prüft einen Skill-Ordner mit NVIDIA SkillSpector (kostenlos, Apache-2.0), nur statische Analyse (--no-llm).
// Es werden keine Skill-Inhalte an einen KI-Anbieter gesendet. Aufruf: node office/skill-scan.mjs <ordner>
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CANDIDATES = [['skillspector', []], ['python', ['-m', 'skillspector']], ['py', ['-m', 'skillspector']], ['python3', ['-m', 'skillspector']]];
const strip = s => String(s || '').replace(/\x1b\[[0-9;]*m/g, '');

export function scanDir(dir) {
  for (const [cmd, pre] of CANDIDATES) {
    let out;
    try {
      out = execFileSync(cmd, [...pre, 'scan', dir, '--no-llm'], { encoding: 'utf8', timeout: 180000, maxBuffer: 20e6, env: { ...process.env, NO_COLOR: '1', PYTHONIOENCODING: 'utf-8' }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    } catch (e) {
      if (e.code === 'ENOENT') continue;
      out = e.stdout || ''; // SkillSpector kann bei hohem Risiko mit Exitcode ≠ 0 enden
      if (!/Score\s+\d+\s*\/\s*100/.test(strip(out))) { if (/No module named/i.test(String(e.stderr))) continue; return { available: true, error: String(e.stderr || e.message).slice(0, 300) }; }
    }
    const t = strip(out), m = t.match(/Score\s+(\d+)\s*\/\s*100/), sev = (t.match(/Severity\s+(\w+)/) || [])[1] || '';
    if (!m) { continue; }
    const findings = [...t.matchAll(/^\s+(CRITICAL|HIGH|MEDIUM|LOW):\s*(.+?)\.{0,3}\s*\n\s*Location:\s*(.+)$/gm)].map(x => ({ severity: x[1], title: x[2].trim(), where: x[3].trim() }));
    return { available: true, score: +m[1], severity: sev, findings };
  }
  return { available: false };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2]; if (!dir) { console.log('Aufruf: node office/skill-scan.mjs <skill-ordner>'); process.exit(1); }
  const r = scanDir(dir);
  if (!r.available) { console.log('SkillSpector ist nicht installiert (pip install skillspector, Python 3.12/3.13).'); process.exit(2); }
  if (r.error) { console.log('Prüfung fehlgeschlagen: ' + r.error); process.exit(3); }
  console.log(`Risiko-Wert: ${r.score}/100 (${r.severity})`);
  for (const f of r.findings.slice(0, 12)) console.log(`- ${f.severity}: ${f.title} (${f.where})`);
}
