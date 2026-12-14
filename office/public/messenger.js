/* KI-Büro Messenger: Chat mit Chef, Abteilungen, Mitarbeitern, Projekten und der KI (Claude) */
(() => {
const K = window.KIB; if (!K) return;
const $ = s => document.querySelector(s), esc = K.esc;
const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };
let S = { open: false, thread: LS.get('kib-thread', 'chief'), msgs: [], proj: [], rate: {}, byTask: {}, drawer: false, q: '', filter: 'all', att: [], err: '', fold: LS.get('kib-fold', {}), pick: {}, pfiles: {}, mobileChat: false };
let read = LS.get('kib-read', {}), mute = new Set(LS.get('kib-mute', [])), snd = LS.get('kib-msgsnd', true);
const saveRead = () => LS.set('kib-read', read);
const slugify = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const ini = n => String(n).split(/[\s&()-]+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const url = p => '/files/' + p.split('/').map(encodeURIComponent).join('/');
const tm = iso => { const d = new Date(iso), n = new Date(); const h = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === n.toDateString() ? h : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + h };
const stt = iso => { const d = new Date(iso); return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) };
const dayLabel = iso => { const d = new Date(iso), n = new Date(), y = new Date(Date.now() - 864e5); return d.toDateString() === n.toDateString() ? 'Heute' : d.toDateString() === y.toDateString() ? 'Gestern' : d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) };
const size = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const icon = (k, n) => k === 'pdf' ? '📕' : /\.(xlsx|csv)$/i.test(n) ? '📊' : /\.pptx$/i.test(n) ? '📽' : /\.(docx|md|txt)$/i.test(n) ? '📄' : /\.html?$/i.test(n) ? '🌐' : k === 'video' ? '🎬' : '📎';

/* ---------- Kontakte ---------- */
function info(id) {
  const T = K.T;
  if (id === 'ki') return { id, type: 'ki', name: 'KI (Claude)', title: 'Entwickler-Assistent: Wünsche & Änderungen am Büro', color: '#7c3aed', ini: '✦' };
  if (id === 'chief') return { id, type: 'chief', name: 'Chief of Staff', title: 'Verteilt Aufträge an alle Abteilungen', color: '#0b5d63', ini: 'CS', slug: 'chief-of-staff' };
  if (id === 'all') return { id, type: 'all', name: 'Alle', title: 'Gruppe · alle ' + T.agents.length + ' Mitarbeiter (automatisch)', color: '#0f766e', sq: 1, ini: 'ALL' };
  if (id.startsWith('project:')) { const p = S.proj.find(x => x.id === id.slice(8)); return p ? { id, type: 'project', name: p.name, title: 'Projekt · ' + (p.status === 'archiv' ? 'archiviert' : 'aktiv'), color: p.color, sq: 1, p } : null }
  if (id.startsWith('dept:')) { const d = K.dept(id.slice(5)); return d ? { id, type: 'dept', name: d.name, title: 'Abteilung · ' + T.agents.filter(a => a.dept === d.id).length + ' Mitarbeiter', color: d.color, sq: 1, d } : null }
  const a = T.agents.find(x => x.slug === id); return a ? { id, type: 'agent', name: a.name, title: a.title, color: K.colorOf(id), slug: id, a, d: K.dept(a.dept) } : null;
}
function sender(from) { if (from === 'chef') return { name: 'Du', color: '#b7791f', ini: 'DU' }; if (from === 'ki') return info('ki'); if (from === 'chief-of-staff') return info('chief'); return info(from) || { name: from, color: '#64748b' } }
const av = (c, sz) => { const p = c.a && c.a.person; if (p && window.KIP) return `<span class="kv ph ${sz || ''}" style="--c:${esc(c.color)}">${KIP.avatar(p, 64)}${c.slug ? `<i class="${K.working(c.slug) ? 'w' : ''}"></i>` : ''}</span>`; return `<span class="kv ${c.sq ? 'sq' : ''} ${sz || ''}" style="background:${esc(c.color)}">${esc(c.ini || ini(c.name))}${c.slug ? `<i class="${K.working(c.slug) ? 'w' : ''}"></i>` : ''}</span>`; };
const msgsOf = t => S.msgs.filter(m => m.thread === t);
const unread = t => msgsOf(t).filter(m => m.from !== 'chef' && m.at > (read[t] || '')).length;
const totalUnread = () => { const ids = new Set(S.msgs.map(m => m.thread)); let n = 0; for (const t of ids) if (!mute.has(t)) n += unread(t); return n };
const stat = s => S.rate[s] && S.rate[s].score != null ? S.rate[s] : null;
const stars = (n, attr, ro) => `<span class="stars ${ro ? 'ro' : ''}">${[1, 2, 3, 4, 5].map(i => `<button type="button" ${attr || ''} data-n="${i}" class="${i <= n ? 'on' : ''}" aria-label="${i} Sterne">★</button>`).join('')}</span>`;
const sf = score => `<span class="sf" style="--p:${score}%">★★★★★</span>`;

