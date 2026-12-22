/* Dash Knit, tab "Bộ não AI": phòng thử tư duy của Bộ não, chạy trong trình duyệt, không gọi backend.
   Nguồn trong repo: scripts/dash/page/. Logic port từ code thật của main:
   - backend/app/ai/rules.py (bộ luật) và backend/app/ai/freeform.py (câu gõ tự do: gõ sai, không dấu,
     tiếng Anh, đồng nghĩa, báo thiếu họa tiết);
   - backend/app/library/motifs.py + backend/app/search/ (kho họa tiết, nhãn tin cậy, tìm cụm từ gọi / BM25;
     tìm theo nghĩa tắt như mặc định khi chưa có Ollama);
   - backend/app/ai/service.py (model chỉ chọn mã có trong kho, bộ luật chạy trước làm dự phòng);
   - backend/engine/motif_blocks.py (ảnh → lưới mũi, float lặp 3x3, ngưỡng float theo cỡ kim).
   Danh sách từ, kho dựng sẵn, ngưỡng lấy từ data/brain_motifs.json (export_brain_data.py xuất từ code đó).
   Phần ghi "luật thử" là ý mới thử trên trang trước khi đưa vào backend.
   Điểm nhúng tự vẽ: khi kho chưa có họa tiết, tab nạp brain-draw.js (file của luồng tự vẽ, không sửa ở đây)
   và gọi window.KnitDraw.draw(chữ, {gauge, colors}) → Promise<{cells, colors, name?, label?} | null>. */
