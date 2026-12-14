#!/usr/bin/env node
// Claude-Code-Hook für das Live-Büro. Gibt nichts aus und blockiert nie.
//   pre   – bei JEDEM Werkzeugaufruf: Agent-/Task-Aufruf = Subagent startet, sonst Sprechblase ("liest plan.md")
//   stop  – nach einem Agent-/Task-Aufruf: Subagent ist fertig
//   start – (alt, weiter unterstützt) wie pre für Agent-/Task-Aufrufe
import { update, log, now } from './lib.mjs';

const mode = process.argv[2];
const base = p => String(p || '').split(/[\\/]/).pop();
function summary(name, i = {}) {
  const f = base(i.file_path || i.notebook_path || i.path);
  switch (name) {
    case 'Read': return 'liest ' + f;
    case 'Write': return 'schreibt ' + f;
    case 'Edit': case 'MultiEdit': return 'bearbeitet ' + f;
    case 'Bash': return '$ ' + String(i.command || '').replace(/\s+/g, ' ').slice(0, 70);
    case 'Grep': return 'sucht „' + String(i.pattern || '').slice(0, 30) + '“';
    case 'Glob': return 'sucht Dateien ' + String(i.pattern || '').slice(0, 30);
    case 'WebSearch': return 'recherchiert „' + String(i.query || '').slice(0, 40) + '“';
    case 'WebFetch': return 'liest eine Webseite';
    case 'TodoWrite': return 'plant Schritte';
    default: return String(name || 'arbeitet').replace(/^mcp__/, '').slice(0, 40);
  }
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', c => (raw += c));
process.stdin.on('end', () => {
  try {
    const ev = JSON.parse(raw || '{}');
    const tool = ev.tool_name || '';
    const inp = ev.tool_input || {};
    const isAgent = tool === 'Task' || tool === 'Agent' || mode === 'start';
    update(b => {
      if (isAgent && mode !== 'stop') {
        const slug = inp.subagent_type || 'general-purpose';
        const desc = String(inp.description || '').slice(0, 140);
        const a = (b.agents[slug] ||= {});
        a.state = 'working'; a.task = desc; a.since = now(); a.runs = (a.runs || 0) + 1;
        log(b, 'chief-of-staff', `startet ${slug}: ${desc}`, { kind: 'start', agent2: slug });
      } else if (mode === 'stop') {
        const slug = inp.subagent_type || 'general-purpose';
        const desc = String(inp.description || '').slice(0, 140);
        const a = (b.agents[slug] ||= {});
        a.runs = Math.max(0, (a.runs || 1) - 1);
        if (!a.runs) { a.state = 'idle'; a.lastTask = desc; a.lastDone = now(); a.task = ''; }
        log(b, slug, `fertig: ${desc}`, { kind: 'stop' });
      } else {
        // Wer ruft das Werkzeug auf? Neuere Claude-Code-Versionen liefern agent_type.
        // Sonst: Während ein Subagent läuft, wartet die Hauptsitzung – also war es dieser Subagent.
        let slug = ev.agent_type || process.env.KI_BUERO_AGENT; // Direktgespräch: Hauptsitzung ist dieser Mitarbeiter
        if (!slug) {
          const busy = Object.entries(b.agents).filter(([k, v]) => v.state === 'working' && k !== 'chief-of-staff').map(([k]) => k);
          slug = busy.length === 0 ? 'chief-of-staff' : busy.length === 1 ? busy[0] : null;
        }
        if (slug) { const a = (b.agents[slug] ||= {}); a.tool = { text: summary(tool, inp), at: now() }; }
      }
    });
  } catch { /* Live-Anzeige darf Claude Code nie stören */ }
  process.exit(0);
});
