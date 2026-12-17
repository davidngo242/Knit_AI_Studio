(() => {
const UID_PATH = (uid, c) => `data/users/${uid}/${c}/items`;
const SCAN_H = [9, 11, 13, 15, 17, 19];
const SCAN_M = 7;
const KD_START = Date.UTC(2026, 11, 6, 17, 0, 0);
const KD_WEEKS = 9;
const S = {tst: 'open', rul: '', ph: '', wk: '', pr: '', cl: '', 't-as': '', 't-ty': '', 't-s': '', 'u-s': '', 'd-s': '', 'h-s': '', 'l-s': '', 'l-ty': '', 'l-sev': '', lg: 'open', 'dl-s': '', dlg: '', view: null, task: null, sync: null};
const root = document.querySelector('.kd');
const $ = (sel, el) => (el || root).querySelector(sel);
const $$ = (sel, el) => Array.from((el || root).querySelectorAll(sel));
const vn = (iso) => { if (!iso) return ''; const w = when(iso); return w ? fmtW(w) : String(iso); };
const hm = (iso) => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('vi-VN', {timeZone: 'Asia/Saigon', hour: '2-digit', minute: '2-digit'}); };
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
const where = (k, v) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v));
const src = (e, ds, f, k, v) => { e.setAttribute('data-source', ds); e.setAttribute('data-field', f); e.setAttribute('data-where', where(k, v)); return e; };
const rows = (id) => { const g = dash.data(id); return g.status === 'ok' && Array.isArray(g.data) ? g.data : null; };
const statusMsg = (g) => g.status === 'loading' ? 'Đang tải…' : g.status === 'error' ? 'Không tải được nguồn này.' : 'Chưa có dữ liệu.';
const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
const stage = (s) => { const v = String(s || ''); if (/^Chờ quét/.test(v)) return 'Chờ quét'; if (/^Cần anh/.test(v)) return 'Cần anh xác nhận'; if (/^(Xong|Đã xong)/.test(v)) return 'Xong'; if (/(hủy|Không làm)/i.test(v)) return 'Anh hủy'; return 'Đã giao'; };
const tone = (s) => { const v = String(s || ''); if (/^(Xong|Đã merge|Đạt|Đã gỡ|Đã sửa|Đã gom|Đã xóa|Đang áp dụng|Đúng hạn|Sẵn sàng|Đang làm sớm)/.test(v)) return 'ok'; if (/^(Chặn|Cần anh)/.test(v)) return 'bad'; if (/^(Chờ|Giao|Đang|Đã giao|Nháp|Rủi ro|Làm tay|Đề xuất|Anh xóa)/.test(v)) return 'warn'; return ''; };
const pill = (v, cls) => mk('span', 'pill ' + (cls == null ? tone(v) : cls), v == null ? '' : v);
const btn = (label, act, id, cls) => { const b = mk('button', 'btn sm' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.setAttribute('data-act', act); if (id != null) b.setAttribute('data-id', id); return b; };
const linkTo = (label, url) => { const u = String(url || ''); if (u.startsWith('https://')) { const a = mk('a', '', label); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; } return mk('span', '', label); };
function body(tb, id, cols, fill) {
  tb.replaceChildren();
  const g = dash.data(id);
  const one = (t) => { const tr = mk('tr'); const td = mk('td', 'mute', t); td.colSpan = cols; tr.append(td); tb.append(tr); };
  if (g.status !== 'ok') { one(statusMsg(g)); return; }
  const n = fill(Array.isArray(g.data) ? g.data : []);
  if (!n) one('Không có mục nào khớp bộ lọc.');
}
const td = (tr, content, cls) => { const c = mk('td', cls || ''); if (content instanceof Node) c.append(content); else if (content != null) c.textContent = String(content); tr.append(c); return c; };
/* ---------- Luật xếp chung cho mọi tab (15/12) ----------
 1) Việc chặn tiến độ hoặc code lên đầu, tô đỏ: mức Cấp bách.
 2) Rồi tới mức quan trọng: Cấp bách, Cao, Thường. Việc đã xong xuống cuối.
 3) Cùng mức thì ngày giờ mới nhất trước. Mọi giờ theo giờ Việt Nam.
 Mức tính từ field có sẵn (status, priority, due, blocked, type, state, severity, ngày giờ).
 Field tùy chọn, dòng nào có thì dùng: urgent (true ép Cấp bách, false bỏ), updated (ISO hoặc dd/mm/yyyy hh:mm).
 pm.json có thể thêm object "week" để đổi dải Tuần này (xem WEEK_DEF). */
const DAY = 864e5;
const NOW = () => Date.now();
const VN_PARTS = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Saigon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
const vnParts = (t) => Object.fromEntries(VN_PARTS.formatToParts(new Date(t)).map((p) => [p.type, p.value]));
function when(v) {
  if (v == null || v === '') return null;
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { const t = Date.parse(s + 'T00:00:00+07:00'); return isNaN(t) ? null : {t, time: false}; }
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) { const t = Date.parse(s); return isNaN(t) ? null : {t, time: true}; }
  const m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?:,?\s+(\d{1,2})[:h](\d{2}))?/);
  if (!m) return null;
  const mk2 = (y) => Date.UTC(y, Number(m[2]) - 1, Number(m[1]), (m[4] ? Number(m[4]) : 0) - 7, m[5] ? Number(m[5]) : 0);
  const yNow = Number(vnParts(NOW()).year);
  let t = mk2(m[3] ? Number(m[3]) : yNow);
  if (!m[3] && t - NOW() > 60 * DAY) t = mk2(yNow - 1);
  return isNaN(t) ? null : {t, time: !!m[4]};
}
const fmtW = (w) => { if (!w) return ''; const p = vnParts(w.t); return p.day + '/' + p.month + (w.time ? ' ' + p.hour + ':' + p.minute : ''); };
const dur = (ms) => { const h = Math.floor(ms / 36e5); const d = Math.floor(h / 24); return d ? d + ' ngày ' + (h % 24) + ' giờ' : h ? h + ' giờ' : Math.max(1, Math.round(ms / 6e4)) + ' phút'; };
const LV = ['Cấp bách', 'Cao', 'Thường'];
const P = (done, urgent, lvl, w, why) => ({done: !!done, urgent: !done && !!urgent, lvl: done ? 3 : urgent ? 0 : Math.max(1, Math.min(2, lvl)), w: w || null, t: w ? w.t : -Infinity, why: done ? '' : (why || '')});
const cmpP = (a, b) => (a.p.done - b.p.done) || (a.p.lvl - b.p.lvl) || (b.p.t - a.p.t) || (a.i - b.i);
const ranked = (list, fn) => list.map((r, i) => ({r, i, p: fn(r)})).sort(cmpP);
const lvCell = (tr, p) => { const c = td(tr, '', 'c-lv'); c.append(p.done ? mk('span', 'lv lvx', 'Xong') : mk('span', 'lv lv' + p.lvl, LV[p.lvl])); if (p.urgent && p.why) c.title = p.why; return c; };
/* Gọn: mỗi ô một dòng, chữ dài thì cắt, bấm dòng mở popup xem đủ */
const one = (text, cls) => { const e = mk('span', 'one' + (cls ? ' ' + cls : ''), text == null ? '' : text); if (text) e.title = String(text); return e; };
const popRow = (tr, kind, i) => rowLink(tr, 'pop', kind + ':' + i);
const whenCell = (tr, p) => td(tr, p.w ? fmtW(p.w) : '—', 'c-when' + (p.w ? '' : ' mute'));
const mark = (tr, p) => { if (p.urgent) tr.classList.add('urg'); if (p.done) tr.classList.add('isdone'); return tr; };

/* Dải Tuần này: mặc định theo docs/g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md; pm.json "week" ghi đè từng field. */
const WEEK_DEF = {
  title: 'Tuần 2: phần mềm 15–18/12', lock: '2026-12-18T17:00:00+07:00', lock_label: 'T6 18/12 17:00',
  shop: 'Xưởng T7–CN 19–20/12', review: 'Họp duyệt G0 tối CN 20/12 hoặc sáng T2 21/12', until: '2026-12-21',
  source: 'docs/g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md',
  items: [{code: 'P1', task: 'T-w2-p1', name: 'Bộ ghi .DAT'}, {code: 'P2', task: 'T-w2-p2', name: 'Đọc .DAT, dat2png'}, {code: 'P3', task: 'T-w2-p3', name: 'Font pixel 12G'}, {code: 'P4', task: 'T-w2-p4', name: 'API ghi chữ bo cổ'}, {code: 'P5', task: 'T-w2-p5', name: 'Kiểm trước máy'}, {code: 'P6', task: 'T-w2-p6', name: 'Bộ file buổi xưởng'}]
};
const weekCfg = () => { const g = dash.data('weekcfg'); const o = g.status === 'ok' && g.data && typeof g.data === 'object' ? g.data : {}; return {...WEEK_DEF, ...o, items: Array.isArray(o.items) && o.items.length ? o.items : WEEK_DEF.items}; };
const weekLock = () => { const w = when(weekCfg().lock); return w ? w.t : null; };