/* ---------- Text ---------- */
const inl = s => s.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
function md(t) { let out = '', ul = false; for (const l of esc(t || '').split('\n')) { const m = /^\s*[-*•]\s+(.*)$/.exec(l); if (m) { if (!ul) { out += '<ul>'; ul = true } out += '<li>' + inl(m[1]) + '</li>'; continue } if (ul) { out += '</ul>'; ul = false } if (l.trim()) out += '<p>' + inl(l) + '</p>' } return out + (ul ? '</ul>' : '') }
function att(m) {
  let h = '';
  for (const f of m.files || []) h += f.kind === 'image' ? `<a class="ai" href="${url(f.path)}" target="_blank" rel="noopener"><img src="${url(f.path)}" alt="${esc(f.name)}" loading="lazy"></a>` : `<div class="af"><a class="o" href="${url(f.path)}" target="_blank" rel="noopener"><span class="fi">${icon(f.kind, f.name)}</span><span class="x"><b>${esc(f.name)}</b><small>${size(f.size)} · öffnen</small></span></a><a class="dl" href="${url(f.path)}?download=1" title="Herunterladen" aria-label="Herunterladen">⬇</a></div>`;
  for (const l of m.links || []) { let host = l; try { host = new URL(l).hostname } catch {} h += `<a class="al" href="${esc(l)}" target="_blank" rel="noopener noreferrer"><span class="fi">🔗</span><span class="x"><b>${esc(host)}</b><small>${esc(l)}</small></span></a>` }
  return h ? `<div class="matt">${h}</div>` : '';
}
function taskCard(m) {
  const t = K.B.tasks.find(x => x.id === m.task); if (!t) return '';
  const given = S.byTask[t.id], pk = S.pick[t.id] || given || 0;
  let h = `<div class="tc"><div class="th"><span class="stt" style="background:${K.STC[t.status]}">${esc(K.ST[t.status])}</span><b>${esc(t.id)}</b> ${esc(t.title)}</div>`;
  if (t.status === 'review') h += `<div class="tr"><div>${stars(pk, `data-tstar="${esc(t.id)}"`)} <span class="mu2">Bewertung (optional)</span></div><input type="text" id="tn-${esc(t.id)}" placeholder="Notiz oder Änderungswunsch" maxlength="300"><div class="row"><button class="p s" data-approve="${esc(t.id)}">Freigeben</button><button class="s" data-back="${esc(t.id)}">Zurückgeben</button></div><span class="er" id="te-${esc(t.id)}"></span></div>`;
  else if (given) h += `<div class="rate">Deine Bewertung: ${stars(given, '', 1)}</div>`;
  return h + '</div>';
}
function msgHtml(m) {
  const me = m.from === 'chef', s = sender(m.from);
  let rate = '';
  if (!me && !m.task && (m.kind === 'result') && K.T.agents.concat([{ slug: 'chief-of-staff' }]).some(a => a.slug === m.from)) rate = `<div class="rate">Bewerten: ${stars(S.byTask['msg:' + m.id] || 0, `data-rmsg="${esc(m.id)}"`)}</div>`;
  const kr = m.kiRun ? (m.kiState === 'offen' ? `<div class="row" style="margin-top:8px"><button class="p s" data-kirun="${esc(m.kiRun)}" data-kia="apply">Übernehmen und neu starten</button><button class="s" data-kirun="${esc(m.kiRun)}" data-kia="discard">Verwerfen</button></div><span class="er" id="kie-${esc(m.kiRun)}"></span>` : `<div class="rate">${esc(m.kiState)}</div>`) : '';
  return `<div class="mr ${me ? 'me' : 'they'}">${me ? '' : av(s, 'sm')}<div class="mb ${m.error ? 'err' : ''}"><div class="mh">${me ? 'Du' : esc(s.name)}<small>${tm(m.at)}</small></div><div class="mt">${md(m.text)}</div>${att(m)}${m.task ? taskCard(m) : ''}${rate}${kr}</div></div>`;
}