(() => {
  const root = document.getElementById('brain');
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  const FONT = {"A":"01110100011000111111100011000110001","B":"11110100011000111110100011000111110","C":"01110100011000010000100001000101110","D":"11110100011000110001100011000111110","E":"11111100001000011110100001000011111","F":"11111100001000011110100001000010000","G":"01110100011000010111100011000101111","H":"10001100011000111111100011000110001","I":"01110001000010000100001000010001110","J":"00111000100001000010000101001001100","K":"10001100101010011000101001001010001","L":"10000100001000010000100001000011111","M":"10001110111010110101100011000110001","N":"10001110011010110011100011000110001","O":"01110100011000110001100011000101110","P":"11110100011000111110100001000010000","Q":"01110100011000110001101011001001101","R":"11110100011000111110101001001010001","S":"01111100001000001110000010000111110","T":"11111001000010000100001000010000100","U":"10001100011000110001100011000101110","V":"10001100011000110001100010101000100","W":"10001100011000110101101011101110001","X":"10001100010101000100010101000110001","Y":"10001100010101000100001000010000100","Z":"11111000010001000100010001000011111","0":"01110100011001110101110011000101110","1":"00100011000010000100001000010001110","2":"01110100010000100010001000100011111","3":"11110000010000101110000010000111110","4":"00010001100101010010111110001000010","5":"11111100001111000001000011000101110","6":"00110010001000011110100011000101110","7":"11111000010001000100010000100001000","8":"01110100011000101110100011000101110","9":"01110100011000101111000010001001100"," ":"00000000000000000000000000000000000"}; /* engine/subpatterns.py _FONT_5X7 */

  /* ---------- Chữ: chuẩn hóa như backend ---------- */
  const VN = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/;
  const strip = (s) => String(s || '').normalize('NFD').replace(/\p{Mn}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  /* app.search.text.fold_words: thường, bỏ dấu, mọi ký tự không phải chữ/số thành khoảng trắng */
  const fold = (s) => strip(String(s || '').normalize('NFC').toLowerCase()).replace(/[^0-9a-z]+/g, ' ').trim();
  const tokens = (s) => { const f = fold(s); return f ? f.split(' ') : []; };
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function lev(a, b, cutoff) {
    if (a === b) return 0;
    if (cutoff != null && Math.abs(a.length - b.length) > cutoff) return cutoff + 1;
    let p2 = null; let p = Array.from({length: b.length + 1}, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i].concat(new Array(b.length).fill(0));
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(p[j] + 1, cur[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], p2[j - 2] + 1);
      }
      if (cutoff != null && Math.min(...cur) > cutoff) return cutoff + 1;
      p2 = p; p = cur;
    }
    return p[b.length];
  }
  const allowed = (n) => (n <= 4 ? 0 : n <= 7 ? 1 : 2);
  /* app.search.text.phrase_score */
  function phraseScore(q, phrase) {
    const ph = tokens(phrase); if (!ph.length || !q.length) return [0, null];
    const target = ph.join(''); let best = 0, span = null; const n = ph.length;
    for (const size of [...new Set([Math.max(1, n - 1), n, n + 1])]) {
      for (let i = 0; i + size <= q.length; i++) {
        const win = q.slice(i, i + size);
        if (size === n && win.join(' ') === ph.join(' ')) return [1, [i, i + size]];
        if (n === 1 && size === 1 && ph[0].length <= 4) continue;
        const k = allowed(target.length); if (k === 0) continue;
        const d = lev(win.join(''), target, k);
        if (d <= k) { const s = [0.97, 0.85, 0.75][d]; if (s > best) { best = s; span = [i, i + size]; } }
      }
    }
    return [best, span];
  }

  /* ---------- Dữ liệu thật + kho trên máy này ---------- */
  let M = null; let STOP = null; let KHO = null;
  const LSKEY = 'dashknit.brain.v2';
  let LOCAL = {blocks: [], verified: {}};
  try { LOCAL = Object.assign(LOCAL, JSON.parse(localStorage.getItem(LSKEY) || '{}')); } catch (e) { /* dùng mặc định */ }
  const saveLocal = () => { try { localStorage.setItem(LSKEY, JSON.stringify(LOCAL)); } catch (e) { /* bỏ qua */ } };
  const LABELS = () => Object.keys(M.labels);
  let VOC = null;
  const VOCAB = () => {
    if (VOC) return VOC; const R = M.rules; VOC = new Set(STOP);
    [R.piece_words, R.motif_words, R.color_words, R.palette_words, M.freeform.en_colors].forEach((l) => l.forEach((x) => tokens(x[0]).forEach((w) => VOC.add(w))));
    Object.keys(R.number_words).concat(M.freeform.generic, M.freeform.cues).forEach((w) => tokens(w).forEach((x) => VOC.add(x)));
    return VOC;
  };
  const labelOf = (rec) => (LOCAL.verified[rec.id] ? 'verified_workshop' : rec.label);

  /* app.library.motifs.expand_aliases */
  function expandAliases(name, aliases) {
    const out = []; const seen = new Set();
    for (let a of [name, ...(aliases || [])]) {
      a = String(a || '').trim(); if (!a) continue;
      const g = M.concepts.find((grp) => grp.some((x) => fold(x) === fold(a))) || [a];
      for (const x of (g[0] !== a ? [a, ...g] : g)) { const f = fold(x); if (f && !seen.has(f)) { seen.add(f); out.push(x); } }
    }
    return out;
  }
  /* app.library.motifs.MotifIndex trên lõi app.search (máy chưa có model ONNX: không gợi ý theo nghĩa).
     Từ gọi khớp cụm (chịu lỗi gõ) cho điểm tuyệt đối; trùng từ đủ mạnh (≥ 5 ký tự bỏ dấu, hoặc khớp đúng dấu)
     thì gợi ý với điểm cố định. Thứ tự bằng nhau xếp theo mã (Python xếp theo bộ xếp hạng lại). */
  const STOP_ACC = () => new Set(M.index.stop_accented.concat(M.index.stop_en));
  const contentWords = (s) => String(s || '').normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  function strongTerms(s) {
    const sa = STOP_ACC(), out = new Set();
    for (const w of contentWords(s)) {
      const f = fold(w), acc = f !== w;
      if (sa.has(w) || (!acc && STOP.has(w))) continue;
      if (f.length >= M.index.strong_min_len) out.add(f);
      if (acc) out.add('~' + w);
    }
    return out;
  }
  function buildKho() {
    const recs = M.seeds.concat(LOCAL.blocks).filter((r) => r.name);
    const docs = recs.map((r) => { const ph = expandAliases(r.name, r.aliases); return {r, ph, terms: strongTerms(r.name + ' ' + ph.concat(r.tags || []).join(', '))}; });
    KHO = {docs, recs};
  }
  function khoSearch(query, k, minScore) {
    const q = tokens(query); if (!q.length || !KHO.docs.length) return [];
    const qt = strongTerms(query); const hits = [];
    KHO.docs.forEach((d) => {
      let ps = 0, span = null, matched = '';
      for (const raw of d.ph) { const [s, sp] = phraseScore(q, raw); if (s > ps) { ps = s; span = sp; matched = raw; } }
      let hit = null;
      if (ps) hit = {score: +ps.toFixed(4), via: 'phrase', matched, span};
      else if ([...qt].some((t) => d.terms.has(t))) hit = {score: M.index.suggest_bm25, via: 'bm25', matched: '', span: null};
      if (hit && hit.score >= minScore) hits.push({id: d.r.id, rec: d.r, phrase: ps, bm25: hit.via === 'bm25' ? hit.score : 0, ...hit});
    });
    return hits.sort((a, b2) => b2.score - a.score || (a.id < b2.id ? -1 : 1)).slice(0, k);
  }

  /* ---------- 1. Bộ luật (app.ai.rules.parse, phần cần cho Recipe) ---------- */
  function makeText(raw) {
    const low = String(raw).normalize('NFC').toLowerCase(); const acc = VN.test(low);
    const hay = acc ? low : strip(low);
    const flat0 = strip(low); const flat = acc && flat0.length === low.length ? flat0 : null;
    const used = [];
    const free = (a, b) => !used.some(([x, y]) => x < b && a < y);
    const all = (src, k) => { const out = []; const re = new RegExp('(?<![\\p{L}\\p{N}_])' + reEsc(k) + '(?![\\p{L}\\p{N}_])', 'gu'); let m; while ((m = re.exec(src))) { if (free(m.index, m.index + m[0].length)) out.push({i: m.index, e: m.index + m[0].length, s: m[0]}); } return out; };
    const T = {low, acc, hay, used,
      findAll: (w) => all(hay, acc ? w : strip(w)),
      find: (w) => {
        const h = T.findAll(w); if (h.length) return h[0];
        if (!flat || !w.trim().includes(' ')) return null;
        for (const m of all(flat, strip(w))) if (!VN.test(low.slice(m.i, m.e))) return m;
        return null;
      },
      take: (m) => { used.push([m.i, m.e]); return String(raw).length === hay.length ? String(raw).slice(m.i, m.e) : m.s; }};
    return T;
  }
  const dist = (a, b) => [1, 3, 5].reduce((s, i) => s + (parseInt(a.substr(i, 2), 16) - parseInt(b.substr(i, 2), 16)) ** 2, 0);
  function rulesParse(raw) {
    const R = M.rules; const t = makeText(raw);
    const out = {piece: null, gauge: null, palette: null, colors: [], colorNames: [], text: null, motif: null, motifFound: false, blockId: null, unknown: [], und: []};
    const q = /["“”'‘’«](.+?)["“”'‘’»]/.exec(raw) || /(?:chữ|chu|logo|tên|ten)\s+([A-Z0-9][A-Z0-9 &.\-]{1,15})(?![a-z])/.exec(raw);
    if (q) { out.text = q[1].trim().slice(0, 16).toUpperCase(); out.motif = 'text'; out.motifFound = true; out.und.push(['text', 'Chữ “' + out.text + '”', q[1]]); }
    for (const [w, p] of R.piece_words) { const m = t.find(w); if (m) { out.piece = p; out.und.push(['piece', p, t.take(m)]); break; } }
    let exact = false;
    for (const [w, pid] of R.palette_words) {
      const m = t.find(w); if (!m) continue; out.palette = pid;
      const inside = R.color_words.some(([cw]) => cw.length > w.length && t.findAll(cw).some((c) => c.i <= m.i && m.e <= c.e));
      const src = inside ? m.s : t.take(m); exact = inside; out.und.push(['colors', 'Bảng màu ' + R.palettes[pid][0], src]); break;
    }
    for (const gw of ['hoa văn', 'họa tiết', 'hoạ tiết']) { let m; while ((m = t.find(gw))) t.take(m); }
    if (!out.motifFound) for (const [w, mo] of R.motif_words) { const mm = t.find(w); if (mm) { out.motif = mo; out.motifFound = true; out.und.push(['motif', mo, t.take(mm)]); break; } }
    if (!out.motifFound && out.palette === 'noel') { out.motif = 'snow'; out.und.push(['motif', 'snow (gợi ý theo Noel)', 'Noel']); }
    const picked = [];
    for (const [w, name, hex] of R.color_words) {
      let c; while ((c = t.find(w))) {
        t.take(c); const before = t.hay.slice(Math.max(0, c.i - 6), c.i);
        const bg = /(?<![\p{L}\p{N}_])n[eề]n(?![\p{L}\p{N}_])/u.test(before);
        const d = picked.findIndex((p) => p[2] === hex);
        if (d < 0) picked.push([c.i, name, hex, bg]); else if (bg && !picked[d][3]) picked[d][3] = true;
      }
    }
    picked.sort((a, b) => (Number(!a[3]) - Number(!b[3])) || a[0] - b[0]);
    const base = R.palettes[out.palette || 'navy'][1].slice();
    if (picked.length) {
      out.colorNames = picked.map((p) => p[1]).slice(0, 4);
      let chosen;
      if (out.palette && !exact) { const order = []; picked.forEach((p) => { const near = base.reduce((a, b) => (dist(b, p[2]) < dist(a, p[2]) ? b : a)); if (!order.includes(near)) order.push(near); }); chosen = order.concat(base.filter((h) => !order.includes(h))); }
      else { chosen = picked.map((p) => p[2]).slice(0, 4); chosen = chosen.concat(base.filter((h) => !chosen.includes(h)).slice(0, 4 - chosen.length)); }
      out.colors = chosen; out.und.push(['colors', 'Màu: ' + out.colorNames.join(', '), out.colorNames.join(', ').toLowerCase()]);
    }
    if (!out.colors.length) { out.colors = base; if (!out.palette) out.und.push(['colors', 'Bảng màu xanh navy (mặc định)', '']); }
    const g = /\b(7|12)\s*g\b|kim\s*(7|12)\b/.exec(t.hay);
    if (g) { out.gauge = (g[1] || g[2]) + 'G'; out.und.push(['gauge', 'Cỡ kim ' + out.gauge, g[0]]); }
    for (const w of R.unsupported) if (t.find(w)) out.unknown.push(w);
    return out;
  }

  /* ---------- 2. Câu gõ tự do (app.ai.freeform.enrich) ---------- */
  const QUOTED = /["“”'‘’«»].*?["“”'‘’«»]/g;
  function residual(text, it) {
    let s = String(text).normalize('NFC').toLowerCase().replace(QUOTED, ' ');
    s = s.replace(/\d+(?:[.,]\d+)?\s*[x×*]\s*\d+(?:[.,]\d+)?\s*(?:cm)?/g, ' ').replace(/\b(?:7|12)\s*g\b|\bkim\s*(?:7|12)\b|\b\d+\b/g, ' ');
    const R = M.rules;
    let ws = R.color_words.map((x) => x[0]).concat(R.palette_words.map((x) => x[0]), R.piece_words.map((x) => x[0]), Object.keys(R.number_words));
    if (it.motifFound) ws = ws.concat(R.motif_words.filter((x) => x[1] === it.motif).map((x) => x[0]));
    let f = ' ' + fold(s) + ' ';
    ws.concat(M.freeform.generic).sort((a, b) => b.length - a.length).forEach((w) => { const fw = fold(w); if (fw) f = f.replace(new RegExp('(?<= )' + reEsc(fw) + '(?= )', 'g'), ' '); });
    return f.split(/\s+/).filter(Boolean).join(' ');
  }
  function fixPiece(rt, it, fx) {
    if (it.piece || !rt.length) return;
    let best = [0, '', null];
    for (const [w, p] of M.rules.piece_words) { if (!w.trim().includes(' ')) continue; const [s, sp] = phraseScore(rt, w); if (sp && s >= M.freeform.auto && s < 1 && s > best[0]) best = [s, rt.slice(sp[0], sp[1]).join(' '), p]; }
    if (best[2]) { it.piece = best[2]; it.und.push(['piece', best[2] + ' (sửa lỗi gõ)', best[1]]); fx.push(best[1] + ' → ' + (PIECE_VN[best[2]] || best[2])); }
  }
  function fixColors(rt, it, fx) {
    if ((it.palette && !it.colorNames.length) || !rt.length) return;
    const have = new Set(it.colors.slice(0, it.colorNames.length)); const found = []; let typo = '';
    const en = new Set(M.freeform.en_colors.map((e) => e[0]));
    for (const [w, name, hex] of M.rules.color_words.concat(M.freeform.en_colors)) {
      const [s, sp] = phraseScore(rt, w);
      if (!sp || s < M.freeform.auto || (it.colorNames.length && s >= 1)) continue;
      if (have.has(hex) || found.some((f) => f[3] === hex)) continue;
      if (found.some((f) => f[0] < sp[1] && sp[0] < f[0] + f[1].split(' ').length)) continue;
      const bg = sp[0] > 0 && ['nen', 'background'].includes(rt[sp[0] - 1]);
      typo = typo || (s < 1 ? ' (sửa lỗi gõ)' : '');
      const typed = rt.slice(sp[0], sp[1]).join(' ');
      found.push([sp[0], typed, name, hex, bg]);
      if (s < 1 || en.has(w)) fx.push(typed + ' → ' + name);
    }
    if (!found.length) return;
    found.sort((a, b) => (Number(!a[4]) - Number(!b[4])) || a[0] - b[0]);
    const old = it.colorNames.map((n, i) => [n, it.colors[i]]);
    const pairs = found.filter((f) => f[4]).map((f) => [f[2], f[3]]).concat(old, found.filter((f) => !f[4]).map((f) => [f[2], f[3]])).slice(0, 4);
    const hexes = pairs.map((p) => p[1]); const base = M.rules.palettes[it.palette || 'navy'][1];
    it.colors = hexes.concat(base.filter((h) => !hexes.includes(h)).slice(0, Math.max(0, 4 - hexes.length)));
    it.colorNames = pairs.map((p) => p[0]);
    it.und = it.und.filter((u) => !(u[0] === 'colors' && (u[2] === '' || u[1].startsWith('Màu:'))));
    it.und.push(['colors', 'Màu: ' + it.colorNames.join(', ') + typo, found.map((f) => f[1]).join(', ')]);
  }
  function afterCue(text, keep) {
    const ws = String(text).normalize('NFC').toLowerCase().match(/[\p{L}\p{N}_]+/gu) || []; const fw = ws.map(fold);
    for (let i = 0; i < ws.length; i++) for (const cue of M.freeform.cues) {
      const n = cue.split(' ').length;
      if (fw.slice(i, i + n).join(' ') === cue) { let j = i + n; const pk = []; while (j < ws.length && keep.has(fw[j])) pk.push(ws[j++]); if (pk.length) return ((cue === 'con' ? ws[i] + ' ' : '') + pk.join(' ')).slice(0, 40); }
    }
    return '';
  }
  function enrich(text, it) {
    const F = M.freeform; const res = residual(text, it); const rt = tokens(res); const fx = [];
    fixPiece(rt, it, fx); fixColors(tokens(String(text).replace(QUOTED, ' ')), it, fx);
    it.residual = res; it.fixes = fx; it.blocks = []; it.missing = []; it.chosen = null; it.leftover = []; it.allHits = rt.length ? khoSearch(res, 4, 0.01) : [];
    if (!rt.length) return it;
    let hits = khoSearch(res, 8, F.suggest);
    if (it.motifFound) hits = hits.filter((h) => h.rec.motif !== it.motif);
    let chosen = null; let fromRes = false;
    for (const u of it.unknown) {
      const strong = khoSearch(u, 3, F.auto).filter((h) => h.via === 'phrase' && h.rec.cells);
      if (strong.length) { chosen = strong[0]; hits = [chosen].concat(hits.filter((x) => x.id !== chosen.id)); break; }
    }
    if (!chosen && it.motifFound && !it.text) {
      const ms = tokens((it.und.find((u) => u[0] === 'motif') || ['', '', ''])[2]);
      const full = tokens(String(text).replace(QUOTED, ' '));
      for (const h of khoSearch(full.join(' '), 5, F.auto)) {
        if (h.rec.cells && h.via === 'phrase' && h.span && ms.length && tokens(h.matched).length > ms.length && ms.every((w) => full.slice(h.span[0], h.span[1]).includes(w))) {
          chosen = h; it.und = it.und.filter((u) => u[0] !== 'motif'); hits = [h].concat(hits.filter((x) => x.id !== h.id)); break;
        }
      }
    }
    if (!chosen && !it.motifFound) { chosen = hits.find((h) => h.via === 'phrase' && h.score >= F.auto) || null; fromRes = !!chosen; }
    if (chosen) {
      const r = chosen.rec;
      if (r.motif) { it.motif = r.motif; it.motifFound = true; }
      else { it.blockId = r.id; it.motifFound = true; it.und = it.und.filter((u) => !(u[0] === 'motif' && u[2] === 'Noel')); }
      const src = fromRes && chosen.span ? rt.slice(chosen.span[0], chosen.span[1]).join(' ') : chosen.matched;
      it.und.push(['motif', 'Kho: ' + r.name + (chosen.score < 1 ? ' (sửa lỗi gõ)' : ''), src]);
      if (fold(src) !== fold(r.name)) fx.push(src + ' → ' + r.name);
      const names = new Set(expandAliases(r.name, r.aliases).map(fold)); it.unknown = it.unknown.filter((u) => !names.has(fold(u)));
      it.chosen = chosen;
    }
    it.blocks = hits.filter((h) => h.rec.cells).slice(0, F.max_suggest);
    it.missing = it.unknown.filter((u) => !khoSearch(u, 1, F.auto).length);
    if (!it.motifFound && !hits.length && !it.missing.length) { const left = afterCue(text, new Set(rt)); if (left) it.missing.push(left); }
    /* Luật thử (chưa có trong backend): bộ luật bắt họa tiết bằng một từ ngắn ("hoa", "tim", "sao") mà
       ngay sau nó là từ lạ ("hoa sen") thì hỏi lại, không báo Đạt. */
    if (it.motifFound && !it.chosen && !it.blockId && !it.text) {
      const src = tokens((it.und.find((u) => u[0] === 'motif') || ['', '', ''])[2]);
      const fw = tokens(String(text).replace(QUOTED, ' '));
      const at = src.length ? fw.findIndex((_, i) => src.every((w, j) => fw[i + j] === w)) : -1;
      const nt = at >= 0 ? fw[at + src.length] : null;
      if (nt && nt.length > 1 && !VOCAB().has(nt)) it.leftover = [src.join(' ') + ' ' + nt];
    }
    return it;
  }
  function confidence(it) {
    const strong = Number(it.motifFound) + Number(!!(it.colorNames.length || it.palette));
    return strong === 2 && !it.unknown.length ? 'cao' : strong ? 'trung bình' : 'thấp';
  }

  /* ---------- Lưới, float, ảnh ---------- */
  const mk = (h, w, f) => Array.from({length: h}, (_, y) => Array.from({length: w}, (_, x) => f(x, y)));
  /* engine.float_check.find_floats: đoạn trôi = số mũi khác màu giữa hai mũi cùng màu trên một hàng */
  function longestFloat(cells, lim) {
    let best = 0, over = 0;
    cells.forEach((row) => [...new Set(row)].forEach((c) => { let prev = -1; row.forEach((v, x) => { if (v !== c) return; if (prev >= 0) { const g = x - prev - 1; best = Math.max(best, g); if (lim != null && g > lim) over++; } prev = x; }); }));
    return [best, over];
  }
  const tile3 = (c) => { const h = c.length, w = c[0].length; return mk(h * 3, w * 3, (x, y) => c[y % h][x % w]); };
  /* engine.motif_blocks.float_report: khối lặp 3 x 3 để tính cả đoạn trôi qua đường nối */
  function floatReport(cells, gauge) { const lim = M.float_limit[gauge]; const [mx, over] = longestFloat(tile3(cells), lim); return {limit: lim, max_float: mx, runs_over: over, ok: over === 0}; }
  function textCells(s) {
    const cols = []; const t = s.replace(/[^A-Z0-9 ]/g, '');
    t.split('').forEach((ch, i) => { const f = FONT[ch]; for (let c = 0; c < 5; c++) cols.push(Array.from({length: 7}, (_, r) => Number(f[r * 5 + c]))); if (i < t.length - 1) cols.push([0, 0, 0, 0, 0, 0, 0]); });
    return cols.length ? mk(7, cols.length, (x, y) => cols[x][y]) : null;
  }
  const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  /* Ảnh → lưới mũi (engine.motif_blocks.from_image: 24 kim, 2 màu, bỏ cụm 1 ô). Trang chia màu theo RGB, backend theo LAB. */
  function imageToBlock(img, needles) {
    const rows = Math.max(4, Math.min(200, Math.round(needles * img.height / Math.max(1, img.width))));
    const cv = document.createElement('canvas'); cv.width = needles; cv.height = rows; const x = cv.getContext('2d');
    x.imageSmoothingEnabled = true; x.drawImage(img, 0, 0, needles, rows);
    const d = x.getImageData(0, 0, needles, rows).data; const px = [];
    for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
    const lum = (p) => 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];
    let c = [px.reduce((a, p) => (lum(p) < lum(a) ? p : a)), px.reduce((a, p) => (lum(p) > lum(a) ? p : a))].map((p) => p.slice());
    let lab = [];
    for (let k = 0; k < 12; k++) {
      lab = px.map((p) => (dist2(p, c[0]) <= dist2(p, c[1]) ? 0 : 1));
      c = [0, 1].map((j) => { const s = [0, 0, 0]; let n = 0; px.forEach((p, i) => { if (lab[i] === j) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; n++; } }); return n ? s.map((v) => v / n) : c[j]; });
    }
    let g = mk(rows, needles, (xx, yy) => lab[yy * needles + xx]);
    g = g.map((row, yy) => row.map((v, xx) => { const nb = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([dy, dx]) => (g[yy + dy] || [])[xx + dx]).filter((z) => z != null); return nb.length && nb.every((z) => z !== v) ? nb[0] : v; }));
    const cnt = [0, 0]; g.forEach((r) => r.forEach((v) => cnt[v]++));
    const bgIdx = cnt[0] >= cnt[1] ? 0 : 1; const cells = g.map((r) => r.map((v) => (v === bgIdx ? 0 : 1)));
    const hex = (p) => '#' + p.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    return {cells, colors: [hex(c[bgIdx]), hex(c[1 - bgIdx])], width: needles, height: rows};
  }
  /* Họa tiết engine vẽ (frontend/src/lib/knit/design.ts) → lấy mẫu giữa mỗi ô (ước lượng) */
  function engineCells(motif, W, H) {
    if (typeof document === 'undefined') return null;
    const cs = 8; const cv = document.createElement('canvas'); cv.width = W * cs; cv.height = H * cs;
    let x = null; try { x = cv.getContext('2d'); } catch (e) { x = null; } if (!x || !x.getImageData) return null;
    const w = cv.width, h = cv.height, u = w / 40; const P = ['#000000', '#ffffff'];
    x.fillStyle = P[0]; x.fillRect(0, 0, w, h);
    const grid = (step, fn) => { for (let yy = step / 2, row = 0; yy < h + step; yy += step, row++) for (let xx = row % 2 ? step : step / 2; xx < w + step; xx += step) fn(xx, yy, row); };
    const dia = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); x.fill(); };
    if (motif === 'snow') { x.strokeStyle = P[1]; x.lineWidth = u * 0.55; x.lineCap = 'round'; grid(u * 7, (cx, cy) => { const R2 = u * 2.3; for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + R2 * Math.cos(a), cy + R2 * Math.sin(a)); x.stroke(); } }); }
    else if (motif === 'diamond') grid(u * 5.5, (cx, cy) => { dia(cx, cy, u * 2.2, P[1]); dia(cx, cy, u * 1.1, P[0]); });
    else if (motif === 'stripe') { for (let yy = 0, i = 0; yy < h; yy += u * 1.6, i++) { x.fillStyle = P[i % 2]; x.fillRect(0, yy, w, u * 1.6 + 1); } }
    else if (motif === 'check') { const s = u * 3; for (let yy = 0; yy < h; yy += s) for (let xx = 0; xx < w; xx += s) { x.fillStyle = (xx / s + yy / s) % 2 ? P[1] : P[0]; x.fillRect(xx, yy, s + 1, s + 1); } }
    else if (motif === 'heart') grid(u * 6, (cx, cy) => { const r = u * 1.1; x.fillStyle = P[1]; x.beginPath(); x.arc(cx - r * 0.9, cy - r * 0.3, r, 0, Math.PI * 2); x.arc(cx + r * 0.9, cy - r * 0.3, r, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(cx - r * 1.9, cy - r * 0.1); x.lineTo(cx, cy + r * 2); x.lineTo(cx + r * 1.9, cy - r * 0.1); x.closePath(); x.fill(); });
    else if (motif === 'flower') grid(u * 6.5, (cx, cy) => { const r = u * 0.95; x.fillStyle = P[1]; for (let k = 0; k < 5; k++) { const a = (k * Math.PI * 2) / 5; x.beginPath(); x.arc(cx + r * 1.1 * Math.cos(a), cy + r * 1.1 * Math.sin(a), r * 0.75, 0, Math.PI * 2); x.fill(); } });
    else return null;
    const d = x.getImageData(0, 0, w, h).data;
    return mk(H, W, (xx, yy) => (d[((yy * cs + cs / 2) * w + xx * cs + cs / 2) * 4] > 127 ? 1 : 0));
  }

  /* ---------- Một lượt nghĩ ---------- */
  const BO = ['polo', 'cuff', 'hemband'];
  const PIECE_VN = {polo: 'Bo cổ polo', cuff: 'Bo tay', body: 'Thân áo', vest: 'Áo sát nách', uneck: 'Cổ U', vneck: 'Cổ V', front: 'Thân trước', back: 'Thân sau', sleeve: 'Tay áo', placket: 'Nẹp', hemband: 'Bo gấu', scarf: 'Khăn quàng', free: 'Tự đặt khổ'};
  const MOTIF_VN = {text: 'Chữ', snow: 'Bông tuyết', diamond: 'Thoi', stripe: 'Sọc ngang', check: 'Caro', heart: 'Trái tim', flower: 'Hoa nhí'};
  function think(raw, opts) {
    const o = opts || {};
    const it = enrich(raw, rulesParse(raw));
    it.conf = confidence(it);
    const gauge = it.gauge || '12G'; const W = 48, H = 24;
    const cands = KHO.recs.filter((r) => r.cells).slice(0, 12).map((r) => r.id);
    let cells = null, src = null, rec = null, fl = null;
    const drawn = it.missing.length && o.drawn ? o.drawn : null;
    if (drawn) { rec = drawn; src = 'draw'; }
    else if (it.blockId) { rec = KHO.recs.find((r) => r.id === it.blockId); src = 'block'; }
    if (rec && rec.cells) { cells = mk(Math.max(H, drawn ? rec.height : 0), W, (x, y) => rec.cells[y % rec.height][x % rec.width]); fl = rec.float && rec.float[gauge] ? rec.float[gauge] : floatReport(rec.cells, gauge); }
    else if (it.text) { const tc = textCells(it.text); src = 'text'; if (tc) { cells = mk(H, W, () => 0); const x0 = Math.max(0, (W - tc[0].length) >> 1), y0 = (H - 7) >> 1; tc.forEach((r, y) => r.forEach((v, x) => { if (x0 + x < W) cells[y0 + y][x0 + x] = v; })); fl = floatReport(tc, gauge); } }
    else if (it.motifFound && it.motif) { src = 'engine'; rec = M.seeds.find((r) => r.motif === it.motif) || null; cells = engineCells(it.motif, W, H); if (cells) { const [mx, over] = longestFloat(cells, M.float_limit[gauge]); fl = {limit: M.float_limit[gauge], max_float: mx, runs_over: over, ok: over === 0, est: true}; } }
    const bo = it.piece && BO.includes(it.piece);
    const ref = drawn ? drawn.id : it.blockId || (it.motifFound ? it.motif : null);
    const recipe = {piece: it.piece || 'body', gauge, profile: 'tech_profiles/' + gauge, motif: it.motifFound ? it.motif : null, block_id: drawn ? drawn.id : it.blockId, text: it.text,
      colors: it.colors.slice(0, 2), zones: (bo ? [{zone: 'bo', block: 'rib_1x1', op: 'repeat'}] : []).concat(ref ? [{zone: it.text ? 'chu' : 'hoa_van', ref, op: it.text ? 'insert' : 'repeat'}] : [])};
    const ck = [{k: 'JSON hợp lệ', s: 'ok'}];
    if (it.missing.length && drawn) ck.push({k: 'Họa tiết trong kho', s: 'warn', v: 'chưa có · dùng bản tự vẽ'});
    else if (it.missing.length) ck.push({k: 'Họa tiết trong kho', s: 'bad', v: 'chưa có: ' + it.missing.join(', ')});
    else if (!it.motifFound) ck.push({k: 'Có họa tiết', s: 'warn', v: 'câu chưa nói họa tiết'});
    else ck.push({k: 'Họa tiết trong kho', s: 'ok', v: rec ? rec.name : MOTIF_VN[it.motif] || ''});
    if (it.leftover.length) ck.push({k: 'Hiểu hết câu', s: 'warn', v: 'chưa hiểu: ' + it.leftover.join(', ') + ' · luật thử'});
    if (fl) ck.push({k: 'Float ≤ ' + fl.limit + ' mũi', s: fl.ok ? 'ok' : (fl.est ? 'warn' : 'bad'), v: 'dài nhất ' + fl.max_float + (fl.est ? ' · ước lượng' : '') + ' · ngưỡng số tạm'});
    if (it.text) { const bad = it.text.replace(/[A-Z0-9 ]/g, ''); if (bad) ck.push({k: 'Chữ A–Z 0–9', s: 'bad', v: bad}); if (gauge === '7G') ck.push({k: 'Cỡ kim hợp chữ', s: 'warn', v: 'chữ 7 hàng hợp 12G'}); }
    ck.push({k: 'Option Line', s: 'warn', v: 'chưa thử trên KnitPaint'});
    const srcs = [{n: 'Hồ sơ ' + gauge, l: 'pending_workshop'}];
    if (rec) srcs.push({n: rec.name, l: labelOf(rec)});
    if (it.missing.length && !drawn) srcs.push({n: it.missing.join(', '), l: 'external_unverified'});
    const order = LABELS(); const label = srcs.reduce((a, s) => (order.indexOf(s.l) > order.indexOf(a) ? s.l : a), order[0]);
    /* SPEC-BONAO-01 2.3: nhãn external_unverified (ảnh tải lên, bản tự vẽ chưa duyệt) không tự xuất .DAT */
    const hardBad = ck.some((c) => c.s === 'bad') || label === 'external_unverified';
    const state = it.missing.length && !drawn ? 'missing' : drawn ? 'drawn' : hardBad ? 'blocked' : (!it.motifFound || it.leftover.length) ? 'ask' : 'ok';
    const blocked = hardBad || state === 'ask'; /* chưa rõ câu thì chưa cho xuất */
    return {raw, it, gauge, cands, cells, src, rec, recipe, ck, srcs, label, blocked, state, drawn, cols: it.colors.slice(0, 2)};
  }

  /* ---------- Vẽ bảng ---------- */
  const chip = (t, cls) => '<span class="bn-chip ' + (cls || '') + '">' + t + '</span>';
  const bar = (v, cls) => '<span class="bn-bar ' + (cls || '') + '"><i style="width:' + Math.round(Math.max(0, Math.min(1, v)) * 100) + '%"></i></span>';
  const n2 = (v) => (+v).toFixed(2);
  const SW = (hex) => '<b style="background:' + hex + '"></b>';
  const uploadBox = (name) => '<label class="bn-up"><input type="file" accept="image/*" data-name="' + esc(name) + '"><span>＋ Ảnh “' + esc(name) + '” → lưới mũi</span></label>';
  const PANEL = {
    y: (r) => { const it = r.it; const c = [];
      c.push(it.piece ? chip('Mảnh · ' + esc(PIECE_VN[it.piece] || it.piece)) : chip('Mảnh · ?', 'dim'));
      c.push(it.gauge ? chip('Kim · ' + it.gauge) : chip('Kim · 12G mặc định', 'dim'));
      it.colorNames.forEach((n, i) => c.push(chip(SW(it.colors[i]) + esc(n), 'col')));
      if (it.text) c.push(chip('Chữ · ' + esc(it.text)));
      if (it.motifFound && it.motif && !it.blockId) c.push(chip('Họa tiết · ' + esc(MOTIF_VN[it.motif])));
      it.unknown.forEach((u) => c.push(chip(esc(u) + ' · luật chưa có', 'bad')));
      return '<div class="bn-chips">' + c.join('') + '</div><div class="bn-sub">bộ luật · độ chắc ' + it.conf + '</div>'; },
    f: (r) => { const it = r.it; const c = [];
      c.push('<div class="bn-sub">phần câu bộ luật chưa dùng</div><div class="bn-mono">' + (esc(it.residual) || '—') + '</div>');
      if (it.fixes.length) c.push('<div class="bn-chips">' + it.fixes.map((x) => chip(esc(x), 'hl')).join('') + '</div>');
      if (it.missing.length) c.push('<div class="bn-chips">' + it.missing.map((x) => chip('Kho chưa có · ' + esc(x), 'bad')).join('') + '</div>');
      if (it.leftover.length) c.push('<div class="bn-chips">' + it.leftover.map((x) => chip('chưa hiểu · ' + esc(x), 'warn')).join('') + '</div>');
      return c.join(''); },
    s: (r) => { const it = r.it; const F = M.freeform; const rows = it.allHits;
      const body = rows.length ? rows.map((h) => '<tr class="' + (h.score >= F.auto ? 'pick' : h.score >= F.suggest ? '' : 'low') + '"><td>' + esc(h.rec.name) + (h.matched && h.via === 'phrase' && h.phrase > 0 ? '<small>' + esc(h.matched) + '</small>' : '') + '</td><td>' + bar(h.phrase, 'a') + '</td><td>' + bar(h.bm25, 'b') + '</td><td class="num">' + n2(h.score) + '</td></tr>').join('') : '<tr class="low"><td colspan="4">không khối nào khớp</td></tr>';
      const thr = '<div class="bn-thr"><span style="left:' + F.suggest * 100 + '%">gợi ý ' + F.suggest + '</span><span style="left:' + F.auto * 100 + '%">chọn ' + F.auto + '</span>' + (rows[0] ? '<i style="left:' + Math.min(100, rows[0].score * 100) + '%"></i>' : '') + '</div>';
      const miss = it.missing.length ? '<div class="bn-miss"><b>Kho chưa có: ' + esc(it.missing.join(', ')) + '</b>' + (r.drawn ? '<span class="bn-sub">đang dùng bản tự vẽ</span>' : '<span class="bn-draw" data-q="' + esc(it.missing[0]) + '"></span>') + uploadBox(it.missing[0]) + '</div>' : '';
      return '<table class="bn-tb"><thead><tr><th>Kho (' + KHO.recs.length + ')</th><th>Cụm từ gọi</th><th>BM25</th><th></th></tr></thead><tbody>' + body + '</tbody></table>' + thr + '<div class="bn-sub">theo nghĩa: tắt (cần Ollama ở máy xưởng)</div>' + miss; },
    m: (r) => { const it = r.it;
      return '<div class="bn-sub">model chỉ được chọn 1 trong ' + r.cands.length + ' mã kho, hoặc null</div><div class="bn-chips">' + r.cands.map((id) => chip(esc(id), id === it.blockId ? 'hl' : 'dim')).join('') + '</div>' +
        '<div class="bn-route"><span class="off">Model · tắt</span><span class="on">Bộ luật · dùng</span></div>'; },
    j: (r) => '<pre class="bn-json">' + esc(JSON.stringify(r.recipe, null, 1)) + '</pre>',
    k: (r) => '<ul class="bn-ck">' + r.ck.map((c) => '<li class="' + c.s + '"><i></i><span>' + esc(c.k) + '</span>' + (c.v ? '<small>' + esc(c.v) + '</small>' : '') + '</li>').join('') + '</ul>' +
      '<div class="bn-gate ' + (r.blocked ? 'bad' : 'ok') + '">' + (r.state === 'ask' ? 'Khóa xuất · cần hỏi lại' : r.blocked ? 'Khóa xuất .DAT' : 'Cho xuất .DAT') + '</div>',
    g: (r) => (r.cells ? '<canvas class="bn-cv" width="480" height="240" aria-label="Lưới mũi xem trước"></canvas><div class="bn-sub">48 kim · ' + ({engine: 'engine vẽ, lấy mẫu theo ô', text: 'font 5×7', draw: 'bản tự vẽ', block: 'khối kho'}[r.src] || '') + '</div>' : '<div class="bn-empty">Chưa có lưới</div>'),
    n: (r) => '<div class="bn-chips">' + r.srcs.map((s) => chip(esc(s.n) + ' · ' + esc(M.labels[s.l] || s.l), s.l === r.label ? 'hl' : 'dim')).join('') + '</div>' +
      '<div class="bn-label l' + LABELS().indexOf(r.label) + '">' + esc(M.labels[r.label] || r.label) + '<small>' + r.label + '</small></div>' +
      (r.rec && r.rec.cells && r.src !== 'draw' ? '<button type="button" class="btn sm bn-ok"' + (r.blocked || LOCAL.verified[r.rec.id] ? ' disabled' : '') + ' data-id="' + esc(r.rec.id) + '">' + (LOCAL.verified[r.rec.id] ? 'Đã dệt đạt' : 'Thợ xác nhận đã dệt đạt') + '</button>' : '') +
      (r.drawn ? '<button type="button" class="btn sm bn-keep">Thêm bản vẽ vào kho</button>' : ''),
  };
  function paint(cv, r) {
    const G = r.cells; const H = G.length, W = G[0].length; let ctx = null; try { ctx = cv.getContext('2d'); } catch (e) { ctx = null; } if (!ctx || !ctx.fillRect) return;
    const cols = r.drawn && r.drawn.colors ? r.drawn.colors : r.cols;
    const A = r.src === 'draw' ? 47 / 67 : 1; // bản tự vẽ xem theo tỉ lệ vải (mũi rộng hơn cao)
    const cs = Math.floor(Math.min(cv.width / W, cv.height / (H * A))); const ch = cs * A; cv.width = W * cs; cv.height = Math.round(H * ch);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { ctx.fillStyle = cols[G[y][x]] || cols[0]; ctx.fillRect(x * cs, Math.round(y * ch), cs, Math.ceil(ch)); ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.strokeRect(x * cs + 0.5, Math.round(y * ch) + 0.5, cs - 1, Math.max(1, Math.round(ch) - 1)); }
  }
  const STEPS = ['y', 'f', 's', 'm', 'j', 'k', 'g', 'n'];
  const VERDICT = {ok: ['ok', 'Đạt'], ask: ['warn', 'Cần hỏi lại'], missing: ['bad', 'Chưa có trong kho'], blocked: ['bad', 'Chặn'], drawn: ['warn', 'Tự vẽ · chưa dệt thử']};
  let running = 0; let last = null;
  async function show(r, id) {
    root.querySelectorAll('.bn-node').forEach((n) => n.classList.remove('on', 'done', 'bad', 'warn'));
    root.querySelectorAll('.bn-panel').forEach((p) => { p.classList.remove('on'); p.querySelector('.bn-body').innerHTML = ''; });
    $('.bn-verdict').innerHTML = '';
    for (const st of STEPS) {
      if (id !== running) return;
      const node = root.querySelector('.bn-node[data-st="' + st + '"]'); const pn = root.querySelector('.bn-panel[data-st="' + st + '"]');
      node.classList.add('on'); pn.querySelector('.bn-body').innerHTML = PANEL[st](r); pn.classList.add('on');
      if (st === 'g' && r.cells) paint(pn.querySelector('canvas'), r);
      await wait(340);
      const bad = (st === 'k' && r.blocked) || ((st === 'f' || st === 's') && r.it.missing.length && !r.drawn);
      const warn = (st === 'f' && (r.it.leftover.length || r.drawn)) || st === 'm';
      node.classList.remove('on'); node.classList.add(bad ? 'bad' : warn ? 'warn' : 'done');
    }
    const [cls, txt] = VERDICT[r.state];
    $('.bn-verdict').innerHTML = '<b class="' + cls + '">' + txt + '</b>' + (r.state === 'missing' ? ' · khóa xuất .DAT, tải ảnh để thêm vào kho' : r.state === 'ask' ? ' · ' + (r.it.leftover.length ? 'còn từ chưa hiểu' : 'chưa nói họa tiết') : ' · ' + esc(M.labels[r.label] || r.label) + (r.state === 'drawn' && r.blocked ? ' · khóa xuất .DAT' : ''));
    loopPulse(r.state === 'missing' ? [2] : [2, 3, 4]);
    if (r.state === 'missing') tryDraw(r, id);
  }
  async function run(opts) {
    const raw = $('.bn-q').value.trim(); if (!raw) { $('.bn-q').focus(); return; }
    if (!M) { await ready; if (!M) return; }
    const id = ++running; const r = think(raw, opts); last = r;
    await show(r, id);
  }

  /* ---------- Điểm nhúng tự vẽ (brain-draw.js, luồng tự vẽ) ---------- */
  let drawLoad = null;
  function loadDraw() {
    if (window.KnitDraw) return Promise.resolve(window.KnitDraw);
    if (!drawLoad) drawLoad = new Promise((res) => { const s = document.createElement('script'); s.src = 'brain-draw.js'; s.onload = () => res(window.KnitDraw || null); s.onerror = () => res(null); document.head.appendChild(s); });
    return drawLoad;
  }
  async function tryDraw(r, id) {
    const slot = root.querySelector('.bn-draw'); const D = await loadDraw();
    if (!D || typeof D.draw !== 'function' || id !== running) return;
    if (slot) slot.innerHTML = '<span class="bn-sub">đang tự vẽ…</span>';
    let out = null; try { out = await D.draw(r.it.missing[0], {gauge: r.gauge, colors: r.cols}); } catch (e) { out = null; }
    if (id !== running) return;
    if (!out || !Array.isArray(out.cells) || !out.cells.length || !Array.isArray(out.cells[0])) { if (slot) slot.innerHTML = '<span class="bn-sub">chưa tự vẽ được</span>'; return; }
    const drawn = {id: 'draw-' + fold(r.it.missing[0]).replace(/ /g, '-').slice(0, 30), name: out.name || r.it.missing[0], aliases: [], motif: null, cells: out.cells,
      colors: Array.isArray(out.colors) && out.colors.length >= 2 ? out.colors : r.cols, width: out.cells[0].length, height: out.cells.length,
      label: M.labels[out.label] ? out.label : 'synthetic_draft', tags: ['tự vẽ']};
    run({drawn});
  }

  /* ---------- Vòng học, kho ---------- */
  function loopPulse(seq) {
    const ring = root.querySelectorAll('.bn-loop .lp'); ring.forEach((n) => n.classList.remove('pulse'));
    let i = 0; const step = () => { if (i >= seq.length) return; const n = ring[seq[i]]; if (n) n.classList.add('pulse'); i++; setTimeout(step, reduce ? 0 : 320); }; step();
  }
  function drawKho() {
    const el = $('.bn-kho'); if (!el || !KHO) return;
    $('.bn-mem').textContent = String(Object.keys(LOCAL.verified).length + LOCAL.blocks.length);
    el.innerHTML = KHO.recs.map((r) => '<span class="bn-kb l' + LABELS().indexOf(labelOf(r)) + '" title="' + esc(r.name + ' · ' + M.labels[labelOf(r)]) + '">' + (r.cells ? '<canvas width="36" height="36" data-id="' + esc(r.id) + '"></canvas>' : '<em>' + esc(MOTIF_VN[r.motif] || '') + '</em>') + '<small>' + esc(r.name) + '</small></span>').join('');
    el.querySelectorAll('canvas').forEach((cv) => {
      const r = KHO.recs.find((x) => x.id === cv.dataset.id); let ctx = null; try { ctx = cv.getContext('2d'); } catch (e) { ctx = null; } if (!ctx || !ctx.fillRect || !r) return;
      const s = Math.max(1, Math.floor(36 / Math.max(r.width, r.height)));
      for (let y = 0; y < 36; y++) for (let x = 0; x < 36; x++) { const v = r.cells[Math.floor(y / s) % r.height][Math.floor(x / s) % r.width]; ctx.fillStyle = (r.colors && r.colors.length ? r.colors : M.seed_colors)[v] || '#888'; ctx.fillRect(x, y, 1, 1); }
    });
  }
  function addBlock(rec) { LOCAL.blocks.push(rec); saveLocal(); buildKho(); drawKho(); loopPulse([6, 0, 1, 2]); run(); }
  function addImage(file, name) {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const b = imageToBlock(img, 24);
      addBlock({id: 'img-' + fold(name).replace(/ /g, '-').slice(0, 30) + '-' + Date.now().toString(36), name, aliases: [], motif: null, cells: b.cells, colors: b.colors, width: b.width, height: b.height,
        label: 'external_unverified', tags: ['ảnh'], float: {'7G': floatReport(b.cells, '7G'), '12G': floatReport(b.cells, '12G')}});
    };
    img.src = url;
  }
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.classList.contains('bn-run')) { run(); return; }
    if (t.classList.contains('bn-ex')) { $('.bn-q').value = t.textContent; run(); return; }
    if (t.classList.contains('bn-kq-run')) { ask(); return; }
    if (t.classList.contains('bn-kq-ex')) { $('.bn-kq').value = t.textContent; ask(); return; }
    if (t.classList.contains('bn-ok') && t.dataset.id) { LOCAL.verified[t.dataset.id] = new Date().toISOString(); saveLocal(); drawKho(); t.disabled = true; t.textContent = 'Đã dệt đạt'; loopPulse([4, 5, 6, 0, 1, 2]); return; }
    if (t.classList.contains('bn-keep') && last && last.drawn) { const d = last.drawn; addBlock({...d, id: d.id + '-' + Date.now().toString(36), float: {'7G': floatReport(d.cells, '7G'), '12G': floatReport(d.cells, '12G')}}); return; }
  });
  root.addEventListener('change', (e) => { const f = e.target; if (f.matches && f.matches('.bn-up input') && f.files && f.files[0]) addImage(f.files[0], f.dataset.name); });
  root.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !e.target.classList) return; if (e.target.classList.contains('bn-q')) { e.preventDefault(); run(); } else if (e.target.classList.contains('bn-kq')) { e.preventDefault(); ask(); } });

  /* ---------- Hỏi kiến thức kỹ thuật (brain_kb.js) ---------- */
  async function ask() {
    const q = $('.bn-kq').value.trim(); const out = $('.bn-kres'); if (!q || !out) return;
    if (!window.BrainKB) { out.innerHTML = '<div class="bn-empty">Chưa nạp được kho tri thức</div>'; return; }
    out.innerHTML = '<div class="bn-sub">đang nạp kho tri thức…</div>';
    try { await window.BrainKB.load(); } catch (err) { out.innerHTML = '<div class="bn-empty">Chưa nạp được kho tri thức</div>'; return; }
    const r = window.BrainKB.search(q, 5);
    out.innerHTML = (r.ex.length ? '<div class="bn-chips">' + r.ex.slice(0, 8).map((x) => chip('+ ' + esc(x), 'dim')).join('') + '</div>' : '') +
      (r.hits.length ? '<ol class="bn-kh">' + r.hits.map((h, i) => '<li class="' + (i === 0 ? 'top' : '') + '"><div class="bn-kh-h"><span class="bn-dot t-' + h.doc.tr + '" title="' + esc(h.doc.tr + ' · ' + window.BrainKB.note(h.doc.tr)) + '"></span><code>' + esc(h.doc.c) + '</code></div>' +
        '<div class="bn-kh-x">' + esc(h.doc.x.replace(/\s+/g, ' ').slice(0, 220)) + (h.doc.x.length > 220 ? '…' : '') + '</div>' +
        '<div class="bn-kh-s"><span>BM25 #' + (h.bm25 || '–') + '</span><span>vector #' + (h.vector || '–') + '</span><span>RRF #' + h.fused + '</span><span>rerank ' + n2(h.score) + '</span>' + (h.doc.b ? '<span class="dn">bản cũ ' + h.doc.b + '</span>' : '') + '</div></li>').join('') + '</ol>' : '<div class="bn-empty">Không tìm thấy đoạn nào</div>') +
      '<div class="bn-sub">' + window.BrainKB.size() + ' đoạn · ' + Math.round(r.ms) + ' ms · vector n-gram + rerank từ khóa (bản offline, chưa có model ONNX)</div>';
  }

  /* ---------- Nạp ---------- */
  const ready = fetch('data/brain_motifs.json').then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((j) => {
    M = j; STOP = new Set(M.index.stopwords);
    LOCAL.blocks = (LOCAL.blocks || []).filter((b) => b && b.cells && b.name);
    buildKho(); drawKho();
  }).catch(() => { const v = $('.bn-verdict'); if (v) v.textContent = 'Chưa nạp được dữ liệu kho.'; });
  fetch('data/brain.json').then((r) => (r.ok ? r.json() : null)).then((j) => {
    const el = $('.bn-prog'); if (!el || !j || !Array.isArray(j.rows)) return;
    el.innerHTML = j.rows.map((x) => '<span class="bn-pg ' + (x.state === 'Hoàn thành' ? 'ok' : x.state === 'Chặn' ? 'bad' : 'warn') + '" title="' + esc(x.note || '') + '"><i></i>' + esc(x.title) + '<small>' + esc(x.state) + '</small></span>').join('') +
      (j.updated ? '<span class="bn-sub">cập nhật ' + esc(j.updated) + '</span>' : '');
  }).catch(() => { /* giữ trống */ });
  window.__brain = {think: (q, o) => think(q, o), ready};
})();