/* Mức từng loại dữ liệu */
const AIS = ['Claude', 'Antigravity'];
function pTask(t) {
  const done = isDone(t); const why = [];
  const due = when(t.due); const left = due ? due.t + DAY - NOW() : Infinity; const lock = weekLock();
  if (!done) {
    if (t.urgent === true) why.push('Đánh dấu gấp');
    if (t.blocked === true || t.blocked === 'true') why.push('Bị chặn');
    if (t.type === 'Điểm nghẽn') why.push('Điểm nghẽn');
    if (AIS.includes(t.assignee) && t.status === 'Chờ duyệt') why.push('Chờ anh duyệt');
    if (left < 0) why.push('Quá hạn ' + fmtW(due));
    else if (left < 2 * DAY) why.push('Hạn ' + fmtW(due));
    else if (t.priority === 'Cao' && due && lock && due.t <= lock) why.push('Cần trước khóa bản');
  }
  const lvl = t.priority === 'Cao' || (AIS.includes(t.assignee) && !done) ? 1 : 2;
  return P(done, t.urgent !== false && why.length > 0, lvl, when(t.updated) || when(t.created), why.join(' · '));
}
const agDone = (r) => { const s = String(r.status || ''); if (/^(Giao|Chờ|Đang|Nháp|Làm)/i.test(s)) return false; return /xong|không làm|^bỏ/i.test(s); };
const agTask = (r) => (tasks() || []).find((t) => t.ref === r.id || String(t.title || '').startsWith(r.id + ':')) || null;
const prOf = (n) => (rows('prs') || []).find((x) => String(x.number) === String(n)) || null;
const prWhen = (s) => { let best = null; String(s || '').replace(/PR\s*#?(\d+)/gi, (m, n) => { const p = prOf(n); const w = p ? when(p.updated) : null; if (w && (!best || w.t > best.t)) best = w; return m; }); return best; };
function pAg(r) {
  const done = agDone(r); const tk = agTask(r); const pt = tk ? pTask(tk) : null; const why = [];
  if (!done) {
    if (r.urgent === true) why.push('Đánh dấu gấp');
    const txt = r.what + ' ' + r.status;
    if (/chặn buổi xưởng/i.test(txt)) why.push('Chặn buổi xưởng'); else if (/chặn/i.test(txt)) why.push('Chặn tiến độ');
    if (pt && pt.urgent) pt.why.split(' · ').forEach((x) => { if (x && !why.includes(x)) why.push(x); });
  }
  return P(done, r.urgent !== false && why.length > 0, 1, when(r.updated) || (pt && pt.w) || prWhen(r.status), why.join(' · '));
}
const agCardsFor = (id) => (rows('agtasks') || []).filter((c) => !agDone(c) && new RegExp('\\b' + id + '\\b').test(c.what));
function pIss(r) {
  const done = r.open !== true && r.open !== 'true'; const why = [];
  if (!done) {
    if (r.urgent === true) why.push('Đánh dấu gấp');
    agCardsFor(r.id).forEach((c) => { if (pAg(c).urgent) why.push('Chặn qua phiếu ' + c.id); });
  }
  const lvl = r.severity === 'Cao' || r.group === 'Cần David chọn' ? 1 : 2;
  return P(done, r.urgent !== false && why.length > 0, lvl, when(r.updated) || when(r.when), why.join(' · '));
}
function pPr(r) { const done = r.state === 'Đã merge' || r.state === 'Đã đóng'; const open = r.state === 'Đang mở'; return P(done, open || r.urgent === true, 1, when(r.updated), open ? 'PR chờ duyệt, merge' : ''); }
function pWork(r) {
  const s = String(r.status || ''); const done = /^(Xong|Đạt|Đã xong|Đã sửa)/.test(s); const why = [];
  if (!done) {
    if (r.urgent === true) why.push('Đánh dấu gấp');
    if (/^Chặn/.test(s) || /\bchặn\b/i.test(r.item)) why.push('Chặn tiến độ');
    if (/cần trước|hạn chót/i.test(r.item)) why.push('Có hạn chót');
  }
  return P(done, r.urgent !== false && why.length > 0, String(r.section).includes('B2') ? 1 : 2, when(r.updated), why.join(' · '));
}
const byTime = (f) => (a, b) => { const x = when(a[f]), y = when(b[f]); return (y ? y.t : -Infinity) - (x ? x.t : -Infinity) || 0; };

/* Mọi việc đang chặn tiến độ, gộp từ các nguồn (bỏ trùng phiếu đã có việc cùng mã) */
function urgentAll() {
  const out = [];
  (tasks() || []).forEach((t) => { const p = pTask(t); if (p.urgent) out.push({k: 'task', src: 'Công việc', id: t.id, title: t.title, who: t.assignee, p}); });
  const taskRefs = new Set(out.map((x) => String((task$(x.id) || {}).ref || '')));
  (rows('agtasks') || []).forEach((r, j) => { const p = pAg(r); if (p.urgent && !taskRefs.has(r.id)) out.push({k: 'ag', src: 'Phiếu Antigravity', id: 'ag:' + j, title: r.id + ': ' + r.what, who: 'Antigravity', p}); });
  (rows('prs') || []).forEach((r) => { const p = pPr(r); if (p.urgent) out.push({k: 'pr', src: 'Pull request', id: 'pr:' + (rows('prs') || []).indexOf(r), title: '#' + r.number + ' ' + r.title, url: r.url, p}); });
  (rows('issues') || []).forEach((r) => { const p = pIss(r); if (p.urgent && (r.urgent === true || !agCardsFor(r.id).length)) out.push({k: 'iss', src: 'Issue', id: r.id, title: r.id + ': ' + r.title, p}); });
  return out.map((x, i) => ({...x, i})).sort(cmpP);
}

let uid = null;
async function api() { const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!uid) uid = await user.id(); return db; }

dash.draw('week', (el) => {
  const wk = Math.floor((Date.now() - KD_START) / (7 * 864e5)) + 1;
  el.replaceChildren();
  el.append(mk('span', '', wk < 1 ? 'Chưa tới tuần 1' : wk <= 8 ? 'Tuần ' + wk + ' trên 8' : 'Đã qua tuần 8'));
  const bar = mk('div', 'wkbar'); const i = mk('i'); i.style.width = Math.max(0, Math.min(100, Math.round(wk / 8 * 100))) + '%'; bar.append(i); el.append(bar);
});

const sevRank = {'Cao': 0, 'Trung bình': 1, 'Nghi vấn': 2, 'Thấp': 3};
const sevCls = {'Cao': 'bad', 'Trung bình': 'warn'};
/* ---------- Việc (công việc) ---------- */
const TS = ['Cần làm', 'Đang làm', 'Chờ duyệt', 'Hoàn thành', 'Đã hủy'];
const AI = ['Claude', 'Antigravity'];
const isDone = (t) => t.status === 'Hoàn thành' || t.status === 'Đã hủy';
const TC = {'Cần làm': 't-todo', 'Đang làm': 't-doing', 'Chờ duyệt': 't-review', 'Hoàn thành': 't-done', 'Đã hủy': 't-off'};
const PR_RANK = {'Cao': 0, 'Trung bình': 1, 'Thấp': 2};
const tasks = () => rows('tasks');
const openTasks = () => (tasks() || []).filter((t) => !isDone(t));
const task$ = (id) => (tasks() || []).find((t) => t.id === id) || null;
const nowIso = () => new Date().toISOString();
const dueTxt = (d) => { if (!d) return ''; const w = when(d); return w ? fmtW(w) : String(d); };
let toastT = null;
function toast(msg, bad) {
  let t = $('.toast'); if (!t) { t = mk('div', 'toast'); t.setAttribute('role', 'status'); root.append(t); }
  t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'toast'; }, bad ? 7000 : 3500);
}
async function saveTask(row) {
  const {id, ...rest} = row;
  try { const db = await api(); await db.doc('data/pm/tasks/' + id).set({...rest, updated: nowIso()}); return true; }
  catch (e) { return false; }
}
const patchTask = async (id, patch) => { const t = task$(id); if (!t) return false; return saveTask({...t, ...patch}); };
const newId = () => 'T' + Date.now().toString(36);

dash.draw('nb-tasks', (el) => { const r = tasks(); el.textContent = r ? String(r.filter((t) => !isDone(t)).length) : '—'; });
const cnt = (name, fn) => dash.draw(name, (el) => { const r = tasks(); el.textContent = r ? String(r.filter(fn).length) : '—'; });
cnt('k-david', (t) => !isDone(t) && t.assignee === 'David');
cnt('k-doing', (t) => t.status === 'Đang làm');
cnt('k-block', (t) => !isDone(t) && t.type === 'Điểm nghẽn');
const oneNum = (name, id) => dash.draw(name, (el) => { const g = dash.data(id); el.textContent = g.status === 'ok' && g.data != null ? String(g.data) : '—'; el.classList.toggle('dash-skeleton', g.status === 'loading'); });
[['nb-issues', 'c_open_issues'], ['nb-pr', 'c_open_prs'], ['k-open', 'c_open_issues'], ['k-pr', 'c_open_prs'], ['k-shop', 'c_shop'], ['k-pr2', 'c_open_prs'], ['k-br', 'c_branches']].forEach(([n, i]) => oneNum(n, i));
dash.draw('k-test', (el) => { const r = rows('milestones'); const v = r && r[0] ? r[0].pytest_pass : null; el.textContent = v == null ? '—' : String(v); });
dash.draw('k-test-when', (el) => { const r = rows('milestones'); el.textContent = r && r[0] ? 'Mốc ' + r[0].version : '—'; });

