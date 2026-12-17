/* Dash Knit runtime: loads the data and redraws the page. */
window.dash = (() => {
  const D = {};
  const draws = {};
  const calcs = {};
  let queued = false;
  const run = (name) => {
    const fn = draws[name]; if (!fn) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => { try { fn(el); } catch (e) { console.error('draw ' + name, e); } });
  };
  const recalc = () => {
    for (const [id, c] of Object.entries(calcs)) {
      const ins = c.inputs.map((i) => D[i] || {status: 'loading'});
      if (ins.some((g) => g.status === 'error')) D[id] = {status: 'error'};
      else if (ins.some((g) => g.status !== 'ok')) D[id] = {status: 'loading'};
      else { try { D[id] = {status: 'ok', data: c.fn(...ins.map((g) => g.data))}; } catch (e) { D[id] = {status: 'error'}; } }
    }
  };
  const all = () => { queued = false; recalc(); Object.keys(draws).forEach(run); };
  const later = () => { if (!queued) { queued = true; setTimeout(all, 0); } };
  return {
    data: (id) => D[id] || {status: 'loading'},
    draw: (name, fn) => { if (fn) { draws[name] = fn; later(); } else run(name); },
    calc: (id, def) => { calcs[id] = def; later(); },
    loader: () => {},
    setLink: (tab) => { try { history.replaceState(null, '', '#' + tab); } catch (e) { /* ignore */ } },
    set: (id, v) => { D[id] = v; later(); },
  };
})();

{
const C = (id, inputs, fn) => dash.calc(id, {inputs, fn});
C('c_open_issues', ['issues'], (x) => x.filter((r) => r.open === true).length);
C('c_open_high', ['issues'], (x) => x.filter((r) => r.open === true && r.severity === 'Cao').length);
C('c_issue_groups', ['issues'], (x) => ['Còn mở', 'Cần David chọn', 'Sửa một phần', 'Chờ G0/xưởng'].map((group) => ({group, count: x.filter((r) => r.open === true && r.group === group).length})));
C('c_open_prs', ['prs'], (x) => x.filter((r) => r.state !== 'Đã merge').length);
C('c_shop', ['work'], (x) => x.filter((r) => r.section === 'Chờ xưởng (B3)').length);
C('c_branches', ['branches'], (x) => x.length);

/* Repo snapshot files, read-only. */
const FILES = ['agtasks', 'branches', 'issues', 'milestones', 'prs', 'spec_history', 'spec_status', 'uat', 'work', 'doclinks'];
FILES.forEach((id) => {
  fetch('data/' + id + '.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((j) => { dash.set(id, {status: 'ok', data: Array.isArray(j) ? j : (j.rows || [])}); if (id === 'issues') dash.set('snap', {status: 'ok', data: j.meta || []}); })
    .catch(() => dash.set(id, {status: 'error'}));
});

/* Project data: starting rows in pm.json, newer copies in the database win. */
const PM = ['tasks', 'agents', 'rules', 'quota', 'sources', 'cleanup', 'phases', 'design'];
const base = {}; const over = {};
const pmPush = (c) => {
  if (!base[c]) return;
  const m = new Map(base[c].map((r) => [r.id, r]));
  Object.entries(over[c] || {}).forEach(([id, r]) => m.set(id, {...(m.get(id) || {}), ...r, id}));
  dash.set(c, {status: 'ok', data: Array.from(m.values())});
};
fetch('data/pm.json').then((r) => r.json()).then((j) => { PM.forEach((c) => { base[c] = j[c] || []; pmPush(c); }); dash.set('weekcfg', {status: 'ok', data: j.week || null}); })
  .catch(() => { PM.forEach((c) => dash.set(c, {status: 'error'})); dash.set('weekcfg', {status: 'ok', data: null}); });

const rowsOf = (snap) => snap.docs.map((d) => ({...d.data(), id: d.id}));
const watch = (db, path, onRows, onErr) => {
  try { return db.collection(path).onSnapshot((snap) => onRows(rowsOf(snap)), () => onErr && onErr()); }
  catch (e) { if (onErr) onErr(); return null; }
};
(async () => {
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
  if (!db) { ['feedback'].forEach((id) => dash.set(id, {status: 'error'})); return; }
  PM.forEach((c) => watch(db, 'data/pm/' + c, (rows) => { over[c] = Object.fromEntries(rows.map((r) => [r.id, r])); pmPush(c); }));
  let uid = null; try { uid = user ? await user.id() : null; } catch (e) { uid = null; }
  if (!uid) { ['feedback'].forEach((id) => dash.set(id, {status: 'error'})); return; }
  ['feedback'].forEach((c) => {
    const t = setTimeout(() => { if (dash.data(c).status === 'loading') dash.set(c, {status: 'error'}); }, 10000);
    watch(db, 'data/users/' + uid + '/' + c + '/items', (rows) => { clearTimeout(t); dash.set(c, {status: 'ok', data: rows}); }, () => { clearTimeout(t); dash.set(c, {status: 'error'}); });
  });
})();

/* Google Drive folder, read through the viewer's Google Drive connector. */
const KINDS = {'application/vnd.google-apps.document': 'Docs', 'application/vnd.google-apps.spreadsheet': 'Sheets', 'application/vnd.google-apps.presentation': 'Slides'};
const DRIVE_ARGS = {excludeContentSnippets: true, orderBy: 'modifiedTime desc', pageSize: 50, query: "'1Sooj6LBeZYOsc6I1RHLcUUOnr1XiCUda' in ancestors and trashed = false and mimeType contains 'vnd.google-apps' and mimeType != 'application/vnd.google-apps.folder'"};
const driveRows = (p) => ((p && p.files) || []).map((f) => ({id: f.id, title: f.title, kind: KINDS[f.mimeType] || f.mimeType, modified: f.modifiedTime, url: String(f.viewUrl || '').split('?')[0]}));
(async () => {
  const mcp = await claude.use('mcp');
  if (!mcp) { dash.set('drive_docs', {status: 'error'}); return; }
  try { const r = await mcp.callTool('Google Drive', 'search_files', DRIVE_ARGS); dash.set('drive_docs', {status: 'ok', data: driveRows(r.payload)}); }
  catch (e) { dash.set('drive_docs', {status: 'error', code: e && e.code}); return; }
  mcp.watchTool('Google Drive', 'search_files', DRIVE_ARGS, (ev) => {
    if (ev.type === 'data') dash.set('drive_docs', {status: 'ok', data: driveRows(ev.result.payload)});
  }, {refetchInterval: 600000});
})();
}
