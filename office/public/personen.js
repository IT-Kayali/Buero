/* KI-Büro: Personen der Firma (Namen, Geschlecht, Aussehen, Porträts).
   Läuft im Browser (window.KIP) und im Server (globalThis.KIP, per import). Keine Abhängigkeiten. */
(function () {
  const VORNAMEN = {
    w: ['Lena', 'Anna', 'Sophie', 'Leonie', 'Marie', 'Hannah', 'Julia', 'Laura', 'Aylin', 'Fatima', 'Sara', 'Elif', 'Nina', 'Mia', 'Clara', 'Emily', 'Katharina', 'Jana', 'Lea', 'Nora', 'Amira', 'Zeynep', 'Olivia', 'Paula', 'Johanna', 'Svenja', 'Natalia', 'Yasmin', 'Miriam', 'Charlotte'],
    m: ['Jonas', 'Lukas', 'Felix', 'Tim', 'David', 'Elias', 'Mehmet', 'Ahmad', 'Leon', 'Paul', 'Noah', 'Ben', 'Daniel', 'Tobias', 'Jan', 'Can', 'Omar', 'Simon', 'Moritz', 'Niklas', 'Kerem', 'Marco', 'Florian', 'Sebastian', 'Yusuf', 'Philipp', 'Jakob', 'Erik', 'Samuel', 'Adrian']
  };
  const NACHNAMEN = ['Hoffmann', 'Schulz', 'Becker', 'Wagner', 'Fischer', 'Klein', 'Schröder', 'Braun', 'Wolf', 'Neumann', 'Lange', 'Krüger', 'Hartmann', 'Werner', 'Richter', 'Yılmaz', 'Demir', 'Kaya', 'Nowak', 'Kowalski', 'Haddad', 'Karimi', 'Rossi', 'Ivanova', 'Weber', 'Meyer', 'Schmitz', 'Koch', 'Bauer', 'Vogel', 'Peters', 'Jansen', 'Hermes', 'Brinkmann', 'Albers', 'Lammers', 'Öztürk', 'Popović', 'Nguyen', 'Santos'];
  const ZUEGE = ['gründlich', 'ruhig', 'humorvoll', 'neugierig', 'direkt', 'geduldig', 'kreativ', 'strukturiert', 'hilfsbereit', 'pragmatisch', 'detailverliebt', 'gut gelaunt', 'zielstrebig', 'freundlich', 'analytisch', 'gelassen'];
  const HOBBYS = ['Radfahren', 'Kochen', 'Fotografie', 'Laufen', 'Brettspiele', 'Gärtnern', 'Klettern', 'Lesen', 'Fußball', 'Gitarre', 'Yoga', 'Wandern', 'Schwimmen', 'Backen', 'Podcasts', 'Tischtennis'];
  const SKIN = ['#f6d3b3', '#eec3a0', '#e0ac82', '#c68b5e', '#a8714a', '#8a5636', '#6b412a', '#f1c9a5'];
  const HAIR = ['#1f1a17', '#3b2a20', '#5a3d2b', '#7a5233', '#a6773f', '#c9a56b', '#d9c9a8', '#8f8f8f', '#2a2522', '#6e2f1f'];
  const TOPS = ['#ffffff', '#e8eef5', '#1f2f46', '#3b5b7a', '#6b8f71', '#8a3b3b', '#d8c7a6', '#4a4a52', '#7a6aa8', '#c0603a', '#2f6f73', '#e4b4b8', '#3c4f2f', '#b08a5a'];
  const BOTTOMS = ['#24303f', '#2f2f33', '#4b5563', '#1f2937', '#5a4a3a', '#6b7280', '#2c3e50', '#3f3a35'];
  const SHOES = ['#1c1c1c', '#3b2a1d', '#f2f2f2', '#5b3a24', '#22303a'];
  const HAIRSTYLES = { w: ['lang', 'zopf', 'bob', 'dutt', 'lang', 'locken', 'kurz'], m: ['kurz', 'seitenscheitel', 'kurz', 'locken', 'glatze', 'kurz', 'lang'] };

  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; }
  const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

  // Weibliche Form einer Berufsbezeichnung (letztes Wort)
  function gendern(role, g) {
    if (g !== 'w' || !role) return role || '';
    const keep = /(Service|Support|Scout|of Staff|Angebote|Kunden|Leitung|Team|Engineer)$/i;
    if (keep.test(role)) return role;
    return role.split(' & ').map(seg => seg.replace(/([A-Za-zÄÖÜäöüß]+)$/, w => {
      if (/in$/.test(w) || /(ung|heit|keit|ion|ice|ort)$/i.test(w)) return w;
      if (/(er|or|ist|yst|ent|ekt|eur|ant)$/.test(w)) return w + 'in';
      if (/(xperte|ollege)$/.test(w)) return w.slice(0, -1) + 'in';
      return w;
    })).join(' & ');
  }

  // Neue Person, eindeutig über den Slug (gleicher Slug = gleiche Person), vermeidet doppelte Namen
  function create(slug, opts = {}) {
    const r = rng(hash(slug) || 7), used = new Set(opts.usedNames || []);
    const g = opts.g || (opts.balance != null ? (opts.balance >= 0 ? 'w' : 'm') : (r() < 0.5 ? 'w' : 'm'));
    let vor, nach, tries = 0;
    const usedV = new Set([...used].map(n => n.split(' ')[0])), usedN = new Set([...used].map(n => n.split(' ').slice(1).join(' ')));
    do { vor = pick(r, VORNAMEN[g]); nach = pick(r, NACHNAMEN); tries++; } while ((usedV.has(vor) || (usedN.has(nach) && tries < 120)) && tries < 200);
    const z1 = pick(r, ZUEGE); let z2 = pick(r, ZUEGE); if (z2 === z1) z2 = ZUEGE[(ZUEGE.indexOf(z1) + 3) % ZUEGE.length];
    const alter = 23 + Math.floor(r() * 34), jahr = new Date().getFullYear();
    const tag = 1 + Math.floor(r() * 28), monat = 1 + Math.floor(r() * 12);
    return {
      vorname: vor, nachname: nach, geschlecht: g, pronomen: g === 'w' ? 'sie/ihr' : 'er/ihm', alter,
      geburtstag: String(tag).padStart(2, '0') + '.' + String(monat).padStart(2, '0') + '.',
      seit: String(jahr - Math.floor(r() * 6)), persoenlichkeit: z1 + ', ' + z2, hobby: pick(r, HOBBYS),
      look: {
        haut: pick(r, SKIN), haar: r() < 0.12 && alter > 45 ? '#9a9a9a' : pick(r, HAIR), frisur: pick(r, HAIRSTYLES[g]),
        oben: pick(r, TOPS), unten: pick(r, BOTTOMS), schuhe: pick(r, SHOES), brille: r() < 0.3, bart: g === 'm' && r() < 0.35,
        groesse: +(g === 'w' ? 0.93 + r() * 0.08 : 0.98 + r() * 0.08).toFixed(3), statur: +(0.92 + r() * 0.18).toFixed(3), aermel: r() < 0.3 ? 'kurz' : 'lang'
      }
    };
  }

  // Team ergänzen: jede Stelle ohne Person bekommt eine. Gibt true zurück, wenn etwas geändert wurde.
  function ensureTeam(team) {
    let changed = false, bal = 0;
    for (const a of team.agents || []) if (a.person) bal += a.person.geschlecht === 'w' ? -1 : 1;
    const used = (team.agents || []).filter(a => a.person).map(a => a.person.vorname + ' ' + a.person.nachname);
    for (const a of team.agents || []) {
      if (a.person) continue;
      const p = create(a.slug, { usedNames: used, balance: bal }); bal += p.geschlecht === 'w' ? -1 : 1; used.push(p.vorname + ' ' + p.nachname);
      a.stelle = a.stelle || a.name; a.fach = a.fach || a.title;
      a.person = p; a.name = p.vorname + ' ' + p.nachname; a.title = gendern(a.stelle, p.geschlecht);
      changed = true;
    }
    return changed;
  }

  // Porträt als SVG (Kopf und Schultern), passend zum Aussehen der 3D-Figur
  function avatar(person, size, ring) {
    const s = size || 40, L = (person && person.look) || {}, g = person && person.geschlecht;
    const skin = L.haut || '#e0ac82', hair = L.haar || '#3b2a20', top = L.oben || '#3b5b7a', fr = L.frisur || 'kurz';
    const dark = c => { const n = parseInt(c.slice(1), 16), f = 0.72; return '#' + [16, 8, 0].map(k => Math.round(((n >> k) & 255) * f).toString(16).padStart(2, '0')).join(''); };
    let back = '', front = '';
    if (fr === 'lang' || fr === 'locken' && g === 'w') back = `<path d="M17 27 Q15 52 22 62 L58 62 Q65 52 63 27 Z" fill="${hair}"/>`;
    if (fr === 'bob') back = `<path d="M18 28 Q16 46 22 50 L58 50 Q64 46 62 28 Z" fill="${hair}"/>`;
    if (fr === 'zopf') back = `<path d="M54 30 Q70 40 60 58" stroke="${hair}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    if (fr === 'dutt') back = `<circle cx="40" cy="12" r="8" fill="${hair}"/>`;
    if (fr !== 'glatze') {
      if (fr === 'locken') front = `<g fill="${hair}">${[[24, 22], [32, 16], [40, 14], [48, 16], [56, 22], [22, 30], [58, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7"/>`).join('')}</g>`;
      else if (fr === 'seitenscheitel') front = `<path d="M20 32 Q20 12 40 12 Q60 12 60 32 Q52 20 34 22 Q26 23 20 32 Z" fill="${hair}"/>`;
      else front = `<path d="M20 31 Q19 11 40 11 Q61 11 60 31 Q56 21 40 20 Q24 21 20 31 Z" fill="${hair}"/>`;
    } else front = `<path d="M22 26 Q24 14 40 13 Q56 14 58 26" fill="none" stroke="${dark(skin)}" stroke-width="1"/>`;
    const beard = L.bart ? `<path d="M27 38 Q28 54 40 55 Q52 54 53 38 Q50 47 40 47 Q30 47 27 38 Z" fill="${hair}" opacity=".9"/>` : '';
    const glasses = L.brille ? `<g fill="none" stroke="#222" stroke-width="1.6"><circle cx="33" cy="34" r="5"/><circle cx="47" cy="34" r="5"/><path d="M38 34 L42 34"/></g>` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="${s}" height="${s}" aria-hidden="true">`
      + `<rect width="80" height="80" fill="${ring || '#dbe4ea'}"/>` + back
      + `<path d="M8 80 Q10 60 40 58 Q70 60 72 80 Z" fill="${top}"/><path d="M34 58 L40 66 L46 58" fill="${dark(top)}"/>`
      + `<rect x="35" y="46" width="10" height="12" fill="${dark(skin)}"/>`
      + `<ellipse cx="40" cy="33" rx="19" ry="22" fill="${skin}"/><ellipse cx="21.5" cy="35" rx="3" ry="4.5" fill="${skin}"/><ellipse cx="58.5" cy="35" rx="3" ry="4.5" fill="${skin}"/>`
      + front + beard
      + `<circle cx="33" cy="34" r="1.9" fill="#2a2320"/><circle cx="47" cy="34" r="1.9" fill="#2a2320"/>`
      + `<path d="M29 28.5 Q33 27 36 28.5 M44 28.5 Q47 27 51 28.5" stroke="${dark(hair)}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
      + `<path d="M40 36 Q38.5 41 40.5 42" stroke="${dark(skin)}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`
      + `<path d="M35 46 Q40 49 45 46" stroke="#8a4b45" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
      + glasses + `</svg>`;
    return svg;
  }
  const vorname = a => (a && a.person && a.person.vorname) || (a && a.name ? String(a.name).split(' ')[0] : '');

  const KIP = { create, ensureTeam, avatar, gendern, vorname, hash };
  if (typeof window !== 'undefined') window.KIP = KIP; else globalThis.KIP = KIP;
})();