const taskMatch = (t) => {
  const st = S.tst;
  if (st === 'open' ? isDone(t) : st && st !== 'all' && t.status !== st) return false;
  if (S['t-as'] && t.assignee !== S['t-as']) return false;
  if (S['t-ty'] && t.type !== S['t-ty']) return false;
  const q = S['t-s'].toLowerCase(); return !q || [t.id, t.title, t.detail, t.ref, t.result].join(' ').toLowerCase().includes(q);
};
dash.draw('t-stats', (el) => {
  const g = dash.data('tasks'); el.replaceChildren();
  if (g.status !== 'ok') { el.append(mk('div', 'empty', statusMsg(g))); return; }
  const all = g.data;
  const defs = [['open', 'Đang mở', (t) => !isDone(t), 'main'], ['Cần làm', 'Cần làm', (t) => t.status === 'Cần làm', 'g-warn'], ['Đang làm', 'Đang làm', (t) => t.status === 'Đang làm', 'g-part'], ['Chờ duyệt', 'Chờ duyệt', (t) => t.status === 'Chờ duyệt', 'g-bad'], ['Hoàn thành', 'Hoàn thành', (t) => t.status === 'Hoàn thành', 'g-ok'], ['all', 'Tất cả', () => true, '']];
  defs.forEach(([v, label, fn, cls]) => {
    const b = mk('button', 'istat ' + cls); b.type = 'button'; b.setAttribute('data-v', v); b.setAttribute('aria-pressed', S.tst === v ? 'true' : 'false');
    b.append(mk('b', '', all.filter(fn).length), mk('span', '', label)); el.append(b);
  });
});
function statusSel(t) {
  const s = mk('select', 'tsel ' + (TC[t.status] || '')); s.setAttribute('data-tsel', t.id); s.setAttribute('aria-label', 'Trạng thái ' + t.id);
  TS.forEach((v) => { const o = mk('option', '', v); if (v === t.status) o.selected = true; s.append(o); });
  return s;
}
function sentBadge(t) {
  if (!AI.includes(t.assignee) || isDone(t)) return null;
  if (t.sent_at) return mk('span', 'sub2 ok', 'Đã gửi ' + vn(t.sent_at));
  const b = btn('Gửi lại', 'resend', t.id, 'dng'); const w = mk('span', 'sub2 bad', 'Chưa gửi tới ' + t.assignee + ' · '); w.append(b); return w;
}
const sortTasks = (a, b) => cmpP({p: pTask(a), i: 0}, {p: pTask(b), i: 0});
function taskRow(t, full) {
  const p = pTask(t);
  const tr = mark(rowLink(mk('tr'), 'edit-task', t.id), p);
  td(tr, t.id.replace(/^T-/, ''), 'c-id');
  const c = mk('div', 'ln'); c.append(src(one(t.title, 'ttl'), 'tasks', 'title', 'id', t.id));
  if (full && AI.includes(t.assignee) && !isDone(t) && !t.sent_at) { const d = mk('span', 'dot bad'); d.title = 'Chưa gửi tới ' + t.assignee + '. Mở việc để gửi lại.'; c.append(d); }
  td(tr, c, 'c-title');
  lvCell(tr, p);
  if (full) { td(tr, t.assignee); td(tr, dueTxt(t.due), (p.urgent && /Hạn|Quá hạn/.test(p.why)) ? 'c-due bad' : 'c-due'); whenCell(tr, p); const st = td(tr, ''); st.append(statusSel(t)); }
  return tr;
}
dash.draw('tasks', (tb) => body(tb, 'tasks', 7, (all) => {
  const list = all.filter(taskMatch).sort(sortTasks);
  list.forEach((t) => tb.append(taskRow(t, true)));
  return list.length;
}));
dash.draw('t-n', (el) => { const r = tasks(); el.textContent = r ? r.filter(taskMatch).length + ' trên ' + r.length + ' việc' : '—'; });
dash.draw('mine-n', (el) => { const r = tasks(); el.textContent = r ? String(r.filter((t) => !isDone(t) && t.assignee === 'David').length) : '—'; });
dash.draw('mine', (tb) => body(tb, 'tasks', 6, (all) => {
  const list = ranked(all.filter((t) => !isDone(t) && t.assignee === 'David'), pTask);
  list.forEach(({r: t, p}) => {
    const tr = mark(rowLink(mk('tr'), 'edit-task', t.id), p);
    td(tr, t.id.replace(/^T-/, ''), 'c-id');
    td(tr, one(t.title, 'ttl'), 'c-title');
    lvCell(tr, p); td(tr, dueTxt(t.due), 'c-due'); whenCell(tr, p);
    const a = mk('td', 'c-act');
    if (t.type === 'Quyết định') { a.append(btn('Duyệt', 'decide-ok', t.id), btn('Không', 'decide-no', t.id, 'dng')); }
    else a.append(btn('Xong', 'task-done', t.id));
    tr.append(a); tb.append(tr);
  });
  if (!list.length) { const tr = mk('tr'); const c = td(tr, 'Không còn việc nào chờ David.', 'mute'); c.colSpan = 6; tb.append(tr); return 1; }
  return list.length;
}));

/* ---------- Tổng quan: việc chặn tiến độ, code ---------- */
const URG_ACT = {task: 'edit-task', iss: 'view-iss'};
dash.draw('urgent', (tb) => {
  tb.replaceChildren();
  const need = ['tasks', 'agtasks', 'prs', 'issues'].map((x) => dash.data(x));
  if (need.some((g) => g.status === 'loading')) { const tr = mk('tr'); const c = td(tr, 'Đang tải…', 'mute'); c.colSpan = 4; tb.append(tr); return; }
  const list = urgentAll();
  list.forEach((x) => {
    const tr = mark(mk('tr'), x.p);
    rowLink(tr, URG_ACT[x.k] || 'pop', x.id).classList.add('urg');
    td(tr, one(x.title, 'ttl'), 'c-title');
    td(tr, one(x.p.why), 'c-why');
    td(tr, x.who || '', 'c-who mute');
    whenCell(tr, x.p); tb.append(tr);
  });
  if (!list.length) { const tr = mk('tr'); const c = td(tr, 'Không có việc nào đang chặn tiến độ.', 'mute'); c.colSpan = 4; tb.append(tr); }
});
dash.draw('urgent-n', (el) => { el.textContent = urgentAll().length + ' việc'; });
const uCount = (el, n) => { el.textContent = String(n); el.hidden = !n; };
dash.draw('nb-ov', (el) => { const n = urgentAll().length; el.textContent = String(n); el.title = n + ' việc chặn tiến độ'; });
dash.draw('u-tasks', (el) => uCount(el, (tasks() || []).filter((t) => pTask(t).urgent).length));
dash.draw('u-issues', (el) => uCount(el, (rows('issues') || []).filter((r) => pIss(r).urgent).length));
dash.draw('u-code', (el) => uCount(el, (rows('agtasks') || []).filter((r) => pAg(r).urgent).length + (rows('prs') || []).filter((r) => pPr(r).urgent).length));
dash.draw('u-plan', (el) => uCount(el, (rows('work') || []).filter((r) => pWork(r).urgent).length));
dash.draw('k-urg', (el) => { el.textContent = String(urgentAll().length); });

/* ---------- Dải Tuần này ---------- */
const prMatch = (title, code) => !/P\d\s*[–-]\s*P\d/.test(title) && new RegExp('(^|[^A-Za-z0-9])' + code + '([^0-9A-Za-z–-]|$)').test(title);
function pState(it) {
  const task = task$(it.task) || (tasks() || []).find((t) => t.ref === it.code) || null;
  if (task && isDone(task)) return {cls: 'ok', label: 'Xong', short: 'Xong', task};
  const prs = (rows('prs') || []).filter((p) => prMatch(String(p.title), it.code));
  const open = prs.find((p) => p.state !== 'Đã merge');
  const due = task && task.due ? ' · hạn ' + dueTxt(task.due) : '';
  if (open) return {cls: 'bad', label: 'PR #' + open.number + ' chờ duyệt' + due, short: 'PR #' + open.number + ' chờ duyệt', task};
  const merged = prs.filter((p) => p.state === 'Đã merge').sort(byTime('updated'))[0];
  if (merged) return {cls: 'warn', label: 'Có PR #' + merged.number + ', làm tiếp' + due, short: 'PR #' + merged.number + (task && task.due ? ' · ' + dueTxt(task.due) : ''), task};
  if (!task) return {cls: '', label: 'Chưa có việc trong bảng', task};
  const p = pTask(task);
  return {cls: task.status === 'Đang làm' ? 'warn' : p.urgent ? 'bad' : '', label: task.status + due, short: task.status + (task.due ? ' · ' + dueTxt(task.due) : ''), task};
}
const waitList = () => { const W = weekCfg(); const until = when(W.until); const mine = ranked((tasks() || []).filter((t) => !isDone(t) && t.assignee === 'David'), pTask); const soon = mine.filter((x) => when(x.r.due) && (!until || when(x.r.due).t <= until.t)).length; return {mine, soon}; };
dash.draw('weekstrip', (el) => {
  const W = weekCfg(); el.replaceChildren();
  const h = mk('div', 'wk-h'); h.append(mk('b', 'wk-t', W.title));
  const lock = when(W.lock); const left = lock ? lock.t - NOW() : NaN;
  if (lock) h.append(mk('span', 'wk-lock ' + (left < 0 ? '' : left < DAY ? 'bad' : 'warn'), left < 0 ? 'Đã khóa bản' : 'Khóa bản còn ' + dur(left)));
  const sub = mk('span', 'wk-m', W.shop || ''); sub.title = [W.lock_label ? 'Khóa bản ' + W.lock_label : '', W.shop, W.review].filter(Boolean).join(' · '); h.append(sub);
  el.append(h);
  if (dash.data('tasks').status !== 'ok') { el.append(mk('div', 'mute', statusMsg(dash.data('tasks')))); return; }
  const ps = mk('div', 'wk-ps');
  W.items.forEach((it) => {
    const st = pState(it); const b = mk('button', 'wk-p ' + st.cls); b.type = 'button';
    if (st.task) { b.setAttribute('data-act', 'edit-task'); b.setAttribute('data-id', st.task.id); }
    b.title = it.code + ' ' + it.name + ': ' + st.label;
    const top = mk('span', 'wk-pt'); top.append(mk('b', '', it.code), mk('span', 'nm', it.name)); b.append(top, mk('small', '', st.short || st.label)); ps.append(b);
  });
  el.append(ps);
  const row = mk('div', 'wk-row');
  const nU = urgentAll().length;
  const ub = mk('button', 'wk-u' + (nU ? ' bad' : '')); ub.type = 'button'; ub.setAttribute('data-go', 'overview'); ub.setAttribute('data-jump', 'urgent');
  ub.append(mk('b', '', String(nU)), mk('span', '', 'chặn tiến độ')); row.append(ub);
  const wl = waitList();
  const wb = mk('button', 'wk-u wait'); wb.type = 'button'; wb.setAttribute('data-act', 'pop'); wb.setAttribute('data-id', 'wait:0');
  wb.append(mk('b', '', String(wl.mine.length)), mk('span', '', 'chờ anh' + (wl.soon ? ', ' + wl.soon + ' trong tuần' : ''))); row.append(wb);
  el.append(row);
});

