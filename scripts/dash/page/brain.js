/* Dash Knit, tab "Bộ não AI": phòng thử tư duy của Bộ não (bản demo mô phỏng, chạy trong trình duyệt).
   Nguồn trong repo: scripts/dash/page/. Không gọi backend; logic tách ý, kho mẫu, tìm kiếm, bộ kiểm là bản
   thu nhỏ của backend/app/ai/rules.py, backend/engine/subpatterns.py, presets/machines.json và
   docs/bo-nao/dac-ta-engine-boi-canh-va-fine-tune.html. Khi 2 luồng Bộ não có API thật thì thay hàm think(). */
(() => {
  const root = document.getElementById('brain');
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const flat = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

  /* Font 5x7 A–Z 0–9 (engine/subpatterns.py _FONT_5X7). */
  const FONT = {"A":"01110100011000111111100011000110001","B":"11110100011000111110100011000111110","C":"01110100011000010000100001000101110","D":"11110100011000110001100011000111110","E":"11111100001000011110100001000011111","F":"11111100001000011110100001000010000","G":"01110100011000010111100011000101111","H":"10001100011000111111100011000110001","I":"01110001000010000100001000010001110","J":"00111000100001000010000101001001100","K":"10001100101010011000101001001010001","L":"10000100001000010000100001000011111","M":"10001110111010110101100011000110001","N":"10001110011010110011100011000110001","O":"01110100011000110001100011000101110","P":"11110100011000111110100001000010000","Q":"01110100011000110001101011001001101","R":"11110100011000111110101001001010001","S":"01111100001000001110000010000111110","T":"11111001000010000100001000010000100","U":"10001100011000110001100011000101110","V":"10001100011000110001100010101000100","W":"10001100011000110101101011101110001","X":"10001100010101000100010101000110001","Y":"10001100010101000100001000010000100","Z":"11111000010001000100010001000011111","0":"01110100011001110101110011000101110","1":"00100011000010000100001000010001110","2":"01110100010000100010001000100011111","3":"11110000010000101110000010000111110","4":"00010001100101010010111110001000010","5":"11111100001111000001000011000101110","6":"00110010001000011110100011000101110","7":"11111000010001000100010000100001000","8":"01110100011000101110100011000101110","9":"01110100011000101111000010001001100"," ":"00000000000000000000000000000000000"};

  /* Kho mẫu thu nhỏ: 9 mẫu con của backend/engine/subpatterns.py, thêm bí danh từ rules.py. */
  const tile = (rows) => rows.map((r) => r.split('').map(Number));
  const mk = (h, w, f) => Array.from({length: h}, (_, y) => Array.from({length: w}, (_, x) => f(x, y)));
  const KHO = [
    {id: 'rib_1x1', name: 'Bo 1x1', kind: 'stitch', alias: 'bo 1x1 bo thun rib 1x1 bo', tags: 'bo cau truc', g: ['7G', '12G'], t: tile(['01'])},
    {id: 'rib_2x2', name: 'Bo 2x2', kind: 'stitch', alias: 'bo 2x2 rib 2x2 bo doi', tags: 'bo cau truc', g: ['7G', '12G'], t: tile(['0011'])},
    {id: 'cable_simple', name: 'Vặn thừng', kind: 'stitch', alias: 'van thung thung cable', tags: 'cau truc', g: ['7G', '12G'], t: mk(8, 6, (x, y) => (x === 0 || x === 5 ? 1 : (y === 4 ? 2 : 0)))},
    {id: 'jq_checker', name: 'Caro', kind: 'color', alias: 'caro ca ro ke o o vuong checker', tags: 'jacquard hinh hoc', g: ['7G', '12G'], t: mk(4, 4, (x, y) => ((y < 2) === (x >= 2) ? 1 : 0))},
    {id: 'jq_diamond', name: 'Thoi', kind: 'color', alias: 'thoi qua tram kim cuong argyle', tags: 'jacquard hinh hoc', g: ['7G', '12G'], t: mk(8, 8, (x, y) => (Math.abs(x - 3.5) + Math.abs(y - 3.5) <= 3 ? 1 : 0))},
    {id: 'jq_zigzag', name: 'Zigzag', kind: 'color', alias: 'zigzag ziczac chu chi rang cua', tags: 'jacquard hinh hoc', g: ['7G', '12G'], t: mk(8, 8, (x, y) => ((((x - Math.min(y, 8 - y)) % 8) + 8) % 8 < 2 ? 1 : 0))},
    {id: 'jq_dots', name: 'Chấm', kind: 'color', alias: 'cham cham bi mat chim bi', tags: 'jacquard hinh hoc', g: ['7G', '12G'], t: mk(4, 4, (x, y) => ((x === 1 && y === 1) || (x === 3 && y === 3) ? 1 : 0))},
    {id: 'jq_stripes', name: 'Sọc dọc', kind: 'color', alias: 'soc soc doc ke soc van stripe', tags: 'jacquard hinh hoc soc', g: ['7G', '12G'], t: tile(['0011'])},
    {id: 'text_bold_7', name: 'Chữ 7 hàng', kind: 'text', alias: 'chu logo ten text', tags: 'chu jacquard', g: ['12G'], t: null},
  ];
  KHO.forEach((k) => { k.doc = flat(k.name) + ' ' + k.alias + ' ' + k.tags; });
  /* Hồ sơ máy (presets/machines.json, float_max_stitches, số tạm chờ xưởng). */
  const PROFILE = {'7G': {lmax: 4, range: '3–5'}, '12G': {lmax: 6, range: '5–7'}};
  /* Từ khóa viết có dấu; câu gõ không dấu thì so trên dạng bỏ dấu (như rules.py, tránh lẫn "tim" và "tím"). */
  const PIECES = [['bo cổ', 'polo', 'Bo cổ polo'], ['cổ polo', 'polo', 'Bo cổ polo'], ['polo', 'polo', 'Bo cổ polo'], ['bo tay', 'cuff', 'Bo tay'], ['cổ tay', 'cuff', 'Bo tay'],
    ['sát nách', 'vest', 'Áo sát nách'], ['ba lỗ', 'vest', 'Áo sát nách'], ['gi lê', 'vest', 'Áo sát nách'], ['cổ v', 'vneck', 'Cổ V'], ['thân trước', 'front', 'Thân trước'],
    ['thân sau', 'back', 'Thân sau'], ['tay áo', 'sleeve', 'Tay áo'], ['bo gấu', 'hemband', 'Bo gấu'], ['khăn', 'scarf', 'Khăn'], ['thân áo', 'body', 'Thân áo'], ['áo len', 'body', 'Thân áo']];
  const BO = ['polo', 'cuff', 'hemband'];
  const COLORS = [['xanh navy', 'Navy', '#1f3a5f'], ['xanh dương', 'Xanh biển', '#1d4e89'], ['xanh biển', 'Xanh biển', '#1d4e89'], ['xanh lá', 'Xanh lá', '#2f6b3a'], ['xanh rêu', 'Xanh rêu', '#2f5d50'],
    ['đỏ đô', 'Đỏ đô', '#8a1f2b'], ['đỏ', 'Đỏ', '#b3362f'], ['trắng', 'Trắng', '#f6f5ef'], ['đen', 'Đen', '#1d1d1f'], ['vàng', 'Vàng', '#d9a441'], ['kem', 'Kem', '#efe6d2'],
    ['hồng', 'Hồng', '#e9b8c8'], ['xám', 'Xám', '#8a8f98'], ['nâu đất', 'Nâu', '#6b4226'], ['nâu', 'Nâu', '#6b4226'], ['cam', 'Cam', '#e07b39'], ['tím', 'Tím', '#9b7fcf'], ['be', 'Be', '#d8c3a5'], ['navy', 'Navy', '#1f3a5f']];
  /* Họa tiết người dùng hay nhắc mà kho chưa có (rules.py UNSUPPORTED_MOTIFS và MOTIF_WORDS ngoài kho). */
  const NOTIN = ['tuần lộc', 'rồng', 'con vật', 'chim', 'mèo', 'chó', 'cây thông', 'người tuyết', 'chữ thập', 'lá cây', 'ngôi sao', 'sao', 'bông tuyết', 'hoa tuyết', 'trái tim', 'hoa'];
  const LABELS = ['verified_workshop', 'knitpaint_package', 'pending_workshop', 'synthetic_draft', 'external_unverified'];
  const LBL_VN = {verified_workshop: 'Xưởng đã dệt đạt', knitpaint_package: 'Tài liệu KnitPaint', pending_workshop: 'Số tạm, chờ xưởng', synthetic_draft: 'Biến thể tổng hợp', external_unverified: 'Chưa kiểm chứng'};

  const word = (hay, w) => { const m = new RegExp('(^|[^\\p{L}\\p{N}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '(?![\\p{L}\\p{N}])', 'u').exec(hay); return m ? {i: m.index + m[1].length, n: m[0].length - m[1].length} : null; };

  /* Bộ nhớ xưởng của phiên demo: mẫu thợ đã duyệt (localStorage, chỉ trên máy này). */
  const MEMKEY = 'dashknit.brain.mem';
  let MEM = []; try { MEM = JSON.parse(localStorage.getItem(MEMKEY) || '[]'); } catch (e) { MEM = []; }
  const saveMem = () => { try { localStorage.setItem(MEMKEY, JSON.stringify(MEM.slice(-50))); } catch (e) { /* ignore */ } };

  /* 1. Tách ý */
  const VN = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/;
  function parse(raw) {
    const low = String(raw).normalize('NFC').toLowerCase();
    const acc = VN.test(low);
    const key = (w) => (acc ? w : flat(w));
    let hay = ' ' + (acc ? low : flat(low)) + ' ';
    const blank = (m) => { hay = hay.slice(0, m.i) + ' '.repeat(m.n) + hay.slice(m.i + m.n); };
    const take = (w) => { const m = word(hay, key(w)); if (m) blank(m); return m; };
    const out = {piece: null, gauge: null, colors: [], text: null, notin: []};
    const q = /["“”'‘’«](.+?)["“”'‘’»]/.exec(raw) || /(?:chữ|chu|logo|tên|ten)\s+([A-Z0-9][A-Z0-9 ]{0,15})(?![a-z])/.exec(raw);
    if (q) { out.text = flat(q[1]).toUpperCase().trim(); take(q[1].normalize('NFC').toLowerCase().trim()); take('chữ'); take('logo'); }
    for (const [w, id, lb] of PIECES) { if (take(w)) { out.piece = {id, label: lb}; PIECES.forEach((x) => { if (x[1] === id) take(x[0]); }); break; } }
    const g = /(^|[^0-9])(7|12)\s*g(?![a-z])|kim\s*(7|12)(?![0-9])/.exec(hay);
    if (g) { out.gauge = (g[2] || g[3]) + 'G'; hay = hay.replace(g[0], ' '.repeat(g[0].length)); }
    while (take('hoa văn')) { /* "hoa văn" là hoa văn nói chung, không phải hoa */ }
    for (const [w, lb, hex] of COLORS) {
      let m; while ((m = word(hay, key(w)))) {
        const bg = /(^|\s)n[eề]n\s*$/.test(hay.slice(Math.max(0, m.i - 6), m.i));
        blank(m);
        const dup = out.colors.find((c) => c.hex === hex);
        if (!dup) out.colors.push({label: lb, hex, bg}); else if (bg) dup.bg = true;
      }
    }
    out.colors.sort((a, b) => Number(b.bg) - Number(a.bg));
    for (const w of NOTIN) { if (take(w)) out.notin.push(w); }
    out.rest = flat(hay).replace(/[^a-z0-9]+/g, ' ').replace(/(^|\s)(ao|hinh|mau|nen|vien|co|kim|voi|va|cho|in|mot|la)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return out;
  }

  /* 2. Tìm trong kho: điểm từ khóa (BM25) + điểm nghĩa (mô phỏng bằng trigram ký tự) */
  const toks = (s) => flat(s).split(/[^a-z0-9]+/).filter((t) => t.length > 1 || /[0-9]/.test(t));
  const tri = (s) => { const v = new Map(); const x = '  ' + flat(s).replace(/[^a-z0-9]+/g, ' ') + '  '; for (let i = 0; i < x.length - 2; i++) { const k = x.substr(i, 3); v.set(k, (v.get(k) || 0) + 1); } return v; };
  const cos = (a, b) => { let d = 0, na = 0, nb = 0; a.forEach((v, k) => { na += v * v; if (b.has(k)) d += v * b.get(k); }); b.forEach((v) => { nb += v * v; }); return na && nb ? d / Math.sqrt(na * nb) : 0; };
  const DOCS = KHO.map((k) => toks(k.doc));
  const AVG = DOCS.reduce((s, d) => s + d.length, 0) / DOCS.length;
  function bm25(qt, i) {
    const d = DOCS[i]; let s = 0;
    for (const t of new Set(qt)) {
      const f = d.filter((x) => x === t).length; if (!f) continue;
      const n = DOCS.filter((x) => x.includes(t)).length;
      const idf = Math.log(1 + (DOCS.length - n + 0.5) / (n + 0.5));
      s += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * d.length / AVG));
    }
    return s;
  }
  function search(p) {
    const qs = [p.rest, p.text ? 'chu' : '', p.notin.join(' ')].join(' ').trim();
    const qt = toks(qs); const qv = tri(qs);
    const kw = KHO.map((_, i) => bm25(qt, i)); const mx = Math.max(...kw, 1e-9);
    return KHO.map((k, i) => ({k, kw: kw[i] / mx * (kw[i] > 0 ? 1 : 0), sem: cos(qv, tri(k.doc))}))
      .map((r) => ({...r, hy: 0.6 * r.kw + 0.4 * r.sem}))
      .sort((a, b) => b.hy - a.hy);
  }

  /* 3. Xếp hạng lại theo bối cảnh: cỡ kim, loại mảnh, bộ nhớ xưởng */
  function rerank(hits, p) {
    const sig = flat(p.rest + ' ' + (p.text ? 'chu' : ''));
    return hits.slice(0, 5).map((h) => {
      const why = []; let b = 0;
      if (p.gauge && !h.k.g.includes(p.gauge)) { b -= 0.2; why.push('lệch cỡ kim'); }
      if (p.piece && !BO.includes(p.piece.id) && h.k.kind === 'stitch' && h.k.id.startsWith('rib')) { b -= 0.15; why.push('bo không hợp mảnh'); }
      if (MEM.some((m) => m.block === h.k.id && m.sig === sig)) { b += 0.25; why.push('bộ nhớ xưởng'); }
      return {...h, b, sc: h.hy + b, why};
    }).sort((a, b) => b.sc - a.sc);
  }

  /* 4–6. Recipe, lưới, bộ kiểm */
  function grid(rec, W, H) {
    const G = mk(H, W, () => 0); const S = mk(H, W, () => -1);
    let y0 = 0;
    if (rec.bo) { const t = KHO.find((k) => k.id === rec.bo).t; for (let y = 0; y < 6; y++) for (let x = 0; x < W; x++) S[y][x] = t[0][x % t[0].length]; y0 = 7; }
    const blk = KHO.find((k) => k.id === rec.block);
    if (blk && blk.kind === 'text') {
      const s = (rec.text || '').replace(/[^A-Z0-9 ]/g, '');
      const cols = []; s.split('').forEach((ch, i) => { const f = FONT[ch]; for (let c = 0; c < 5; c++) cols.push(Array.from({length: 7}, (_, r) => Number(f[r * 5 + c]))); if (i < s.length - 1) cols.push([0, 0, 0, 0, 0, 0, 0]); });
      const x0 = Math.max(0, Math.floor((W - cols.length) / 2)); const yy = y0 + Math.max(1, Math.floor((H - y0 - 7) / 2));
      cols.forEach((col, i) => { if (x0 + i < W) col.forEach((v, r) => { if (yy + r < H) G[yy + r][x0 + i] = v; }); });
    } else if (blk && blk.kind === 'color') {
      for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) G[y][x] = blk.t[(y - y0) % blk.t.length][x % blk.t[0].length];
    } else if (blk && blk.kind === 'stitch') {
      for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) S[y][x] = blk.t[(y - y0) % blk.t.length][x % blk.t[0].length];
    }
    return {G, S, y0};
  }
  function maxFloat(G) {
    let best = 0;
    G.forEach((row) => { [0, 1].forEach((c) => { const pos = []; row.forEach((v, x) => { if (v === c) pos.push(x); }); for (let i = 1; i < pos.length; i++) best = Math.max(best, pos[i] - pos[i - 1] - 1); }); });
    return best;
  }
  function checks(rec, p, gr, top) {
    const out = [{k: 'JSON hợp lệ', s: 'ok'}];
    out.push(p.notin.length ? {k: 'Họa tiết trong kho', s: 'bad', v: p.notin.join(', ') + ' chưa có'} : {k: 'Họa tiết trong kho', s: top ? 'ok' : 'warn', v: top ? '' : 'dùng dự phòng'});
    const pr = PROFILE[rec.gauge]; const mf = maxFloat(gr.G.slice(gr.y0));
    out.push({k: 'Float ≤ ' + pr.lmax + ' mũi', s: mf <= pr.lmax ? 'ok' : 'bad', v: 'dài nhất ' + mf + ' · ngưỡng tạm ' + pr.range});
    if (rec.block === 'text_bold_7') {
      const bad = (p.text || '').replace(/[A-Z0-9 ]/g, '');
      if (!p.text) out.push({k: 'Có chữ để dệt', s: 'bad', v: 'chưa có chữ'});
      else if (bad) out.push({k: 'Chữ A–Z 0–9', s: 'bad', v: bad});
      if (rec.gauge === '7G') out.push({k: 'Cỡ kim hợp chữ', s: 'warn', v: 'chữ 7 hàng hợp 12G'});
    }
    out.push({k: 'Option Line', s: 'warn', v: 'chưa thử trên KnitPaint'});
    return out;
  }

  function think(raw) {
    const p = parse(raw);
    const hits = search(p);
    const rr = rerank(hits, p);
    const gauge = p.gauge || '12G';
    const isBo = p.piece && BO.includes(p.piece.id);
    let pick = rr.find((h) => h.k.kind !== 'stitch' || !isBo) || rr[0];
    if (p.text) pick = rr.find((h) => h.k.id === 'text_bold_7') || pick;
    const bare = !p.rest && !p.text && !p.notin.length;
    const found = (bare && isBo) || (!p.notin.length && pick && (pick.kw > 0 || pick.sem > 0.25));
    const block = bare && isBo ? 'rib_1x1' : (found ? pick.k.id : 'jq_diamond');
    const fg = p.colors.filter((c) => !c.bg); const bgc = p.colors.find((c) => c.bg);
    const cols = [bgc || fg[1] || {label: 'Kem', hex: '#efe6d2'}, fg[0] && fg[0] !== bgc ? fg[0] : {label: 'Navy', hex: '#1f3a5f'}];
    if (cols[0].hex === cols[1].hex) cols[1] = {label: 'Navy', hex: '#1f3a5f'};
    const rec = {piece: p.piece ? p.piece.id : 'body', gauge, profile: 'tech_profiles/' + gauge, bo: isBo ? 'rib_1x1' : null, block, text: p.text || null,
      colors: cols.map((c) => c.hex), zones: []};
    if (isBo) rec.zones.push({zone: 'bo', block: 'rib_1x1', op: 'repeat'});
    if (!(isBo && block === 'rib_1x1')) rec.zones.push({zone: block === 'text_bold_7' ? 'chu' : 'hoa_van', block, op: block === 'text_bold_7' ? 'insert' : 'repeat'});
    const gr = grid(rec, 48, isBo ? 26 : 22);
    const ck = checks(rec, p, gr, found);
    const srcs = [{n: 'Hồ sơ ' + gauge, l: 'pending_workshop'}];
    const remembered = MEM.some((m) => m.block === block && m.sig === flat(p.rest + ' ' + (p.text ? 'chu' : '')));
    srcs.push({n: 'Mẫu ' + KHO.find((k) => k.id === block).name, l: remembered ? 'verified_workshop' : 'pending_workshop'});
    if (p.notin.length) srcs.push({n: p.notin.join(', '), l: 'external_unverified'});
    const label = srcs.reduce((a, s) => (LABELS.indexOf(s.l) > LABELS.indexOf(a) ? s.l : a), LABELS[0]);
    const blocked = ck.some((c) => c.s === 'bad') || label === 'external_unverified';
    return {p, hits: hits.slice(0, 3), rr: rr.slice(0, 3), rec, pickNote: bare && isBo ? 'không nêu họa tiết · bo trơn' : (found ? '' : 'không khớp đủ · dự phòng: Thoi'), gr, cols, ck, srcs, label, blocked, sig: flat(p.rest + ' ' + (p.text ? 'chu' : ''))};
  }

  /* Vẽ */
  const chip = (t, cls) => '<span class="bn-chip ' + (cls || '') + '">' + t + '</span>';
  const bar = (v, cls) => '<span class="bn-bar ' + cls + '"><i style="width:' + Math.round(Math.max(0, Math.min(1, v)) * 100) + '%"></i></span>';
  const pct = (v) => v.toFixed(2);
  const PANEL = {
    y: (r) => {
      const p = r.p; const c = [];
      c.push(p.piece ? chip('Mảnh · ' + esc(p.piece.label)) : chip('Mảnh · ?', 'dim'));
      c.push(p.gauge ? chip('Kim · ' + p.gauge) : chip('Kim · 12G (mặc định)', 'dim'));
      p.colors.forEach((x) => c.push(chip('<b style="background:' + x.hex + '"></b>' + (x.bg ? 'nền ' : '') + esc(x.label), 'col')));
      if (p.text) c.push(chip('Chữ · ' + esc(p.text)));
      if (p.rest) c.push(chip('Họa tiết · ' + esc(p.rest)));
      p.notin.forEach((w) => c.push(chip(esc(w) + ' · ngoài kho', 'bad')));
      return '<div class="bn-chips">' + c.join('') + '</div><div class="bn-sub">tuyến 1 · bộ luật offline</div>';
    },
    s: (r) => '<table class="bn-tb"><thead><tr><th>Kho</th><th>Từ khóa</th><th>Nghĩa</th><th></th></tr></thead><tbody>' + r.hits.map((h) =>
      '<tr><td>' + esc(h.k.name) + '</td><td>' + bar(h.kw, 'a') + '</td><td>' + bar(h.sem, 'b') + '</td><td class="num">' + pct(h.hy) + '</td></tr>').join('') + '</tbody></table>',
    r: (r) => '<ol class="bn-rank">' + r.rr.map((h, i) => '<li class="' + (i === 0 ? 'top' : '') + '"><span>' + esc(h.k.name) + '</span><span class="num">' + pct(h.sc) +
      (h.b ? ' <em class="' + (h.b > 0 ? 'up' : 'dn') + '">' + (h.b > 0 ? '+' : '') + pct(h.b) + '</em>' : '') + '</span>' + (h.why.length ? '<small>' + esc(h.why.join(' · ')) + '</small>' : '') + '</li>').join('') + '</ol>' + (r.pickNote ? '<div class="bn-sub">' + esc(r.pickNote) + '</div>' : ''),
    j: (r) => '<pre class="bn-json">' + esc(JSON.stringify(r.rec, null, 1).replace(/\n\s*/g, (m) => (m.length > 3 ? '\n  ' : '\n'))) + '</pre>',
    k: (r) => '<ul class="bn-ck">' + r.ck.map((c) => '<li class="' + c.s + '"><i></i><span>' + esc(c.k) + '</span>' + (c.v ? '<small>' + esc(c.v) + '</small>' : '') + '</li>').join('') + '</ul>' +
      '<div class="bn-gate ' + (r.blocked ? 'bad' : 'ok') + '">' + (r.blocked ? 'Khóa xuất .DAT' : 'Cho xuất .DAT') + '</div>',
    g: () => '<canvas class="bn-cv" width="480" height="260" aria-label="Lưới mũi xem trước"></canvas><div class="bn-sub">48 kim · mỗi ô một mũi</div>',
    n: (r) => '<div class="bn-chips">' + r.srcs.map((s) => chip(esc(s.n) + ' · ' + LBL_VN[s.l], s.l === r.label ? 'hl' : 'dim')).join('') + '</div>' +
      '<div class="bn-label l' + LABELS.indexOf(r.label) + '">' + LBL_VN[r.label] + '<small>' + r.label + '</small></div>' +
      '<button type="button" class="btn sm bn-ok"' + (r.blocked ? ' disabled' : '') + '>Thợ duyệt → bộ nhớ</button>',
  };
  function paint(cv, r) {
    const {G, S} = r.gr; const H = G.length; const W = G[0].length; const ctx = cv.getContext('2d');
    const cs = Math.floor(Math.min(cv.width / W, cv.height / H)); cv.width = W * cs; cv.height = H * cs;
    const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const yy = (H - 1 - y) * cs; // hàng dệt đầu tiên ở dưới
      if (S[y][x] >= 0) ctx.fillStyle = shade(r.cols[0].hex, [1, 0.72, 0.5][S[y][x]] || 1);
      else ctx.fillStyle = r.cols[G[y][x]].hex;
      ctx.fillRect(x * cs, yy, cs, cs);
      ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.strokeRect(x * cs + 0.5, yy + 0.5, cs - 1, cs - 1);
    }
  }

  const STEPS = ['y', 's', 'r', 'j', 'k', 'g', 'n'];
  let running = 0; let last = null;
  async function run() {
    const raw = $('.bn-q').value.trim(); if (!raw) { $('.bn-q').focus(); return; }
    const id = ++running; const r = think(raw); last = r;
    root.querySelectorAll('.bn-node').forEach((n) => n.classList.remove('on', 'done', 'bad'));
    root.querySelectorAll('.bn-panel').forEach((pn) => { pn.classList.remove('on'); pn.querySelector('.bn-body').innerHTML = ''; });
    $('.bn-flow').classList.add('live');
    for (const st of STEPS) {
      if (id !== running) return;
      const node = root.querySelector('.bn-node[data-st="' + st + '"]'); const pn = root.querySelector('.bn-panel[data-st="' + st + '"]');
      node.classList.add('on');
      pn.querySelector('.bn-body').innerHTML = PANEL[st](r); pn.classList.add('on');
      if (st === 'g') paint(pn.querySelector('canvas'), r);
      await wait(420);
      node.classList.remove('on'); node.classList.add(st === 'k' && r.blocked ? 'bad' : 'done');
    }
    $('.bn-flow').classList.remove('live');
    loopPulse([2, 3, 4]);
    $('.bn-verdict').innerHTML = r.blocked ? '<b class="bad">Chặn</b> · cần người xem' : '<b class="ok">Đạt</b> · ' + LBL_VN[r.label];
  }

  /* Vòng học */
  function loopPulse(seq) {
    const ring = root.querySelectorAll('.bn-loop .lp');
    ring.forEach((n) => n.classList.remove('pulse'));
    let i = 0; const step = () => { if (i >= seq.length) return; const n = ring[seq[i]]; if (n) n.classList.add('pulse'); i++; setTimeout(step, reduce ? 0 : 320); };
    step();
  }
  function memDraw() { $('.bn-mem').textContent = String(MEM.length); }
  root.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
    if (t.classList.contains('bn-run')) { run(); return; }
    if (t.classList.contains('bn-ex')) { $('.bn-q').value = t.textContent; run(); return; }
    if (t.classList.contains('bn-ok') && last && !last.blocked) {
      MEM.push({block: last.rec.block, sig: last.sig, at: new Date().toISOString()}); saveMem(); memDraw();
      t.disabled = true; t.textContent = 'Đã vào bộ nhớ'; loopPulse([4, 5, 6, 0, 1, 2]); return;
    }
  });
  $('.bn-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  memDraw();

  /* Dải tiến độ: data/brain.json */
  fetch('data/brain.json').then((r) => (r.ok ? r.json() : null)).then((j) => {
    const el = $('.bn-prog'); if (!el || !j || !Array.isArray(j.rows)) return;
    el.innerHTML = j.rows.map((x) => '<span class="bn-pg ' + (x.state === 'Hoàn thành' ? 'ok' : x.state === 'Chặn' ? 'bad' : 'warn') + '" title="' + esc(x.note || '') + '"><i></i>' + esc(x.title) + '<small>' + esc(x.state) + '</small></span>').join('') +
      (j.updated ? '<span class="bn-sub">cập nhật ' + esc(j.updated) + '</span>' : '');
  }).catch(() => { /* giữ trống */ });
})();