/* ---------- Rendern ---------- */
function rowHtml(c, cur) {
  const ms = msgsOf(c.id), last = ms[ms.length - 1], u = unread(c.id), sc = c.slug && stat(c.slug);
  const pv = last ? (last.from === 'chef' ? 'Du: ' : '') + last.text.replace(/\s+/g, ' ').slice(0, 60) : c.title;
  return `<button class="kr" data-open="${esc(c.id)}" aria-current="${cur}">${av(c)}<span class="tx"><span class="knm"><span>${esc(c.name)}</span>${mute.has(c.id) ? '<small title="Stumm">🔕</small>' : ''}</span><span class="pv">${esc(pv)}</span></span><span class="mt">${last ? `<span>${stt(last.at)}</span>` : ''}${u ? `<span class="ub ${mute.has(c.id) ? 'mu' : ''}">${u}</span>` : sc ? `<span class="sc">★ ${(sc.score / 20).toFixed(1)}</span>` : ''}</span></button>`;
}
function renderList() {
  const T = K.T, q = S.q.toLowerCase();
  const ok = c => c && (!q || (c.name + ' ' + c.title).toLowerCase().includes(q)) && (S.filter !== 'unread' || unread(c.id) > 0);
  const lastAt = c => { const m = msgsOf(c.id); return m.length ? m[m.length - 1].at : '' };
  const sort = a => a.sort((x, y) => (lastAt(y) > lastAt(x) ? 1 : lastAt(y) < lastAt(x) ? -1 : 0));
  const sec = (key, title, items, extra) => { if (!items.length && key !== 'p') return ''; const f = S.fold[key]; return `<div class="ks" data-sec="${key}"><span>${f ? '▸' : '▾'} ${title} (${items.length})</span>${extra || ''}</div>` + (f ? '' : items.map(c => rowHtml(c, S.thread === c.id)).join('')) };
  const pin = [info('ki'), info('chief'), info('all')].filter(ok);
  const projs = sort(S.proj.filter(p => p.status !== 'archiv').map(p => info('project:' + p.id)).filter(ok));
  const arch = S.proj.filter(p => p.status === 'archiv').map(p => info('project:' + p.id)).filter(ok);
  const depts = T.departments.map(d => info('dept:' + d.id)).filter(ok);
  const ags = sort(T.agents.map(a => info(a.slug)).filter(ok));
  $('#k-list').innerHTML = pin.map(c => rowHtml(c, S.thread === c.id)).join('') + sec('p', 'Projekte', projs, '<button class="s" data-newproj title="Neues Projekt">＋ Neu</button>') + (arch.length ? sec('a', 'Archiv', arch) : '') + sec('d', 'Abteilungen', depts) + sec('m', 'Mitarbeiter', ags);
}
function renderHead() {
  const c = info(S.thread) || info('chief'); const m = mute.has(c.id);
  let sub = c.title;
  if (c.type === 'ki') sub = S.ki ? (S.ki.busy || S.ki.inWork ? '⏳ Arbeitet: ' + (S.kiProg || S.ki.progress || 'gerade an deinen Wünschen…') : S.ki.review ? 'Änderung wartet auf deine Entscheidung' : S.ki.open ? `${S.ki.open} Anfrage${S.ki.open === 1 ? '' : 'n'} offen` + (S.ki.auto ? ' (startet automatisch)' : '') : 'Keine offenen Anfragen') : c.title;
  if (c.type === 'agent') { const st = K.B.agents[c.slug] || {}; sub = K.working(c.slug) ? 'arbeitet: ' + (st.task || '…') : c.title + ' · ' + (c.d ? c.d.name : '') }
  $('#k-head').innerHTML = `<button class="ib back" data-back-list aria-label="Zurück">←</button>${av(c)}<div class="tt" data-drawer><b>${esc(c.name)}</b><span>${esc(sub)}</span></div><button class="ib" data-mute title="${m ? 'Stumm aufheben' : 'Stumm schalten'}" aria-pressed="${m}">${m ? '🔕' : '🔔'}</button><button class="ib" data-drawer title="Profil" aria-pressed="${S.drawer}">ⓘ</button>`;
  const hints = { agent: `Du schreibst direkt mit ${c.name}. Die Antwort kommt von ${c.a && c.a.person ? c.a.person.vorname : c.name} selbst, ohne den Chef.`, chief: 'Der Chef verteilt deinen Auftrag an die passenden Abteilungen und meldet sich mit dem Ergebnis.', dept: 'Geht an die Abteilungsleitung, die das Team koordiniert.', project: 'Projektauftrag: Der Chef beachtet die Beteiligten und legt Ergebnisse unter arbeit/' + (c.p ? c.p.id : '') + ' ab.', all: 'Gruppenchat mit allen Mitarbeitern. Neue Mitarbeiter sind automatisch dabei. Der Chef antwortet und holt nur die Beteiligten dazu.', ki: 'Wünsche an die Büro-Software. Ich arbeite automatisch daran und frage dich, bevor etwas übernommen wird.' };
  $('#k-hint').innerHTML = `<span>${esc(hints[c.type])}</span><span>Enter = senden · Umschalt+Enter = neue Zeile · Dateien per 📎, Ziehen oder Strg+V</span>` + (S.err ? `<span class="er">${esc(S.err)}</span>` : '');
  $('#k-in').placeholder = 'Nachricht an ' + c.name + '…';
}
function busyOf(t) { const runs = [...K.RUNS.values()].filter(r => r.status === 'running' && (r.thread || (r.to === 'chief' ? 'chief' : r.to)) === t), c = info(t); return { runs, ki: t === 'ki' && !!(S.ki && S.ki.busy), on: runs.length > 0 || (t === 'ki' && !!(S.ki && S.ki.busy)) || !!(c && c.type === 'agent' && K.working(c.slug)) } }
function renderMsgs(force) {
  const box = $('#k-msgs'), near = box.scrollHeight - box.scrollTop - box.clientHeight < 90, c = info(S.thread);
  const ms = msgsOf(S.thread); let h = '', day = '';
  if (!ms.length) h = `<div class="emp"><b>${esc(c ? c.name : '')}</b>${c && c.type === 'ki' ? 'Hier gibst du mir Aufträge, wenn dir im Büro etwas fehlt, zum Beispiel neue Funktionen oder Änderungen am Aussehen. Hänge Bilder oder Dateien an, wenn sie helfen.' : 'Noch keine Nachrichten. Schreibe unten, was erledigt werden soll. Ergebnisse kommen hier zurück, mit Dateien, Bildern und Links.'}</div>`;
  for (const m of ms) { const d = dayLabel(m.at); if (d !== day) { day = d; h += `<div class="dsep">${esc(d)}</div>` } h += msgHtml(m) }
  const b = busyOf(S.thread);
  if (b.on) h += `<div class="ty"><i></i><i></i><i></i><span>${b.ki ? 'Claude arbeitet: ' + esc(S.kiProg || (S.ki && S.ki.progress) || '…') : c && c.type === 'agent' ? esc(c.name) + ' arbeitet…' : 'Das Team arbeitet…'}</span>${b.ki ? '<button class="s" data-kistop>Stoppen</button>' : b.runs.length ? `<button class="s" data-stop="${esc(b.runs[0].id)}">Stoppen</button>` : ''}</div>`;
  box.innerHTML = h; if (near || force) box.scrollTop = box.scrollHeight;
}
function procRow(label, v, info) { return `<div class="bar"><div class="bl"><span>${esc(label)}</span><span>${v}</span></div><div class="bk"><i style="width:${v}%"></i></div><div class="mu2" style="font-size:11.5px">${esc(info)}</div></div>` }
function ratingBlock(slug) {
  const r = S.rate[slug]; if (!r || r.score == null) return `<div class="pc mu2">Noch keine Bewertung. Gib bei fertigen Ergebnissen im Chat Sterne, dann entsteht hier die Wertung.</div>`;
  return `<div class="pc"><div class="sg"><div class="big">${r.score}</div><div>${sf(r.score)}<div class="lv">${esc(r.level)} · ${r.ratings} Bewertung${r.ratings === 1 ? '' : 'en'}</div></div></div>${r.parts.map(p => procRow(p.k, p.v, p.info)).join('')}<div class="mu2" style="margin-top:8px">Wertung 0–100: Qualität (Sterne) 50 %, wenig Rückläufer 20 %, Abschluss 20 %, Pünktlichkeit 10 %.</div></div>`;
}
const taskLi = t => `<div class="li"><span class="stt" style="background:${K.STC[t.status]}">${esc(K.ST[t.status])}</span><span class="g">${esc(t.id)} ${esc(t.title)}</span></div>`;
function renderDrawer() {
  const box = $('#k-prof'), c = info(S.thread); $('#kw').classList.toggle('dr', S.drawer); box.hidden = !S.drawer; if (!S.drawer || !c) return;
  const m = mute.has(c.id), T = K.T, B = K.B;
  let h = `<div class="top">${av(c, 'lg')}<h3>${esc(c.name)}</h3><div class="pos">${esc(c.title)}</div></div><div class="pbt"><button data-mute aria-pressed="${m}">${m ? '🔕 Stumm' : '🔔 Töne an'}</button>`;
  if (c.type === 'agent' || c.type === 'chief') h += `<button data-show="${esc(c.slug)}">📍 Im Büro zeigen</button>`;
  if (c.type === 'agent') h += `<button data-newchat="${esc(c.slug)}" title="Das bisherige Gespräch vergessen und neu anfangen">↺ Neues Gespräch</button>`;
  if (c.type === 'project') h += `<button data-editproj="${esc(c.p.id)}">Bearbeiten</button><button data-${c.p.status === 'archiv' ? 'restproj' : 'archproj'}="${esc(c.p.id)}">${c.p.status === 'archiv' ? 'Wiederherstellen' : 'Archivieren'}</button>`;
  h += '</div>';
  if (c.type === 'agent') {
    const st = B.agents[c.slug] || {}, mine = B.tasks.filter(t => t.owner === c.slug && t.status !== 'done');
    h += `<h4>Status</h4><div class="pc">${K.working(c.slug) ? '🟠 Arbeitet: ' + esc(st.task || '') : '🟢 Bereit'}<div class="mu2">Abteilung: ${esc(c.d ? c.d.name : '')}${c.a.lead ? ' · Leitung' : ''}</div></div><h4>Wertung</h4>${ratingBlock(c.slug)}${c.a.person ? (() => { const p = c.a.person; return `<h4>Persönlich</h4><div class="pc"><div class="kvl"><span>Pronomen</span><b>${esc(p.pronomen)}</b><span>Alter</span><b>${esc(p.alter)}</b><span>Im Team seit</span><b>${esc(p.seit)}</b><span>Geburtstag</span><b>${esc(p.geburtstag)}</b><span>Art</span><b>${esc(p.persoenlichkeit)}</b><span>Hobby</span><b>${esc(p.hobby)}</b>${c.a.fach ? `<span>Fachgebiet</span><b>${esc(c.a.fach)}</b>` : ''}</div></div>`; })() : ''}<h4>Über</h4><div class="mu2">${esc(c.a.description || '')}</div>${(c.a.skills || []).length ? `<h4>Skills</h4><div class="sk">${c.a.skills.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''}<h4>Offene Aufgaben (${mine.length})</h4>${mine.map(taskLi).join('') || '<div class="mu2">Keine.</div>'}`;
  } else if (c.type === 'all') {
    h += `<h4>Mitglieder (${T.agents.length}, automatisch)</h4>` + T.departments.map(d => { const ms = T.agents.filter(a => a.dept === d.id); return `<div class="mu2" style="margin-top:8px"><b>${esc(d.name)}</b></div>` + ms.map(a => `<div class="li"><span class="kv sm" style="background:${esc(d.color)}">${esc(ini(a.name))}<i class="${K.working(a.slug) ? 'w' : ''}"></i></span><span class="g"><a href="#" data-open="${esc(a.slug)}">${esc(a.name)}</a><div class="mu2" style="font-size:12px">${esc(a.title)}</div></span></div>`).join('') }).join('');
  } else if (c.type === 'chief') {
    const open = B.tasks.filter(t => t.status !== 'done'), rev = open.filter(t => t.status === 'review');
    h += `<h4>Überblick</h4><div class="pc">Offene Aufgaben: <b>${open.length}</b><br>Warten auf deine Freigabe: <b>${rev.length}</b><br>Laufende Aufträge: <b>${[...K.RUNS.values()].filter(r => r.status === 'running').length}</b></div><h4>Wertung</h4>${ratingBlock('chief-of-staff')}`;
  } else if (c.type === 'dept') {
    const ms = T.agents.filter(a => a.dept === c.d.id), sc = ms.map(a => stat(a.slug)).filter(Boolean), avg = sc.length ? Math.round(sc.reduce((s, x) => s + x.score, 0) / sc.length) : null;
    h += `<h4>Wertung der Abteilung</h4><div class="pc">${avg === null ? '<span class="mu2">Noch keine Bewertung.</span>' : `<div class="sg"><div class="big">${avg}</div><div>${sf(avg)}<div class="lv">Durchschnitt von ${sc.length} Mitarbeitern</div></div></div>`}</div><h4>Mitarbeiter (${ms.length})</h4>${ms.map(a => { const s = stat(a.slug); return `<div class="li"><span class="kv sm" style="background:${esc(c.color)}">${esc(ini(a.name))}<i class="${K.working(a.slug) ? 'w' : ''}"></i></span><span class="g"><a href="#" data-open="${esc(a.slug)}">${esc(a.name)}</a>${a.lead ? ' · Leitung' : ''}<div class="mu2" style="font-size:12px">${esc(a.title)}</div></span>${s ? `<span class="sc">★ ${(s.score / 20).toFixed(1)}</span>` : ''}</div>` }).join('')}`;
  } else if (c.type === 'project') {
    const p = c.p, ts = B.tasks.filter(t => slugify(t.project || '') === p.id || (t.project || '').toLowerCase() === p.name.toLowerCase()), mem = p.members.map(x => x.startsWith('dept:') ? '🏢 ' + ((K.dept(x.slice(5)) || {}).name || x) : '👤 ' + ((T.agents.find(a => a.slug === x) || {}).name || x));
    const files = S.pfiles[p.id];
    h += `${p.desc ? `<h4>Beschreibung</h4><div class="mu2">${esc(p.desc)}</div>` : ''}<h4>Beteiligte</h4><div class="mu2">${mem.map(esc).join('<br>') || 'Alle nach Bedarf (der Chef entscheidet).'}</div><h4>Aufgaben (${ts.length})</h4>${ts.slice(-8).reverse().map(taskLi).join('') || '<div class="mu2">Noch keine.</div>'}<h4>Dateien</h4>${files ? (files.filter(f => !f.dir).slice(0, 10).map(f => `<div class="li"><span>${icon(f.kind, f.name)}</span><span class="g"><a href="${url(f.path)}" target="_blank" rel="noopener">${esc(f.name)}</a></span></div>`).join('') || '<div class="mu2">Noch keine Dateien.</div>') : '<div class="mu2">Lade…</div>'}`;
  } else {
    h += `<h4>Automatische Bearbeitung</h4><div class="pc">${S.ki && S.ki.auto ? '🟢 An: neue Wünsche werden automatisch in einer Kopie bearbeitet.' : '⚪ Aus: Wünsche warten, bis du „Jetzt bearbeiten“ klickst.'}<div class="row" style="margin-top:8px"><button class="s" data-kiauto="${S.ki && S.ki.auto ? '0' : '1'}">${S.ki && S.ki.auto ? 'Ausschalten' : 'Einschalten'}</button>${S.ki && S.ki.queued && !S.ki.busy ? '<button class="s p" data-kistart>Jetzt bearbeiten</button>' : ''}${S.ki && S.ki.busy ? '<button class="s" data-kistop>Stoppen</button>' : ''}</div></div>${S.ki && S.ki.undo && !S.ki.busy ? '<h4>Zurücknehmen</h4><div class="pc">Gefällt dir die letzte übernommene Änderung nicht, stelle ich den Stand davor wieder her.<div class="row" style="margin-top:8px"><button class="s" data-kiundo>Letzte Änderung zurücknehmen</button></div></div>' : ''}<h4>So funktioniert es</h4><div class="mu2">Schreibe hier, was dir im Büro fehlt. Die Änderung wird zuerst in einer Kopie des Büros gebaut. Erst wenn du „Übernehmen“ klickst, wird sie eingebaut (mit Sicherung), danach startet das Büro neu. Das verbraucht dein Claude-Kontingent.<br><br>Mitarbeiter ändern die Büro-Software nie selbst.</div>`;
  }
  box.innerHTML = h;
  if (c.type === 'project' && !S.pfiles[c.p.id]) fetch('/api/files?dir=' + encodeURIComponent('arbeit/' + c.p.id)).then(r => r.json()).then(j => { S.pfiles[c.p.id] = j.files || []; if (S.thread === c.id) renderDrawer() }).catch(() => { S.pfiles[c.p.id] = [] });
}
function renderAtt() {
  $('#k-att').innerHTML = S.att.map((a, i) => `<span class="ac">${a.img ? `<img src="${a.img}" alt="">` : `<span class="fi">${icon(a.kind, a.name)}</span>`}<span class="n" title="${esc(a.name)}">${esc(a.name)}</span><button type="button" data-rmatt="${i}" aria-label="Entfernen">×</button></span>`).join('');
}
function renderBadge() { const n = totalUnread(), b = $('#msgb .bd'); if (b) b.textContent = n ? (n > 99 ? '99+' : n) : ''; $('#k-snd').textContent = snd ? '🔔' : '🔕'; $('#k-snd').title = snd ? 'Messenger-Töne sind an' : 'Messenger-Töne sind aus' }
const renderAll = () => { renderList(); renderHead(); renderMsgs(true); renderDrawer(); renderAtt(); renderBadge() };
let rq = null; const soft = () => { clearTimeout(rq); rq = setTimeout(() => { if (S.open) { renderList(); renderHead(); renderMsgs(); renderDrawer() } renderBadge() }, 90) };

/* ---------- Aktionen ---------- */
function markRead() { const ms = msgsOf(S.thread); read[S.thread] = new Date(Math.max(Date.now(), ms.length ? Date.parse(ms[ms.length - 1].at) : 0) + 1).toISOString(); saveRead() }
function openThread(id) { if (!info(id)) id = 'chief'; S.thread = id; S.err = ''; S.mobileChat = true; LS.set('kib-thread', id); markRead(); $('#kw').classList.add('chat'); if (S.open) renderAll(); renderBadge() }
function openMsgr(id) { const el = $('#kib'); el.classList.add('on'); S.open = true; ensureAudio(); if (id) openThread(id); else { markRead(); renderAll() } setTimeout(() => $('#k-in').focus(), 50) }
function closeMsgr() { $('#kib').classList.remove('on'); S.open = false; $('#k-dlg').innerHTML = '' }
let actx = null; function ensureAudio() { try { if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC() } if (actx && actx.state === 'suspended') actx.resume() } catch {} }
function beep() { if (!snd || !actx) return; try { const t = actx.currentTime; [[740, 0], [988, .13]].forEach(([f, d]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.12, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.3); o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + 0.32) }) } catch {} }
function toast(m) {
  const c = sender(m.from), box = $('#kt'); const b = document.createElement('button'); b.type = 'button';
  b.innerHTML = `${av(c, 'sm')}<span class="tx"><b>${esc(c.name)}</b><span class="p">${esc((m.text || 'Datei').replace(/\s+/g, ' ').slice(0, 80))}</span></span>`;
  b.onclick = () => { openMsgr(m.thread); b.remove() }; box.appendChild(b); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => b.remove(), 7000);
}
function onMsg(m) {
  if (S.msgs.some(x => x.id === m.id)) return; S.msgs.push(m); if (m.thread === 'ki') loadKi();
  const here = S.open && S.thread === m.thread;
  if (here) { markRead(); soft() } else if (m.from !== 'chef') { if (!mute.has(m.thread)) { toast(m); beep() } soft() }
  renderBadge();
}
async function loadAll() {
  const [a, b, c] = await Promise.all([fetch('/api/messages').then(r => r.json()), fetch('/api/projects').then(r => r.json()), fetch('/api/ratings').then(r => r.json())]);
  S.msgs = a.messages || []; S.proj = b.projects || []; S.rate = c.ratings || {}; S.byTask = c.byTask || {};
  const ids = new Set(S.msgs.map(m => m.thread)); for (const t of ids) if (!read[t]) { const ms = msgsOf(t); read[t] = new Date(Date.parse(ms[ms.length - 1].at) + 1).toISOString() } saveRead();
}
const loadKi = () => fetch('/api/ki').then(r => r.json()).then(j => { S.ki = j; if (S.open && S.thread === 'ki') renderHead(); }).catch(() => {});
const reloadRatings = () => fetch('/api/ratings').then(r => r.json()).then(c => { S.rate = c.ratings || {}; S.byTask = c.byTask || {}; soft() }).catch(() => {});
async function upload(files) {
  for (const f of [...files]) {
    if (S.att.length >= 8) { S.err = 'Höchstens 8 Anhänge.'; break } if (f.size > 8 * 1048576) { S.err = f.name + ': größer als 8 MB'; continue }
    try { const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('Lesefehler')); r.readAsDataURL(f) });
      const r = await K.api('/api/upload', { name: f.name || ('bild-' + Date.now() + '.png'), data }); S.att.push({ name: r.name, path: r.path, kind: /^image\//.test(f.type) ? 'image' : '', img: /^image\//.test(f.type) ? URL.createObjectURL(f) : '' }); S.err = '' }
    catch (e) { S.err = f.name + ': ' + (e.message || 'Fehler') }
  }
  renderAtt(); renderHead();
}
async function sendMsg() {
  const ta = $('#k-in'), t = ta.value.trim(); if (!t && !S.att.length) return; const btn = $('#k-send'); btn.disabled = true;
  try { await K.api('/api/message', { thread: S.thread, text: t, files: S.att.map(a => a.path) }); ta.value = ''; ta.style.height = ''; S.att = []; S.err = ''; renderAtt(); renderHead(); const box = $('#k-msgs'); box.scrollTop = box.scrollHeight }
  catch (e) { S.err = e.message; renderHead() } finally { btn.disabled = false; ta.focus() }
}
function dlg(html) { $('#k-dlg').innerHTML = `<div class="kd" id="kd">${html}</div>` }
const closeDlg = () => { $('#k-dlg').innerHTML = '' };
function confirmDlg(title, text, btn, fn) { dlg(`<div><h3>${esc(title)}</h3><div class="mu2">${text}</div><div class="ac2"><button data-dx>Abbrechen</button><button class="p" id="kd-ok">${esc(btn)}</button></div></div>`); $('#kd-ok').onclick = async () => { try { await fn(); closeDlg() } catch (e) { alert(e.message) } } }
function projDlg(p) {
  const T = K.T, mem = new Set(p ? p.members : []), cols = ['#0b5d63', '#2563eb', '#7c3aed', '#db2777', '#d97706', '#16a34a', '#dc2626', '#475569'], col = p ? p.color : cols[0];
  dlg(`<div><h3>${p ? 'Projekt bearbeiten' : 'Neues Projekt'}</h3><label for="pj-n">Name</label><input type="text" id="pj-n" maxlength="60" value="${esc(p ? p.name : '')}" placeholder="z. B. Website Bäckerei Sonne"><label for="pj-d">Beschreibung (optional)</label><textarea id="pj-d" rows="3" maxlength="600" placeholder="Ziel, Kunde, Termin, wichtige Wünsche">${esc(p ? p.desc : '')}</textarea><label>Farbe</label><div class="sw" id="pj-c">${cols.map(c => `<button type="button" data-col="${c}" style="background:${c}" aria-pressed="${c === col}" aria-label="${c}"></button>`).join('')}</div><label>Beteiligte (leer = der Chef entscheidet)</label><div class="ck">${T.departments.map(d => `<label><input type="checkbox" value="dept:${esc(d.id)}" ${mem.has('dept:' + d.id) ? 'checked' : ''}>🏢 ${esc(d.name)}</label>`).join('')}${T.agents.map(a => `<label><input type="checkbox" value="${esc(a.slug)}" ${mem.has(a.slug) ? 'checked' : ''}>${esc(a.name)}</label>`).join('')}</div><div class="er" id="pj-e"></div><div class="ac2"><button data-dx>Abbrechen</button><button class="p" id="pj-ok">${p ? 'Speichern' : 'Projekt anlegen'}</button></div></div>`);
  $('#pj-ok').onclick = async () => {
    const name = $('#pj-n').value.trim(); if (!name) { $('#pj-e').textContent = 'Bitte einen Namen eingeben.'; return }
    const color = ($('#pj-c [aria-pressed=true]') || {}).dataset?.col || cols[0], members = [...document.querySelectorAll('#kd .ck input:checked')].map(i => i.value);
    try { const r = await K.api('/api/project', { action: p ? 'update' : 'add', id: p && p.id, name, desc: $('#pj-d').value, color, members }); S.proj = (await (await fetch('/api/projects')).json()).projects; closeDlg(); openThread('project:' + (p ? p.id : r.id)) } catch (e) { $('#pj-e').textContent = e.message }
  };
}
async function rate(agent, stars, task, note) { await K.api('/api/rating', { agent, stars, task, note }); await reloadRatings() }
async function kiResolve(id, action) {
  const er = $('#kie-' + id);
  try { const r = await K.api('/api/ki-run', { id, action }); if (r.restart) { toast({ thread: 'ki', from: 'ki', text: 'Übernommen. Das Büro startet neu…' }); try { await K.api('/api/restart', {}); } catch {} setTimeout(() => location.reload(), 4000); } }
  catch (e) { if (er) er.textContent = e.message; }
}
async function taskDo(id, kind) {
  const t = K.B.tasks.find(x => x.id === id), note = ($('#tn-' + id) || {}).value || '', er = $('#te-' + id), n = S.pick[id] || 0;
  if (kind === 'back' && !note.trim()) { if (er) er.textContent = 'Bitte kurz schreiben, was geändert werden soll.'; return }
  try { await K.api('/api/task', { id, action: kind === 'ok' ? 'approve' : 'reject', note }); if (n) await rate(t.owner, n, id, note); delete S.pick[id] } catch (e) { if (er) er.textContent = e.message }
  soft();
}

/* ---------- Aufbau ---------- */
function build() {
  const root = document.createElement('div'); root.className = 'kib'; root.id = 'kib';
  root.innerHTML = `<div class="kw" id="kw"><aside class="kl"><div class="kl-h"><h2>Messenger</h2><button class="ib" id="k-snd" title="Töne">🔔</button><button class="ib" id="k-x" title="Schließen (Esc)" aria-label="Schließen">✕</button></div><div class="kl-s"><input id="k-q" type="search" placeholder="Person, Abteilung oder Projekt suchen…" aria-label="Suchen"></div><div class="kl-f"><button data-f="all" aria-pressed="true">Alle</button><button data-f="unread" aria-pressed="false">Ungelesen</button></div><div class="kl-b" id="k-list"></div></aside><section class="kc"><div class="kc-h" id="k-head"></div><div class="km" id="k-msgs" aria-live="polite"></div><form class="kf" id="k-form"><div class="at" id="k-att"></div><div class="rw"><button type="button" class="ib" id="k-clip" title="Datei oder Bild anhängen" aria-label="Anhang">📎</button><input type="file" id="k-file" multiple hidden><textarea id="k-in" rows="1" aria-label="Nachricht"></textarea><button class="p" id="k-send" type="submit">Senden</button></div><div class="hn" id="k-hint"></div></form></section><aside class="kp" id="k-prof" hidden></aside><div id="k-dlg" style="display:contents"></div></div><div class="kt" id="kt"></div>`;
  document.body.appendChild(root);
  const kt = root.querySelector('#kt'); document.body.appendChild(kt);
  root.addEventListener('mousedown', e => { if (e.target === root) closeMsgr() });
  root.addEventListener('click', onClick);
  const ta = $('#k-in'); ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(150, ta.scrollHeight) + 'px' });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendMsg() } });
  ta.addEventListener('paste', e => { if (e.clipboardData && e.clipboardData.files.length) { e.preventDefault(); upload(e.clipboardData.files) } });
  $('#k-form').addEventListener('submit', e => { e.preventDefault(); sendMsg() });
  $('#k-file').addEventListener('change', e => { upload(e.target.files); e.target.value = '' });
  const f = $('#k-form'); f.addEventListener('dragover', e => { e.preventDefault(); f.classList.add('drag') }); f.addEventListener('dragleave', () => f.classList.remove('drag')); f.addEventListener('drop', e => { e.preventDefault(); f.classList.remove('drag'); upload(e.dataTransfer.files) });
  const km = $('#k-msgs'); km.addEventListener('dragover', e => e.preventDefault()); km.addEventListener('drop', e => { e.preventDefault(); upload(e.dataTransfer.files) });
  $('#k-q').addEventListener('input', e => { S.q = e.target.value; renderList() });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.open) { if ($('#kd')) closeDlg(); else closeMsgr() } });
}
function onClick(e) {
  const t = e.target.closest('button,[data-open],[data-drawer],[data-sec],a[data-open]'); if (!t) return; const d = t.dataset;
  if (t.tagName === 'A' && d.open) e.preventDefault();
  if (d.open) return openThread(d.open);
  if (t.id === 'k-x') return closeMsgr(); if (t.id === 'k-clip') return $('#k-file').click();
  if (t.id === 'k-snd') { snd = !snd; LS.set('kib-msgsnd', snd); if (snd) { ensureAudio(); beep() } return renderBadge() }
  if (d.f) { S.filter = d.f; document.querySelectorAll('.kl-f button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === d.f)); return renderList() }
  if (d.sec) { S.fold[d.sec] = !S.fold[d.sec]; LS.set('kib-fold', S.fold); return renderList() }
  if (d.drawer !== undefined) { S.drawer = !S.drawer; if (S.drawer) $('#kw').classList.add('chat'); renderHead(); return renderDrawer() }
  if (d.backList !== undefined) { if (S.drawer && innerWidth <= 900) { S.drawer = false; renderHead(); return renderDrawer() } $('#kw').classList.remove('chat'); return }
  if (d.mute !== undefined) { mute.has(S.thread) ? mute.delete(S.thread) : mute.add(S.thread); LS.set('kib-mute', [...mute]); renderList(); renderHead(); renderDrawer(); return renderBadge() }
  if (d.rmatt !== undefined) { S.att.splice(+d.rmatt, 1); return renderAtt() }
  if (d.kirun) return kiResolve(d.kirun, d.kia);
  if (d.kiauto !== undefined) return K.api('/api/ki-auto', { on: d.kiauto === '1' }).then(loadKi);
  if (d.kistop !== undefined) return K.api('/api/ki-stop', {}).then(loadKi);
  if (d.kiundo !== undefined) return confirmDlg('Letzte Änderung zurücknehmen?', 'Der Stand vor der letzten übernommenen KI-Änderung wird wiederhergestellt. Danach startet das Büro neu.', 'Zurücknehmen', async () => { await K.api('/api/ki-undo', {}); try { await K.api('/api/restart', {}); } catch {} setTimeout(() => location.reload(), 4000) });
  if (d.kistart !== undefined) return K.api('/api/ki-start', {}).then(loadKi).catch(e => { S.err = e.message; renderHead(); });
  if (d.newchat) return confirmDlg('Neues Gespräch beginnen?', 'Die Nachrichten bleiben sichtbar, aber die Person erinnert sich bei der nächsten Nachricht nicht mehr an das bisherige Gespräch.', 'Neu beginnen', async () => { await K.api('/api/session-reset', { slug: d.newchat }); });
  if (d.stop) return K.api('/api/stop', { id: d.stop }).catch(() => {});
  if (d.show !== undefined) { closeMsgr(); try { K.World.setCine(false); K.World.focus('p:' + d.show) } catch {} return }
  if (d.newproj !== undefined) return projDlg(null);
  if (d.editproj) return projDlg(S.proj.find(p => p.id === d.editproj));
  if (d.archproj) return confirmDlg('Projekt archivieren?', 'Das Projekt verschwindet aus der Liste und bleibt im Archiv. Dateien in arbeit/ bleiben erhalten.', 'Archivieren', async () => { await K.api('/api/project', { action: 'archive', id: d.archproj }); S.proj = (await (await fetch('/api/projects')).json()).projects; renderAll() });
  if (d.restproj) return K.api('/api/project', { action: 'restore', id: d.restproj }).then(() => fetch('/api/projects')).then(r => r.json()).then(j => { S.proj = j.projects; renderAll() });
  if (d.dx !== undefined) return closeDlg();
  if (d.col) { document.querySelectorAll('#pj-c button').forEach(b => b.setAttribute('aria-pressed', b === t)); return }
  if (d.tstar) { S.pick[d.tstar] = +d.n; return renderMsgs() }
  if (d.rmsg) { const m = S.msgs.find(x => x.id === d.rmsg); return rate(m.from, +d.n, 'msg:' + m.id, '') .catch(() => {}) }
  if (d.approve) return taskDo(d.approve, 'ok'); if (d.back && t.closest('.tr')) return taskDo(d.back, 'back');
}
function connect() {
  const es = new EventSource('/api/events');
  es.addEventListener('msg', e => onMsg(JSON.parse(e.data)));
  es.addEventListener('kiprogress', e => { const j = JSON.parse(e.data); S.kiProg = j.text; if (S.ki) S.ki.busy = j.busy; if (!j.busy) loadKi(); if (S.open && S.thread === 'ki') { renderHead(); renderMsgs(); } });
  es.addEventListener('msgupdate', e => { const m = JSON.parse(e.data), i = S.msgs.findIndex(x => x.id === m.id); if (i >= 0) { S.msgs[i] = m; soft(); } loadKi(); });
  es.addEventListener('projects', e => { S.proj = JSON.parse(e.data); soft() });
  es.addEventListener('rating', () => reloadRatings());
  es.addEventListener('run', () => soft()); es.addEventListener('board', () => soft());
}
async function init() {
  const b = $('#msgb'); if (!b) return;
  try { await loadAll() } catch { return }
  loadKi(); build(); b.style.display = ''; b.addEventListener('click', () => openMsgr()); connect(); renderBadge();
  K.messenger = { open: id => openMsgr(id), unread: totalUnread };
}
let tries = 0; const wait = setInterval(() => { if (K.DEMO) { clearInterval(wait); return } if (K.T && K.T.agents && K.T.agents.length) { clearInterval(wait); init() } else if (++tries > 80) clearInterval(wait) }, 250);
})();