/* ---------- Gửi Claude: ghi bình luận đánh thức phiên Claude gắn với trang ---------- */
function taskPrompt(t) {
  const who = t.assignee === 'Antigravity' ? 'Antigravity (Claude soạn phiếu docs/tasks/ theo START.md rồi giao; không tự sửa thay Antigravity)' : 'Claude';
  return [
    '[Dash Knit] Việc mới ' + t.id + ' giao cho ' + who + '.',
    'Tên: ' + t.title, t.detail ? 'Mô tả: ' + t.detail : '', t.ref ? 'Liên quan: ' + t.ref : '',
    'Loại: ' + t.type + ' · Ưu tiên: ' + t.priority + (t.due ? ' · Hạn: ' + t.due : ''),
    'Quy trình: khi nhận, ghi data/pm/tasks/' + t.id + ' status "Đang làm" (db_write, giữ nguyên các field khác); xong thì status "Hoàn thành" kèm result ngắn, cần David quyết thì "Chờ duyệt". Chỉ làm việc này, báo kết quả cho David.'
  ].filter(Boolean).join('\n').slice(0, 3800);
}
async function pushClaude(anchorEl, text) {
  const cm = await claude.use('comments'); if (!cm) throw new Error('trang chưa có quyền bình luận');
  const can = await cm.canSendToClaude(); if (can !== 'available') throw new Error('chưa có phiên Claude nhận việc (' + can + ')');
  let anchor; try { anchor = await cm.anchorFor(anchorEl); } catch (e) { anchor = await cm.anchorFor(document.querySelector('[data-sync]') || root); }
  await cm.sendToClaude({anchor, text});
}
async function sendTask(t, anchorEl) {
  try { await pushClaude(anchorEl, taskPrompt(t)); await patchTask(t.id, {sent_at: nowIso()}); return {ok: true}; }
  catch (e) { return {ok: false, msg: errText(e) || (e && e.message) || 'lỗi không rõ'}; }
}
function errText(err) {
  if (!err) return '';
  const r = err.result, parts = [];
  if (r && Array.isArray(r.content)) r.content.forEach((c) => { if (c && c.type === 'text' && c.text) parts.push(String(c.text)); });
  const t = (parts.join(' ') || String(err.message || '')).replace(/\s+/g, ' ').trim();
  return t.length > 200 ? t.slice(0, 200) + '…' : t;
}

/* ---------- Đồng bộ dữ liệu: gửi thẳng cho Claude, không ghi log ---------- */
dash.draw('sync-st', (el) => {
  el.className = 'syncst'; el.replaceChildren();
  const snap = dash.data('snap'); const m = snap.status === 'ok' ? snap.data : [];
  const main = (m.find((x) => x.label === 'main') || {}).value, at = (m.find((x) => x.label === 'Chụp lúc') || {}).value;
  let msg = (at || main) ? 'Dữ liệu: ' + (at ? vn(at) : '') + (main ? ' · main ' + main : '') : 'Chưa rõ thời điểm chụp dữ liệu';
  const s = S.sync;
  if (s && s.st === 'busy') msg = 'Đang gửi cho Claude…';
  else if (s && s.st === 'ok') { el.classList.add('ok'); msg = 'Đã gửi Claude lúc ' + hm(s.at) + ' · cập nhật xong sau 1-2 phút, tải lại trang để thấy số mới'; }
  else if (s && s.st === 'err') { el.classList.add('bad'); msg = 'Gửi không được: ' + s.msg; }
  el.textContent = msg;
});
async function syncNow(b) {
  if (S.sync && S.sync.st === 'busy') return;
  b.disabled = true; S.sync = {st: 'busy'}; dash.draw('sync-st');
  const at = nowIso();
  try {
    await pushClaude(b, 'Đồng bộ Dash Knit ngay (David bấm nút lúc ' + hm(at) + '). Làm theo /mnt/project-files/dash-knit/dong-bo-runbook.md: quét main, publish data/*.json (không đụng giao diện), báo 1 dòng.');
    S.sync = {st: 'ok', at};
  } catch (e) { S.sync = {st: 'err', msg: errText(e) || (e && e.message) || 'lỗi không rõ'}; }
  b.disabled = false; dash.draw('sync-st');
}

/* ---------- Duyệt tài liệu cần xóa (cột Anh chọn ở tab Tài liệu) ---------- */
const fbRows = () => rows('feedback') || [];
const fbOf = (key) => fbRows().find((r) => r.id === key) || null;
async function fbSave(key, label, patch) {
  if (!/^[a-z0-9]+$/.test(key)) return false;
  const cur = fbOf(key) || {};
  const row = {choice: cur.choice || '', note: cur.note || '', label: String(label || key).slice(0, 200), ...patch, at: nowIso()};
  try { const db = await api(); await db.doc(`${UID_PATH(uid, 'feedback')}/${key}`).set(row); return true; } catch (e) { return false; }
}
function fbCell(key) {
  const f = fbOf(key); const wrap = mk('span');
  if (f && f.choice) { wrap.append(pill(f.choice, f.choice === 'Duyệt' ? 'ok' : 'bad')); wrap.append(mk('span', 'sub2', 'Lưu ' + vn(f.at))); }
  return wrap;
}
function fbActs(key, label) {
  const f = fbOf(key) || {}; const c = mk('td', 'c-act');
  const y = btn('Duyệt', 'fb', key); y.setAttribute('data-v', 'Duyệt'); y.setAttribute('data-label', label); y.setAttribute('aria-pressed', f.choice === 'Duyệt' ? 'true' : 'false');
  const n = btn('Không', 'fb', key); n.setAttribute('data-v', 'Không'); n.setAttribute('data-label', label); n.setAttribute('aria-pressed', f.choice === 'Không' ? 'true' : 'false');
  c.append(y, n); return c;
}

/* ---------- Nhóm: người và agent ---------- */
const AGENT_AS = {'Anh David': 'David', 'Claude Duet': 'Claude', 'Antigravity': 'Antigravity', 'Xưởng, thợ máy': 'Thợ máy xưởng', 'Thao (khách)': 'Thao'};
dash.draw('agents', (tb) => body(tb, 'agents', 4, (all) => {
  const openOf = (r) => { const as = AGENT_AS[r.name]; return as && tasks() ? ranked(openTasks().filter((t) => t.assignee === as), pTask) : null; };
  const score = (r) => { const o = openOf(r) || []; return [o.filter((x) => x.p.urgent).length, o.length]; };
  const list = all.slice().sort(byOrder).sort((a, b) => { const x = score(a), y = score(b); return (y[0] - x[0]) || (y[1] - x[1]); });
  list.forEach((r) => {
    const tr = popRow(mk('tr'), 'agent', all.indexOf(r)); td(tr, src(mk('span', 'ttl', r.name), 'agents', 'name', 'id', r.id)); td(tr, one(r.role)); td(tr, one(r.channel, 'mute'));
    const o = openOf(r);
    if (o) { const nu = o.filter((x) => x.p.urgent).length; if (nu) tr.classList.add('urg'); const c = mk('span', 'ln'); c.append(mk('b', '', o.length + ' việc')); if (nu) c.append(mk('span', 'lv lv0', nu + ' cấp bách')); td(tr, c); }
    else td(tr, one(r.doing || '', 'mute'));
    tb.append(tr);
  });
  return list.length;
}));
dash.draw('rules', (tb) => body(tb, 'rules', 4, (all) => {
  const list = all.slice().sort(byOrder).sort(byTime('since')).sort((a, b) => (a.status !== 'Đang áp dụng') - (b.status !== 'Đang áp dụng')).filter((r) => !S.rul || (S.rul === 'khac' ? r.status !== 'Đang áp dụng' : r.status === S.rul));
  list.forEach((r) => { const tr = popRow(mk('tr'), 'rule', all.indexOf(r)); td(tr, src(one(r.rule), 'rules', 'rule', 'id', r.id), 'c-title'); td(tr, one(r.scope, 'mute')); td(tr, r.since, 'c-when'); const s = td(tr, ''); s.append(pill(r.status)); tb.append(tr); });
  return list.length;
}));
dash.draw('quota', (tb) => body(tb, 'quota', 4, (all) => {
  const list = all.slice().sort(byOrder).sort(byTime('read_at'));
  list.forEach((r) => { const tr = mk('tr'); td(tr, r.name, 'ttl'); td(tr, src(one(r.value), 'quota', 'value', 'id', r.id)); td(tr, r.read_at, 'c-when'); td(tr, one(r.note, 'mute')); tb.append(tr); });
  return list.length;
}));

dash.draw('feed', (ul) => {
  const g = dash.data('prs'); ul.replaceChildren();
  if (g.status !== 'ok') { ul.append(mk('li', 'meta', statusMsg(g))); return; }
  g.data.slice().sort((a, b) => String(b.updated).localeCompare(String(a.updated))).slice(0, 6).forEach((r) => {
    const li = mk('li'); li.append(pill(r.state));
    const t = mk('span', 't'); t.append(linkTo('#' + r.number + ' ' + r.title, r.url)); src(t, 'prs', 'title', 'number', r.number);
    const m = mk('div', 'meta'); m.append(mk('span', '', vn(r.updated)), mk('span', '', r.branch || ''));
    li.append(t, m); ul.append(li);
  });
});
/* ---------- Kế hoạch ---------- */
dash.draw('grows', (el) => {
  el.replaceChildren(); const r = rows('phases');
  if (!r) { el.append(mk('div', 'empty', statusMsg(dash.data('phases')))); return; }
  r.slice().sort(byOrder).forEach((p) => {
    const g = mk('div', 'grow'); const l = mk('span', 'glabel', p.name); l.append(mk('small', '', p.sub)); g.append(l);
    const bar = (col, label, tn) => { const b = mk('span', 'gb ' + (tn || 'plan'), label); b.style.gridColumn = String(Number(col) + 1); b.style.gridRow = '1'; return b; };
    if (p.col2) g.append(bar(p.col2, p.label2, p.tone2));
    g.append(bar(p.col, p.label, p.tone)); el.append(g);
  });
});
dash.draw('today', (el) => {
  const f = (Date.now() - KD_START) / (KD_WEEKS * 7 * 864e5); el.replaceChildren();
  if (f < 0 || f > 1) return;
  const i = mk('i'); i.style.left = (f * 100).toFixed(2) + '%'; const e = mk('em', '', 'Hôm nay'); e.style.left = (f * 100).toFixed(2) + '%'; el.append(i, e);
});
dash.draw('phases', (tb) => body(tb, 'phases', 5, (all) => {
  const phR = (p) => /^(Đang|Chờ)/.test(p.status) ? 0 : p.status === 'Chưa tới' ? 1 : 2;
  const list = all.slice().sort(byOrder).sort((a, b) => phR(a) - phR(b)).filter((p) => !S.ph || (S.ph === 'later' ? p.status === 'Chưa tới' : p.status !== 'Chưa tới'));
  list.forEach((p) => { const tr = popRow(mk('tr'), 'phase', all.indexOf(p)); if (phR(p) === 0) tr.classList.add('cur'); td(tr, p.name, 'ttl nowrap'); td(tr, one(p.content), 'c-title'); td(tr, p.planned, 'nowrap'); td(tr, src(one(p.actual || '', 'mute'), 'phases', 'actual', 'id', p.id)); const s = td(tr, ''); s.append(pill(p.status)); tb.append(tr); });
  return list.length;
}));

dash.draw('work', (tb) => body(tb, 'work', 6, (all) => {
  const list = ranked(all.filter((r) => !S.wk || String(r.section).includes(S.wk)), pWork);
  list.forEach(({r, p}) => { const tr = mark(popRow(mk('tr'), 'work', all.indexOf(r)), p); const s = td(tr, ''); const sec = String(r.section || ''); s.append(pill(sec.includes('B3') ? 'Chờ xưởng' : 'Đang làm', sec.includes('B3') ? 'warn' : 'ok')); td(tr, src(one(r.item, 'ttl'), 'work', 'item', 'item', r.item), 'c-title'); lvCell(tr, p); td(tr, one(r.who, 'mute')); const st = td(tr, ''); st.append(cutPill(r.status)); whenCell(tr, p); tb.append(tr); });
  return list.length;
}));

/* ---------- Giao diện, Source code ---------- */
dash.draw('design', (tb) => body(tb, 'design', 3, (all) => { const list = all.slice().sort(byOrder).sort((a, b) => (/^Đã/.test(a.status)) - (/^Đã/.test(b.status))); list.forEach((r) => { const tr = popRow(mk('tr'), 'design', all.indexOf(r)); td(tr, src(one(r.gap), 'design', 'gap', 'id', r.id), 'c-title'); const s = td(tr, ''); s.append(pill(r.status)); td(tr, one(r.source, 'mute')); tb.append(tr); }); return list.length; }));
const agTable = (name, pred, key) => dash.draw(name, (tb) => body(tb, 'agtasks', 5, (all) => {
  const q = key ? S[key].toLowerCase() : '';
  const list = ranked(all.filter((r) => pred(r) && (!q || (r.id + ' ' + r.what + ' ' + r.status).toLowerCase().includes(q))), pAg);
  list.forEach(({r, p}) => { const tr = mark(popRow(mk('tr'), 'ag', all.indexOf(r)), p); td(tr, r.id, 'c-id'); td(tr, src(one(r.what, 'ttl'), 'agtasks', 'what', 'id', r.id), 'c-title'); lvCell(tr, p); const s = td(tr, ''); s.append(cutPill(p.done ? 'Xong' : r.status, p.done ? 'ok' : p.urgent ? 'bad' : 'warn')); whenCell(tr, p); tb.append(tr); });
  return list.length;
}));
agTable('ag', () => true, 'u-s');
dash.draw('prs', (tb) => body(tb, 'prs', 5, (all) => {
  const list = ranked(all.filter((r) => !S.pr || (S.pr === 'merged' ? r.state === 'Đã merge' : r.state !== 'Đã merge')), pPr);
  list.forEach(({r, p}) => { const tr = mark(popRow(mk('tr'), 'pr', all.indexOf(r)), p); td(tr, '#' + r.number, 'c-id'); td(tr, src(one(r.title, 'ttl'), 'prs', 'title', 'number', r.number), 'c-title'); td(tr, one(r.branch, 'mute')); const s = td(tr, ''); s.append(pill(r.state, p.urgent ? 'bad' : null)); whenCell(tr, p); tb.append(tr); });
  return list.length;
}));
const rowLink = (tr, act, id) => { tr.className = 'rowlink'; tr.setAttribute('data-act', act); tr.setAttribute('data-id', id); tr.tabIndex = 0; return tr; };
dash.draw('miles', (tb) => body(tb, 'milestones', 6, (all) => { all.slice().sort(byTime('when')).forEach((r) => { const tr = rowLink(mk('tr'), 'view-ms', r.version); td(tr, r.version, 'ttl'); td(tr, r.kind, 'mute'); td(tr, r.when); td(tr, src(one(r.content), 'milestones', 'content', 'version', r.version), 'c-title'); td(tr, r.pytest_pass == null ? '' : String(r.pytest_pass)); const s2 = td(tr, ''); s2.append(pill(r.status)); tb.append(tr); }); return all.length; }));
dash.draw('spec-ver', (el) => { const r = rows('spec_history'); el.textContent = r && r[0] ? 'Spec bản ' + r[0].version + ', ' + r[0].when : ''; });
const B1C = [['Đã xong', 'ok'], ['Việc còn mở', 'warn'], ['Rủi ro', 'bad']];
const b1Of = (col) => (rows('spec_status') || []).filter((r) => r.col === col).sort(byOrder);
dash.draw('b1', (el) => {
  const g = dash.data('spec_status'); el.replaceChildren();
  if (g.status !== 'ok') { el.append(mk('div', 'empty', statusMsg(g))); return; }
  B1C.forEach(([col, cls], ci) => {
    const list = b1Of(col); const box = mk('div', 'tcol ' + cls); const h = mk('h4', '', col + ' '); h.append(mk('span', 'mute', String(list.length))); box.append(h);
    const ul = mk('ul'); list.slice(0, 4).forEach((r) => { const li = mk('li'); const b = mk('button', 'b1i', ''); b.type = 'button'; b.setAttribute('data-act', 'pop'); b.setAttribute('data-id', 'b1:' + ci); b.append(src(one(r.item), 'spec_status', 'item', 'id', r.id)); li.append(b); ul.append(li); });
    box.append(ul);
    if (list.length > 4) { const m = btn('Xem cả ' + list.length + ' mục', 'pop', 'b1:' + ci); box.append(m); }
    el.append(box);
  });
});
dash.draw('uat', (tb) => body(tb, 'uat', 5, (all) => { all.slice().sort((a, b) => (/Đạt/.test(a.result)) - (/Đạt/.test(b.result))).forEach((r) => { const tr = popRow(mk('tr'), 'uat', all.indexOf(r)); td(tr, r.id, 'c-id'); td(tr, one(r.scenario, 'ttl')); td(tr, one(r.input, 'mute')); td(tr, src(one(r.criteria), 'uat', 'criteria', 'id', r.id)); const s2 = td(tr, ''); s2.append(pill(r.result, /Đạt/.test(r.result) ? 'ok' : 'warn')); tb.append(tr); }); return all.length; }));
dash.draw('hist', (tb) => body(tb, 'spec_history', 3, (all) => {
  const q = S['h-s'].toLowerCase(); const list = all.slice().sort(byTime('when')).filter((r) => !q || (r.version + ' ' + r.when + ' ' + r.change).toLowerCase().includes(q));
  list.forEach((r) => { const tr = popRow(mk('tr'), 'hist', all.indexOf(r)); td(tr, r.version, 'ttl'); td(tr, vn(r.when), 'c-when'); td(tr, src(one(r.change), 'spec_history', 'change', 'version', r.version), 'c-title'); tb.append(tr); });
  return list.length;
}));
const GL = {'Còn mở': 'Chưa sửa', 'Cần David chọn': 'Chờ David chọn', 'Sửa một phần': 'Sửa một phần', 'Chờ G0/xưởng': 'Chờ G0/xưởng', 'Xong': 'Đã xong'};
const GC = {'Còn mở': 'g-warn', 'Cần David chọn': 'g-bad', 'Sửa một phần': 'g-part', 'Chờ G0/xưởng': 'g-wait', 'Xong': 'g-ok'};
const SC = {'Cao': 's-cao', 'Trung bình': 's-tb', 'Thấp': 's-th', 'Nghi vấn': 's-nv'};
const grpOk = (r) => !S.lg || (S.lg === 'open' ? r.open === true : S.lg === 'done' ? r.open === false : r.group === S.lg);
const logMatch = (r) => { const q = S['l-s'].toLowerCase(); return grpOk(r) && (!S['l-ty'] || r.type === S['l-ty']) && (!S['l-sev'] || r.severity === S['l-sev']) && (!q || [r.id, r.title, r.status, r.where].join(' ').toLowerCase().includes(q)); };
dash.draw('i-stats', (el) => {
  const g = dash.data('issues'); el.replaceChildren();
  if (g.status !== 'ok') { el.append(mk('div', 'empty', statusMsg(g))); return; }
  const all = g.data;
  const defs = [['open', 'Chưa xong', (x) => x.open === true, 'main'], ['Cần David chọn', 'Chờ David chọn', (x) => x.group === 'Cần David chọn', 'g-bad'], ['Còn mở', 'Chưa sửa', (x) => x.group === 'Còn mở', 'g-warn'], ['Sửa một phần', 'Sửa một phần', (x) => x.group === 'Sửa một phần', 'g-part'], ['Chờ G0/xưởng', 'Chờ G0/xưởng', (x) => x.group === 'Chờ G0/xưởng', 'g-wait'], ['done', 'Đã xong', (x) => x.open === false, 'g-ok'], ['', 'Tất cả', () => true, '']];
  defs.forEach(([v, label, fn, cls]) => {
    const b = mk('button', 'istat ' + cls); b.type = 'button'; b.setAttribute('data-v', v); b.setAttribute('aria-pressed', S.lg === v ? 'true' : 'false');
    b.append(mk('b', '', all.filter(fn).length), mk('span', '', label)); el.append(b);
  });
});
dash.draw('log', (tb) => body(tb, 'issues', 6, (all) => {
  const list = ranked(all.filter(logMatch), pIss);
  list.forEach(({r, p}) => {
    const tr = mark(rowLink(mk('tr'), 'view-iss', r.id), p); if (r.severity === 'Cao' && r.open) tr.classList.add('sev-cao');
    td(tr, r.id, 'c-id');
    const sv = td(tr, ''); sv.append(mk('span', 'sev ' + (SC[r.severity] || 's-th'), r.severity));
    td(tr, src(one(r.title, 'ttl'), 'issues', 'title', 'id', r.id), 'c-title');
    td(tr, one(r.type, 'mute'), 'c-type');
    const st = td(tr, ''); const gp = mk('span', 'gp ' + (GC[r.group] || ''), GL[r.group] || r.group || ''); gp.title = String(r.status || ''); st.append(gp);
    whenCell(tr, p);
    tb.append(tr);
  });
  return list.length;
}));
dash.draw('log-n', (el) => { const r = rows('issues'); if (!r) { el.textContent = '—'; return; } el.textContent = 'Đang hiện ' + r.filter(logMatch).length + ' trên ' + r.length + ' issue'; });
dash.draw('branches', (tb) => body(tb, 'branches', 3, (all) => { all.slice().sort(byTime('last_commit')).forEach((r) => { const tr = mk('tr'); td(tr, one(r.name, 'ttl')); td(tr, vn(r.last_commit), 'c-when'); td(tr, one(r.message, 'mute'), 'c-title'); tb.append(tr); }); return all.length; }));
/* ---------- Tài liệu ---------- */
dash.draw('sources', (tb) => body(tb, 'sources', 3, (all) => { const list = all.slice().sort(byOrder); list.forEach((r) => { const tr = mk('tr'); td(tr, r.kind, 'ttl'); td(tr, src(one(r.home), 'sources', 'home', 'id', r.id)); td(tr, one(r.note, 'mute')); tb.append(tr); }); return list.length; }));
dash.draw('drive', (tb) => body(tb, 'drive_docs', 3, (all) => {
  const q = S['d-s'].toLowerCase(); const list = all.slice().sort(byTime('modified')).filter((r) => !q || String(r.title).toLowerCase().includes(q));
  list.forEach((r) => { const tr = mk('tr'); td(tr, linkTo(String(r.title), r.url)); td(tr, r.kind); td(tr, vn(r.modified)); tb.append(tr); });
  return list.length;
}));
const dlMatch = (r) => { const q = S['dl-s'].toLowerCase(); return (!S.dlg || r.group === S.dlg) && (!q || [r.title, r.where, r.note].join(' ').toLowerCase().includes(q)); };
dash.draw('doclinks', (tb) => body(tb, 'doclinks', 5, (all) => {
  const list = all.slice().sort(byOrder).sort(byTime('updated')).filter(dlMatch);
  list.forEach((r) => { const tr = mk('tr'); const c = td(tr, '', 'ttl'); c.append(linkTo(String(r.title), r.url)); td(tr, r.group, 'mute nowrap'); td(tr, one(r.where, 'mute')); td(tr, one(r.note)); const w = when(r.updated); td(tr, w ? fmtW(w) : '—', 'c-when' + (w ? '' : ' mute')); tb.append(tr); });
  return list.length;
}));
dash.draw('dl-n', (el) => { const r = rows('doclinks'); el.textContent = r ? r.filter(dlMatch).length + ' trên ' + r.length + ' tài liệu' : '—'; });
const clDone = (r) => r.tone === 'ok';
dash.draw('cleanup', (tb) => body(tb, 'cleanup', 6, (all) => {
  const list = all.slice().sort(byOrder).sort((a, b) => clDone(a) - clDone(b)).filter((r) => !S.cl || (S.cl === 'done' ? clDone(r) : !clDone(r)));
  list.forEach((r) => {
    const tr = mk('tr'); tr.setAttribute('data-key', r.id);
    const t = src(one(r.doc, 'ttl'), 'cleanup', 'doc', 'id', r.id); if (r.reason) t.title = r.doc + ': ' + r.reason; td(tr, t, 'c-title');
    td(tr, one(r.where, 'mute')); td(tr, r.action);
    const s = td(tr, ''); s.append(pill(r.result, r.tone || '')); td(tr, fbCell(r.id)); tr.append(fbActs(r.id, r.doc)); tb.append(tr);
  });
  return list.length;
}));



/* ---------- Popup chi tiết cho mọi dòng (bấm dòng để xem đủ) ---------- */
const cutPill = (v, cls) => { const e = pill(v, cls); e.classList.add('cut'); e.title = String(v || ''); return e; };
const lvNode = (p) => { const c = mk('span', 'ln'); c.append(p.done ? mk('span', 'lv lvx', 'Xong') : mk('span', 'lv lv' + p.lvl, LV[p.lvl])); if (p.why) c.append(mk('span', p.urgent ? 'bad' : 'mute', p.why)); return c; };
const taskBtns = (list) => { const box = mk('div', 'plist'); list.forEach(({r: t, p}) => { const b = mk('button', 'pitem' + (p.urgent ? ' urg' : '')); b.type = 'button'; b.setAttribute('data-act', 'edit-task'); b.setAttribute('data-id', t.id); b.append(mk('span', 'lv lv' + (p.done ? 'x' : p.lvl), p.done ? 'Xong' : LV[p.lvl]), one(t.title), mk('small', 'mute', t.due ? 'hạn ' + dueTxt(t.due) : t.status)); box.append(b); }); if (!list.length) box.append(mk('span', 'mute', 'Không có việc nào.')); return box; };
const prLinks = (txt) => { const nums = [...new Set((String(txt || '').match(/#\d+|PR\s*\d+/g) || []).map((x) => x.replace(/\D/g, '')))]; if (!nums.length) return null; const c = mk('span', 'ln'); nums.forEach((n) => { const r = prOf(n); c.append(r ? linkTo('#' + n + ' ' + r.state, r.url) : mk('span', 'mute', '#' + n)); }); return c; };
const at = (ds, i) => (rows(ds) || [])[Number(i)] || null;
const POPS = {
  ag: (i) => { const r = at('agtasks', i); if (!r) return null; const p = pAg(r); const t = agTask(r);
    return {t: r.id + ' · Phiếu Antigravity', b: kv([['Việc', r.what], ['Mức', lvNode(p)], ['Trạng thái', r.status], ['Cập nhật', p.w ? fmtW(p.w) : ''], ['PR', prLinks(r.status)], ['Việc trong bảng', t ? taskBtns([{r: t, p: pTask(t)}]) : null]])}; },
  pr: (i) => { const r = at('prs', i); if (!r) return null; const p = pPr(r);
    const a = linkTo('Mở trên GitHub', r.url); a.className = 'btn sm';
    return {t: 'PR #' + r.number, b: kv([['Nội dung', r.title], ['Nhánh', r.branch], ['Trạng thái', r.state], ['Mức', lvNode(p)], ['Cập nhật', vn(r.updated)]]), f: [a]}; },
  work: (i) => { const r = at('work', i); if (!r) return null; const p = pWork(r);
    return {t: String(r.section || '').includes('B3') ? 'Việc chờ xưởng' : 'Việc đang làm', b: kv([['Việc', r.item], ['Loại', r.kind], ['Chờ ai', r.who], ['Trạng thái', r.status], ['Mức', lvNode(p)], ['Mục spec', r.section], ['Cập nhật', p.w ? fmtW(p.w) : '']])}; },
  phase: (i) => { const r = at('phases', i); if (!r) return null; return {t: r.name, b: kv([['Nội dung', r.content], ['Dự kiến', r.planned], ['Thực tế', r.actual], ['Trạng thái', pill(r.status)]])}; },
  agent: (i) => { const r = at('agents', i); if (!r) return null; const as = AGENT_AS[r.name];
    return {t: r.name, b: kv([['Vai trò', r.role], ['Kênh nhận việc', r.channel], ['Đang làm', r.doing], ['Việc đang mở', as && tasks() ? taskBtns(ranked(openTasks().filter((t) => t.assignee === as), pTask)) : null]])}; },
  rule: (i) => { const r = at('rules', i); if (!r) return null; return {t: 'Quy tắc', b: kv([['Quy tắc', r.rule], ['Áp dụng cho', r.scope], ['Từ', r.since], ['Trạng thái', pill(r.status)]])}; },
  design: (i) => { const r = at('design', i); if (!r) return null; return {t: 'Chỗ lệch giao diện', b: kv([['Chỗ lệch', r.gap], ['Trạng thái', pill(r.status)], ['Nguồn', r.source]])}; },
  uat: (i) => { const r = at('uat', i); if (!r) return null; return {t: r.id + ' · ' + r.scenario, b: kv([['Đầu vào', r.input], ['Đạt khi', r.criteria], ['Kết quả', r.result]])}; },
  hist: (i) => { const r = at('spec_history', i); if (!r) return null; return {t: 'Spec bản ' + r.version, b: kv([['Ngày giờ', vn(r.when)], ['Thay đổi', r.change]])}; },
  b1: (ci) => { const c = B1C[Number(ci)]; if (!c) return null; const ul = mk('ul', 'plain'); b1Of(c[0]).forEach((r) => ul.append(mk('li', '', r.item))); return {t: c[0] + ' (spec B1)', b: ul}; },
  wait: () => { const wl = waitList(); return {t: 'Việc chờ anh (' + wl.mine.length + ')', b: taskBtns(wl.mine)}; }
};
function pop(kind, id) { S.view = {kind: 'pop', k: kind, id}; ['dv-t', 'dv-b', 'dv-f'].forEach((n) => dash.draw(n)); openDlg(dlgView); }
const popOf = (v) => { const f = POPS[v.k]; try { return f ? f(v.id) : null; } catch (e) { return null; } };
/* ---------- Chi tiết issue, mốc ---------- */
const findRow = (ds, id, key) => (rows(ds) || []).find((r) => String(r[key || 'id']) === String(id)) || null;
const kv = (pairs) => { const dl = mk('dl', 'kv'); pairs.forEach(([k, v]) => { if (v == null || v === '') return; dl.append(mk('dt', '', k)); const dd = mk('dd'); if (v instanceof Node) dd.append(v); else dd.textContent = String(v); dl.append(dd); }); return dl; };
const relTasks = (ref) => (tasks() || []).filter((t) => t.ref && String(t.ref).split(/[,\s]+/).includes(ref));
dash.draw('dv-t', (el) => {
  const v = S.view; if (!v) { el.textContent = '—'; return; }
  if (v.kind === 'pop') { const d = popOf(v); el.textContent = d ? d.t : 'Không còn mục này'; return; }
  el.textContent = v.kind === 'iss' ? v.id + ' · Issue' : 'Mốc đã vào main · ' + v.id;
});
dash.draw('dv-b', (el) => {
  el.replaceChildren(); const v = S.view; if (!v) return;
  if (v.kind === 'pop') { const d = popOf(v); el.append(d ? d.b : mk('p', 'mute', 'Dữ liệu vừa đổi, anh đóng và bấm lại.')); return; }
  if (v.kind === 'iss') {
    const r = findRow('issues', v.id); if (!r) return;
    const rel = relTasks(r.id); const rl = mk('span');
    if (rel.length) rel.forEach((t) => { const a = mk('button', 'btn sm', t.id.replace(/^T-/, '') + ' · ' + t.status); a.type = 'button'; a.setAttribute('data-act', 'edit-task'); a.setAttribute('data-id', t.id); rl.append(a, document.createTextNode(' ')); });
    el.append(kv([['Nội dung', r.title], ['Loại', r.type], ['Mức độ', pill(r.severity, sevCls[r.severity] || '')], ['Trạng thái', r.status], ['Nhóm', GL[r.group] || r.group], ['Ghi lúc', r.when], ['Vị trí', r.where], ['Cách tái hiện', r.repro], ['Thực tế, mong đợi', r.actual], ['Bằng chứng', r.evidence], ['Gợi ý sửa', r.fix], ['Việc đã tạo', rel.length ? rl : null]]));
  }
  if (v.kind === 'ms') { const r = findRow('milestones', v.id, 'version'); if (!r) return; el.append(kv([['Loại', r.kind], ['Ngày giờ', r.when], ['Nội dung', r.content], ['Căn cứ', r.evidence], ['pytest pass', r.pytest_pass == null ? '' : String(r.pytest_pass)], ['Trạng thái', pill(r.status)]])); }
});
dash.draw('dv-f', (el) => {
  el.replaceChildren(); const v = S.view; if (!v) return;
  el.append(mk('span', 'grow1'));
  if (v.kind === 'pop') { const d = popOf(v); if (d && d.f) d.f.forEach((x) => el.append(x)); }
  if (v.kind === 'iss') { const r = findRow('issues', v.id); if (r && r.open) el.append(btn('Tạo việc sửa', 'new-iss', v.id, 'pri')); }
  el.append(btn('Đóng', 'close'));
});

/* ---------- Hộp thoại việc ---------- */
const dlgTask = $('#dlg-task'), dlgView = $('#dlg-view');
const openDlg = (d) => { if (d && !d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); } };
const closeDlg = (d) => { if (d && d.open) d.close ? d.close() : d.removeAttribute('open'); };
const f$ = (c) => $(c, dlgTask);
const tmsg = (txt, bad) => { const m = f$('.tmsg'); m.hidden = !txt; m.textContent = txt || ''; m.className = 'msg tmsg ' + (bad ? 'bad' : 'ok'); };
function openTask(id, pre) {
  const t = id ? task$(id) : null; S.task = t ? t.id : null;
  dlgTask.classList.toggle('editing', !!t);
  f$('#dt-title').textContent = t ? 'Việc ' + t.id.replace(/^T-/, '') : 'Tạo việc';
  const v = t || pre || {};
  f$('.tt').value = v.title || ''; f$('.td').value = v.detail || ''; f$('.ta').value = v.assignee || 'Claude'; f$('.ty').value = v.type || 'Việc'; f$('.tp').value = v.priority || 'Trung bình';
  f$('.ts').value = v.status || 'Cần làm'; f$('.tdue').value = v.due || ''; f$('.tref').value = v.ref || ''; f$('.tres').value = v.result || '';
  f$('.tsave').textContent = t ? 'Lưu' : 'Tạo việc'; tmsg('');
  dash.draw('t-note'); openDlg(dlgTask); f$('.tt').focus();
}
dash.draw('t-note', (el) => {
  const a = f$('.ta') ? f$('.ta').value : ''; const t = S.task ? task$(S.task) : null;
  let m = '';
  if (AI.includes(a)) m = a === 'Claude' ? 'Tạo việc xong là gửi ngay cho Claude.' : 'Tạo việc xong là gửi ngay cho Claude, Claude soạn phiếu giao Antigravity.';
  else m = 'Việc lưu trong bảng cho ' + a + '. Dash Knit chưa tự nhắn cho người này, anh báo trực tiếp.';
  if (t && AI.includes(t.assignee) && t.assignee === a) m = t.sent_at ? 'Đã gửi ' + t.assignee + ' lúc ' + vn(t.sent_at) + '.' : 'Chưa gửi được cho ' + t.assignee + '. Bấm Gửi lại Claude.';
  el.textContent = m;
});
async function submitTask(btnEl) {
  const title = f$('.tt').value.trim(); if (!title) { tmsg('Nhập tên việc.', true); f$('.tt').focus(); return; }
  const cur = S.task ? task$(S.task) : null;
  const row = {...(cur || {created: nowIso(), sent_at: '', blocked: false, id: newId()}), title: title.slice(0, 200), detail: f$('.td').value.trim().slice(0, 2000), assignee: f$('.ta').value, type: f$('.ty').value, priority: f$('.tp').value, due: f$('.tdue').value || '', ref: f$('.tref').value.trim(), status: cur ? f$('.ts').value : 'Cần làm', result: f$('.tres').value.trim().slice(0, 1000)};
  btnEl.disabled = true; tmsg('Đang lưu…');
  if (!(await saveTask(row))) { btnEl.disabled = false; tmsg('Chưa lưu được. Anh thử lại.', true); return; }
  const needSend = AI.includes(row.assignee) && !isDone(row) && (!cur || cur.assignee !== row.assignee);
  if (needSend) {
    tmsg('Đã lưu. Đang gửi cho ' + row.assignee + '…');
    const r = await sendTask(row, btnEl);
    btnEl.disabled = false;
    if (!r.ok) { S.task = row.id; dlgTask.classList.add('editing'); tmsg('Đã lưu việc nhưng chưa gửi được: ' + r.msg + '. Bấm Gửi lại Claude.', true); toast('Việc đã lưu, chưa gửi được cho ' + row.assignee, true); return; }
    toast('Đã tạo và gửi ' + row.assignee + ': ' + row.title);
  } else { btnEl.disabled = false; toast(cur ? 'Đã lưu việc.' : 'Đã tạo việc.'); }
  closeDlg(dlgTask);
}
async function resend(id, anchorEl) {
  const t = task$(id); if (!t) return;
  if (anchorEl) anchorEl.disabled = true;
  const r = await sendTask(t, anchorEl || f$('.tresend'));
  if (anchorEl) anchorEl.disabled = false;
  if (r.ok) { toast('Đã gửi ' + t.assignee + '.'); tmsg('Đã gửi.'); dash.draw('t-note'); }
  else { toast('Chưa gửi được: ' + r.msg, true); tmsg('Chưa gửi được: ' + r.msg, true); }
}
function view(kind, id) { S.view = {kind, id}; ['dv-t', 'dv-b', 'dv-f'].forEach((n) => dash.draw(n)); openDlg(dlgView); }

/* ---------- Điều hướng, lọc, sự kiện ---------- */
function setSeg(seg, v) { S[seg] = v; $$(`[data-seg="${seg}"] button`).forEach((b) => b.setAttribute('aria-pressed', b.getAttribute('data-v') === v ? 'true' : 'false')); }
const segDraw = {tst: ['tasks', 't-n', 't-stats'], dlg: ['doclinks', 'dl-n'], lg: ['log', 'log-n', 'i-stats'], 'l-sev': ['log', 'log-n'], rul: ['rules'], ph: ['phases'], wk: ['work'], pr: ['prs'], cl: ['cleanup']};
const fltDraw = {'t-as': ['tasks', 't-n'], 't-ty': ['tasks', 't-n'], 't-s': ['tasks', 't-n'], 'u-s': ['ag'], 'd-s': ['drive'], 'h-s': ['hist'], 'l-s': ['log', 'log-n'], 'l-ty': ['log', 'log-n'], 'l-sev': ['log', 'log-n'], 'dl-s': ['doclinks', 'dl-n']};
function openTab(id, setLink) {
  const tab = String(id || '').split(':')[0];
  if (!$$('section[role="tabpanel"]').some((s) => s.id === tab)) return;
  $$('section[role="tabpanel"]').forEach((s) => { s.hidden = s.id !== tab; });
  $$('.tab').forEach((b) => b.setAttribute('aria-selected', b.getAttribute('data-tab') === tab ? 'true' : 'false'));
  if (setLink) dash.setLink(tab);
}
root.addEventListener('click', async (e) => {
  const t = e.target.closest('button, [data-act], [data-go], [data-newtask]');
  if (!t || !root.contains(t)) return;
  if (t.hasAttribute('data-sync')) { syncNow(t); return; }
  if (t.hasAttribute('data-newtask')) { openTask(null); return; }
  if (t.hasAttribute('data-tab')) { openTab(t.getAttribute('data-tab'), true); return; }
  if (t.hasAttribute('data-close')) { closeDlg(t.closest('dialog')); return; }
  if (t.hasAttribute('data-go')) { const g = t.getAttribute('data-go'); const a = t.getAttribute('data-flt-assignee'); if (a && g === 'tasks') { S['t-as'] = a; S.tst = 'open'; const sel = $('[data-flt="t-as"]'); if (sel) sel.value = a; setSeg('tst', 'open'); ['tasks', 't-n', 't-stats'].forEach((n) => dash.draw(n)); } openTab(g, true); const j = t.getAttribute('data-jump'); const je = j ? $('#' + j) : null; if (je) je.scrollIntoView({block: 'start'}); return; }
  if (t.classList.contains('tsave')) { submitTask(t); return; }
  if (t.classList.contains('tcancel')) { if (S.task && await patchTask(S.task, {status: 'Đã hủy'})) { toast('Đã hủy việc.'); closeDlg(dlgTask); } else tmsg('Chưa hủy được.', true); return; }
  if (t.classList.contains('tresend')) { resend(S.task, null); return; }
  const seg = t.closest('[data-seg]');
  if (seg && t.tagName === 'BUTTON') { const s = seg.getAttribute('data-seg'); setSeg(s, t.getAttribute('data-v') || ''); (segDraw[s] || []).forEach((n) => dash.draw(n)); return; }
  const act = t.getAttribute('data-act'); const id = t.getAttribute('data-id');
  if (!act) return;
  if (act === 'go') { openTab(id, true); return; }
  if (act === 'go-ag') { openTab('code', true); const q = $('[data-flt="u-s"]'); if (q) { q.value = id; S['u-s'] = id; dash.draw('ag'); } const c = $('#ag-card'); if (c) c.scrollIntoView({block: 'start'}); return; }
  if (act === 'close') { closeDlg(dlgView); return; }
  if (act === 'view-iss') { view('iss', id); return; }
  if (act === 'view-ms') { view('ms', id); return; }
  if (act === 'pop') { const k = String(id).split(':'); pop(k[0], k[1]); return; }
  if (act === 'edit-task') { if (e.target.closest('select')) return; closeDlg(dlgView); openTask(id); return; }
  if (act === 'resend') { resend(id, t); return; }
  if (act === 'new-iss') {
    const r = findRow('issues', id); if (!r) return; closeDlg(dlgView);
    openTask(null, {title: 'Sửa ' + r.id + ': ' + r.title, detail: [r.status ? 'Trạng thái issue: ' + r.status : '', r.where ? 'Vị trí: ' + r.where : '', r.repro ? 'Tái hiện: ' + r.repro : '', r.fix ? 'Gợi ý sửa: ' + r.fix : '', 'Nguồn: docs/test-log/ISSUES.md'].filter(Boolean).join('\n'), ref: r.id, assignee: 'Claude', type: 'Việc', priority: r.severity === 'Cao' ? 'Cao' : r.severity === 'Trung bình' ? 'Trung bình' : 'Thấp'});
    return;
  }
  if (act === 'decide-ok' || act === 'decide-no' || act === 'task-done') {
    t.disabled = true; const ok = await patchTask(id, act === 'decide-no' ? {status: 'Đã hủy', result: 'David không duyệt ' + vn(nowIso())} : {status: 'Hoàn thành', result: (act === 'decide-ok' ? 'David duyệt ' : 'David xong ') + vn(nowIso())});
    t.disabled = false; toast(ok ? 'Đã cập nhật.' : 'Chưa lưu được, anh thử lại.', !ok); return;
  }
  if (act === 'fb') {
    const v = t.getAttribute('data-v'); const cur = fbOf(id) || {};
    t.disabled = true; const ok = await fbSave(id, t.getAttribute('data-label'), {choice: cur.choice === v ? '' : v}); t.disabled = false;
    if (!ok) toast('Chưa lưu được lựa chọn.', true); return;
  }
});
root.addEventListener('change', async (e) => {
  const s = e.target; if (!s.getAttribute) return;
  if (s.hasAttribute('data-tsel')) { const ok = await patchTask(s.getAttribute('data-tsel'), {status: s.value}); toast(ok ? 'Đã đổi trạng thái.' : 'Chưa lưu được, anh thử lại.', !ok); if (!ok) dash.draw('tasks'); return; }
  if (s.classList && s.classList.contains('ta')) dash.draw('t-note');
});
root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('rowlink')) { e.preventDefault(); const a = e.target.getAttribute('data-act'); const id = e.target.getAttribute('data-id'); if (a === 'edit-task') openTask(id); else if (a === 'go-ag' || a === 'pop') e.target.click(); else view(a === 'view-ms' ? 'ms' : 'iss', id); } });
root.addEventListener('input', (e) => { const f = e.target.getAttribute && e.target.getAttribute('data-flt'); if (!f) return; S[f] = e.target.value || ''; (fltDraw[f] || []).forEach((n) => dash.draw(n)); });
openTab(decodeURIComponent((location.hash || '').slice(1)), false);
let keep = null;
window.addEventListener('beforeprint', () => { keep = $$('section[role="tabpanel"]').map((s) => [s, s.hidden]); keep.forEach(([s]) => { s.hidden = false; }); });
window.addEventListener('afterprint', () => { (keep || []).forEach(([s, h]) => { s.hidden = h; }); keep = null; });
})();
