/* Dash Knit, tab "Bộ não AI": Bộ não tự vẽ họa tiết khi kho chưa có (bản thử chạy trong trình duyệt).
   Nguồn trong repo: scripts/dash/page/brain-draw.js. Bản code thật: backend/engine/motif_draw.py (tự sửa, bộ kiểm),
   backend/app/ai/draw.py (thứ tự kho → model → hình dựng sẵn), API POST /api/motifs/draw và /api/motifs/draw/save.
   Danh sách hình dựng sẵn sinh từ backend/engine/pictograms.py: python scripts/dash/page/gen_brain_draw.py.

   Dùng từ tab:  KnitDraw.draw(chữ gõ, {gauge, colors}) → Promise<kết quả>;  KnitDraw.mount(phần tử, chữ gõ, opts)
   vẽ cả khung (lưới, bộ kiểm, nhãn, nút thợ duyệt). Tự gắn một thẻ "Tự vẽ khi kho chưa có" vào #brain và tự vẽ
   khi tab báo "không khớp đủ · dự phòng". Model: Claude qua quyền "sample" của trang (chỉ khi trang được cấp);
   không có thì dùng hình dựng sẵn và ghi rõ. */
(() => {
  'use strict';
  /*PICTO*/const PICTO = [{"id":"rua","name":"con rùa","aliases":["con rùa","rùa","ba ba","turtle","tortoise"],"rows":[".......####.......",".....########.....","....##+##+##+#....","...#+##+##+##+#.##","..##############+#",".################.",".##...######...#..",".##...##..##...##."]},{"id":"ca","name":"con cá","aliases":["con cá","cá","cá vàng","fish"],"rows":["....#.............","...###.....#......","..######..##......",".##+######.##.....","########+####.....",".#########.##.....","..######..##......","...###.....#......","....#............."]},{"id":"meo","name":"con mèo","aliases":["con mèo","mèo","mèo con","cat","kitten"],"rows":[".#.....#.....",".##...##.....",".#######.....","##+###+##....","#########..#.",".##+#+##...#.","..#####....#.","..######..#..",".#########...",".#########...",".##.###.##..."]},{"id":"cho","name":"con chó","aliases":["con chó","chó","cún","chó con","dog","puppy"],"rows":["...........##...","..........####..","..........#+###.","#.........######",".#.......####...","..###########...","..##########....","..##########....","..#.#....#.#....","..#.#....#.#...."]},{"id":"chim","name":"con chim","aliases":["con chim","chim","chim sẻ","bird","sparrow"],"rows":[".......###......","......#+####....","......#####.....","#.....####......","##...######.....",".###########....","..##########....","...########.....","....######......","......#..#......",".....##.##......"]},{"id":"tho","name":"con thỏ","aliases":["con thỏ","thỏ","bunny","rabbit"],"rows":["..#..#.....","..#..#.....","..#..#.....","..##.##....",".######....",".#+##+#....",".######....","..####.....",".######.##.","########.#.","########...",".##..##...."]},{"id":"voi","name":"con voi","aliases":["con voi","voi","elephant"],"rows":["....#######.....","...#########....","..###########...",".##+##########..",".#############..",".#############..",".##.##########..",".##.###...###...",".#..###...###...",".#..###...###..."]},{"id":"buom","name":"con bướm","aliases":["con bướm","bướm","butterfly"],"rows":[".#.........#.",".##.#...#.##.","####.#.#.####","#+###.#.###+#","######.######",".#####.#####.","...##.#.##...","..####.####..","..#+##.##+#..","...##...##..."]},{"id":"ga","name":"con gà","aliases":["con gà","gà","gà trống","gà mái","chicken","rooster","hen"],"rows":["....##..........","...###..........","...#+##.........","..#####.........","...###....#.#...","...####..####...","...##########...","....########....",".....######.....","......#..#......",".....##.##......"]},{"id":"vit","name":"con vịt","aliases":["con vịt","vịt","vịt con","duck","duckling"],"rows":["...###.......","..#+###......",".####.#......","...###.......","...###.......","..#######..#.",".##########..",".##########..","..########...","...######...."]},{"id":"cu","name":"con cú","aliases":["con cú","cú","cú mèo","owl"],"rows":[".#.......#.",".##.....##.",".#########.","##+..#..+##","##...#...##",".####+####.",".#########.",".###.#.###.",".#########.","..#######..","..#.....#.."]},{"id":"gau","name":"con gấu","aliases":["con gấu","gấu","gấu bông","gấu trúc","bear","teddy"],"rows":[".##.....##.","####...####",".#########.",".#+##.##+#.",".####+####.","..###.###..","...#####...",".#########.","##.#####.##","...#####...","..##...##.."]},{"id":"ngua","name":"con ngựa","aliases":["con ngựa","ngựa","horse","pony"],"rows":["..........##....",".........####...","........##+##...",".......######...","......####..#...","#....####.......",".#########......","..########......","..########......","..##....##......","..#.#...#.#....."]},{"id":"tuanloc","name":"tuần lộc","aliases":["tuần lộc","con tuần lộc","hươu","con hươu","nai","con nai","reindeer","deer"],"rows":[".#.#.......","..#..#.#...","..##..#....","...####....","...#+###...","....####...","....###....","#..####....",".########..",".########..",".#.#..#.#..",".#.#..#.#.."]},{"id":"nam","name":"cây nấm","aliases":["cây nấm","nấm","mushroom"],"rows":["....#####....","..#########..",".##+###+####.","#############","#+#########+#",".....###.....",".....###.....","....#####...."]},{"id":"tao","name":"quả táo","aliases":["quả táo","táo","apple"],"rows":["......#....",".....#.....","..##.#.##..",".#########.","###########","#+#########","###########","###########",".#########.","..###.###.."]},{"id":"trang","name":"mặt trăng","aliases":["mặt trăng","trăng","trăng khuyết","moon","crescent"],"rows":["...####...","..###.....",".###......",".##.......","###.......","###.......",".##.......",".###......","..###.....","...####..."]},{"id":"mattroi","name":"mặt trời","aliases":["mặt trời","ông mặt trời","sun","sunshine"],"rows":[".....#.....",".#...#...#.","..#.....#..","....###....","...#####...","##.#####.##","...#####...","....###....","..#.....#..",".#...#...#.",".....#....."]},{"id":"nha","name":"ngôi nhà","aliases":["ngôi nhà","nhà","căn nhà","house","home"],"rows":[".....#.......","....###..##..","...#####.##..","..#########..",".###########.","#############",".##+##.##+##.",".##+##.##+##.",".#####.#####.",".#####...###.",".#####...###."]},{"id":"thuyen","name":"con thuyền","aliases":["con thuyền","thuyền","chiếc thuyền","ghe","boat","sailboat","ship"],"rows":["......#.......","......##......","......###.....","......####....","......#####...","......######..","......#.......","##############",".############.","..##########.."]},{"id":"o","name":"cái ô","aliases":["cái ô","dù","cái dù","umbrella"],"rows":[".....#.....","...#####...",".#########.","###########","#.#.#.#.#.#",".....#.....",".....#.....",".....#.....","...#.#.....","....#......"]},{"id":"chuong","name":"cái chuông","aliases":["cái chuông","chuông","chuông noel","bell","jingle bell"],"rows":["....##....","...####...","..######..","..######..","..######..",".########.",".########.","##########","..........","....##...."]},{"id":"qua","name":"hộp quà","aliases":["hộp quà","quà","món quà","quà tặng","gift","present"],"rows":["..##..##..","...#..#...","....##....","##########","####+#####","####+#####","##########","####+#####","####+#####","##########"]},{"id":"keo","name":"kẹo gậy","aliases":["kẹo gậy","kẹo noel","gậy kẹo","candy cane","candy"],"rows":[".####.","##++##","#+..+#","##..##","....+#","....##","....#+","....##","....+#","....##"]}];/*/PICTO*/

  const PROFILE = {'7G': {lmax: 4, colors: 3, min: 8, max: 14}, '12G': {lmax: 6, colors: 3, min: 12, max: 24}}; // presets/machines.json, số tạm chờ xưởng
  const MARGIN = [1, 2];
  const LBL = {external_unverified: 'Phỏng đoán, chưa duyệt · khóa xuất .DAT', synthetic_draft: 'Thợ đã duyệt, qua bộ kiểm, chưa dệt thử'};
  const MEMKEY = 'dashknit.brain.drawn';
  const PROTECTED = ['mickey', 'minnie', 'donald', 'pikachu', 'pokemon', 'hello kitty', 'doraemon', 'nobita', 'sonic', 'mario', 'elsa',
    'spiderman', 'spider man', 'batman', 'superman', 'snoopy', 'minion', 'totoro', 'nike', 'adidas', 'puma', 'gucci', 'louis vuitton', 'chanel', 'disney', 'marvel', 'logo'];
  const COLORS = [['xanh navy', '#1f3a5f'], ['xanh dương', '#1d4e89'], ['xanh biển', '#1d4e89'], ['xanh lá', '#2f6b3a'], ['xanh rêu', '#2f5d50'], ['đỏ đô', '#8a1f2b'], ['đỏ', '#b3362f'],
    ['trắng', '#f6f5ef'], ['đen', '#1d1d1f'], ['vàng', '#d9a441'], ['kem', '#efe6d2'], ['hồng', '#e9b8c8'], ['xám', '#8a8f98'], ['nâu đất', '#6b4226'], ['nâu', '#6b4226'],
    ['cam', '#e07b39'], ['tím', '#9b7fcf'], ['be', '#d8c3a5'], ['navy', '#1f3a5f'], ['xanh', '#1d4e89']];
  /* Từ không phải chủ thể: mảnh áo, cỡ kim, từ báo họa tiết, từ nối (đã bỏ dấu). */
  const NOISE = ['bo cổ polo', 'bo cổ', 'cổ polo', 'polo', 'bo tay', 'cổ tay', 'sát nách', 'ba lỗ', 'gi lê', 'cổ v', 'thân trước', 'thân sau', 'tay áo', 'bo gấu', 'khăn',
    'thân áo', 'áo len', 'áo', 'len', 'thân', 'mảnh', 'họa tiết', 'hoạ tiết', 'hoa văn', 'hình', 'màu', 'nền', 'viền', 'kim', 'in', 'có', 'với', 'và', 'cho', 'trên', 'một', 'là',
    'theo kiểu', 'kiểu', 'vẽ', 'motif', 'pattern', 'cái', 'chiếc'];

  const fold = (s) => String(s || '').normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^0-9a-z]+/g, ' ').trim();
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const clone = (g) => g.map((r) => r.slice());

  /* ---------- 1. Nhận diện chủ thể ---------- */
  function recognize(raw) {
    let s = String(raw || '').normalize('NFC').toLowerCase().replace(/["“”'‘’«»].*?["“”'‘’«»]/g, ' ');
    s = s.replace(/(^|\s)(7|12)\s*g(?![\p{L}])/gu, ' ').replace(/kim\s*(7|12)/g, ' ').replace(/\d+/g, ' ');
    const words = s.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const acc = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/.test(s);
    const key = (w) => (acc ? String(w).normalize('NFC').toLowerCase().trim() : fold(w)); // câu có dấu thì so có dấu ("cho" ≠ "chó")
    const f = words.map(key);
    const keep = words.map(() => true);
    const drop = (list) => {
      const sorted = list.map(key).sort((a, b) => b.length - a.length);
      for (let i = 0; i < words.length; i++) {
        if (!keep[i]) continue;
        for (const w of sorted) { const n = w.split(' ').length; if (f.slice(i, i + n).join(' ') === w && keep.slice(i, i + n).every(Boolean)) { for (let j = i; j < i + n; j++) keep[j] = false; break; } }
      }
    };
    const colors = [];
    const sortedC = COLORS.slice().sort((a, b) => b[0].length - a[0].length);
    for (let i = 0; i < words.length; i++) {
      for (const [w, hex] of sortedC) {
        const fw = key(w); const n = fw.split(' ').length;
        if (keep[i] && f.slice(i, i + n).join(' ') === fw) { colors.push({hex, bg: i > 0 && fold(f[i - 1]) === 'nen'}); for (let j = i; j < i + n; j++) keep[j] = false; break; }
      }
    }
    drop(NOISE);
    const left = words.filter((_, i) => keep[i]);
    const conIdx = words.findIndex((w, i) => fold(w) === 'con' && keep[i + 1]);
    let subject = left.join(' ');
    if (conIdx >= 0) { const rest = []; for (let j = conIdx + 1; j < words.length && keep[j]; j++) rest.push(words[j]); subject = 'con ' + rest.join(' '); }
    subject = subject.replace(/^con\s+con\s+/, 'con ').trim().slice(0, 40);
    const core = /^(con|cai|chiec)\s/.test(fold(subject)) ? subject.split(' ').slice(1).join(' ') : subject;
    return {subject, core, colors};
  }
  const isProtected = (t) => { const s = ' ' + fold(t) + ' '; return PROTECTED.some((p) => s.includes(' ' + fold(p) + ' ')); };
  function findPicto(text) {
    const s = ' ' + fold(text) + ' '; let best = null;
    for (const p of PICTO) for (const a of p.aliases) { const fa = fold(a); if (fa.replace(/ /g, '').length >= 2 && s.includes(' ' + fa + ' ') && (!best || fa.length > best[0])) best = [fa.length, p, fa]; }
    return best ? {p: best[1], alias: best[2]} : null;
  }

  /* ---------- 2. Kho đã học (thợ duyệt trên máy này) ---------- */
  const loadMem = () => { try { return JSON.parse(localStorage.getItem(MEMKEY) || '[]'); } catch (e) { return []; } };
  const saveMem = (m) => { try { localStorage.setItem(MEMKEY, JSON.stringify(m.slice(-60))); } catch (e) { /* bỏ qua */ } };
  function lookup(text) {
    const r = recognize(text); const keys = [r.subject, r.core].map(fold).filter(Boolean);
    return loadMem().slice().reverse().find((m) => m.aliases.some((a) => keys.includes(fold(a)))) || null;
  }

  /* ---------- 3. Lưới ---------- */
  function parseRows(rows) {
    const clean = rows.map((r) => String(r).replace(/\s+$/, '')).filter((r) => r.trim());
    if (!clean.length) throw new Error('Lưới rỗng');
    const w = Math.max(...clean.map((r) => r.length));
    return trim(clean.map((r) => Array.from({length: w}, (_, x) => { const ch = r[x] || '.'; return ch === '#' || ch === '1' ? 1 : ch === '+' || ch === '2' ? 2 : 0; })));
  }
  function trim(g) {
    let y0 = g.length, y1 = -1, x0 = Infinity, x1 = -1;
    g.forEach((row, y) => row.forEach((v, x) => { if (v) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }));
    if (y1 < 0) throw new Error('Lưới không có mũi họa tiết nào');
    return g.slice(y0, y1 + 1).map((r) => r.slice(x0, x1 + 1));
  }

  /* ---------- 4. Tự sửa (bản JS của engine/motif_draw.py) ---------- */
  function fit(g, P) {
    const h = g.length, w = g[0].length; if (Math.max(h, w) <= P.max) return [g, null];
    const k = P.max / Math.max(h, w); const nh = Math.max(3, Math.round(h * k)), nw = Math.max(3, Math.round(w * k));
    const out = Array.from({length: nh}, (_, y) => Array.from({length: nw}, (_, x) => g[Math.min(h - 1, Math.floor((y + 0.5) * h / nh))][Math.min(w - 1, Math.floor((x + 0.5) * w / nw))]));
    return [out, 'Thu hình ' + w + '×' + h + ' về ' + nw + '×' + nh + ' mũi'];
  }
  function cleanSpecks(g) {
    const a = clone(g); let n = 0; const H = g.length, W = g[0].length;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!g[y][x]) continue; let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = (g[y + dy] || [])[x + dx]; if (v) c++; }
      if (c === 1) { a[y][x] = 0; n++; }
    }
    return [a, n];
  }
  function limitRowColors(g, k) {
    const a = clone(g); let n = 0;
    a.forEach((row) => {
      for (;;) {
        const cnt = new Map(); row.forEach((v) => cnt.set(v, (cnt.get(v) || 0) + 1));
        if (cnt.size <= k) break;
        const drop = [...cnt.entries()].filter(([v]) => v !== 0).sort((p, q) => p[1] - q[1] || p[0] - q[0])[0][0];
        const to = drop !== 1 && cnt.has(1) ? 1 : 0;
        row.forEach((v, x) => { if (v === drop) { row[x] = to; n++; } });
      }
    });
    return [a, n];
  }
  const pad = (g) => { const W = g[0].length + 2 * MARGIN[1]; const z = () => Array(W).fill(0); return [...Array.from({length: MARGIN[0]}, z), ...g.map((r) => [...Array(MARGIN[1]).fill(0), ...r, ...Array(MARGIN[1]).fill(0)]), ...Array.from({length: MARGIN[0]}, z)]; };
  function rowGaps(row, c, lim) {
    const w = row.length; const pos = []; row.forEach((v, x) => { if (v === c) pos.push(x); });
    const out = []; pos.forEach((p, i) => { const nx = i === pos.length - 1 ? pos[0] + w : pos[i + 1]; const gap = nx - p - 1; if (gap > lim) out.push([p + 1, gap]); });
    return out;
  }
  function tieDown(g, lim) {
    const a = clone(g); let added = 0; const W = a[0].length;
    const safe = (row, x, c) => { const old = row[x]; if (old === c) return true; const b = rowGaps(row, old, lim).length; row[x] = c; const ok = rowGaps(row, old, lim).length <= b; row[x] = old; return ok; };
    a.forEach((row, y) => {
      for (let guard = 0; guard < 4 * W; guard++) {
        let gp = null; for (const c of [...new Set(row)].sort()) { const gs = rowGaps(row, c, lim); if (gs.length) { gp = [c, gs[0]]; break; } }
        if (!gp) break;
        const [c, [start, gap]] = gp; let prev = start - 1; const end = start + gap;
        while (end - prev - 1 > lim) {
          let far = Math.min(prev + lim + 1, end - 1) - (lim > 1 ? y % 2 : 0); far = Math.max(far, prev + 1);
          let pick = null;
          for (let x = far; x > prev; x--) if ((c < 2 || row[x % W] !== 0) && safe(row, x % W, c)) { pick = x; break; }
          if (pick == null) for (let x = far; x > prev; x--) if (safe(row, x % W, c)) { pick = x; break; }
          if (pick == null) pick = far;
          row[pick % W] = c; added++; prev = pick;
        }
      }
    });
    return [a, added];
  }
  function maxFloat(g) { let m = 0; g.forEach((row) => new Set(row).forEach((c) => rowGaps(row, c, -1).forEach(([, gap]) => { m = Math.max(m, gap); }))); return m; }
  function checks(g, gauge) {
    const P = PROFILE[gauge]; const mf = maxFloat(g); const worst = Math.max(...g.map((r) => new Set(r).size));
    const items = [
      {k: 'Float ≤ ' + P.lmax + ' mũi', ok: mf <= P.lmax, v: 'dài nhất ' + mf + ', ngưỡng tạm chờ xưởng'},
      {k: '≤ ' + P.colors + ' màu mỗi hàng', ok: worst <= P.colors, v: 'nhiều nhất ' + worst},
      {k: 'Khổ hợp ' + gauge, ok: Math.max(g.length, g[0].length) <= P.max + 2 * MARGIN[1], v: g[0].length + ' kim × ' + g.length + ' hàng'},
    ];
    return {ok: items.every((i) => i.ok), items, maxFloat: mf};
  }
  function repair(cells, gauge, nColors) {
    const P = PROFILE[gauge] || PROFILE['12G']; const fixes = [];
    let g = trim(cells); let n; let note;
    if ((nColors || 2) <= 2 && g.some((r) => r.includes(2))) { g = g.map((r) => r.map((v) => (v === 2 ? 0 : v))); fixes.push('Sợi phụ thành lỗ nền (khối 2 màu)'); }
    [g, note] = fit(g, P); if (note) fixes.push(note);
    [g, n] = cleanSpecks(g); if (n) fixes.push('Bỏ ' + n + ' mũi lẻ');
    [g, n] = limitRowColors(g, P.colors); if (n) fixes.push('Đổi ' + n + ' mũi cho đủ ≤ ' + P.colors + ' màu mỗi hàng');
    g = pad(trim(g));
    [g, n] = tieDown(g, P.lmax); if (n) fixes.push('Thêm ' + n + ' mũi đỡ sợi cho float ≤ ' + P.lmax + ' mũi');
    return {cells: g, fixes, checks: checks(g, gauge)};
  }

  /* ---------- 5. Vẽ bằng model (Claude qua quyền sample của trang) ---------- */
  let samplerP = null;
  const sampler = () => { if (!samplerP) samplerP = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('sample').catch(() => null) : Promise.resolve(null); return samplerP; };
  async function fromModel(subject, gauge, signal) {
    const sample = await sampler(); if (!sample) return {skip: 'Trang chưa được gọi model'};
    const P = PROFILE[gauge];
    const prompt = 'Bạn vẽ họa tiết pixel cho áo len dệt kim phẳng (jacquard 2 màu). Chủ thể: "' + subject + '".\n' +
      'Trả về DUY NHẤT một JSON: {"refuse": bool, "reason": "", "name_vi": "tên tiếng Việt có dấu", "name_en": "tên tiếng Anh", "rows": ["..."]}.\n' +
      'rows là các hàng lưới từ trên xuống, mỗi ký tự một mũi: "." nền, "#" sợi chính, "+" sợi phụ (rất ít: mắt, đốm). ' +
      'Rộng ' + P.min + '–' + P.max + ' ký tự, cao ' + P.min + '–' + P.max + ' hàng, các hàng dài bằng nhau. ' +
      'Hình là bóng khối liền, nhìn nghiêng hoặc chính diện, có nét đặc trưng dễ nhận ra ở cỡ nhỏ, không nét mảnh rời rạc, không chữ. ' +
      'Nếu chủ thể là nhân vật hoạt hình, logo hay thương hiệu có bản quyền thì refuse=true và rows rỗng.';
    let v;
    try { v = await sample.json(prompt, {modelTier: 'default', signal}); } catch (e) {
      if (e && e.code === 'not_granted') return {skip: 'Chưa cho phép trang gọi Claude'};
      if (e && e.code === 'rate_limited') return {skip: 'Claude báo hết lượt, thử lại sau'};
      return {skip: 'Model không trả lời'};
    }
    if (!v || typeof v !== 'object') return {skip: 'Model trả sai định dạng'};
    if (v.refuse) return {refused: String(v.reason || 'Model từ chối vẽ chủ thể này')};
    if (!Array.isArray(v.rows) || !v.rows.every((r) => /^[.#+012 ]+$/.test(String(r)))) return {skip: 'Lưới model trả về không đúng định dạng'};
    let cells; try { cells = parseRows(v.rows); } catch (e) { return {skip: e.message}; }
    const fill = cells.flat().filter(Boolean).length / (cells.length * cells[0].length);
    if (cells.length < 4 || cells[0].length < 4 || fill < 0.12 || fill > 0.9) return {skip: 'Hình model vẽ quá nhỏ hoặc gần kín ô'};
    return {cells, name_vi: String(v.name_vi || ''), name_en: String(v.name_en || '')};
  }

  /* ---------- Vẽ: kho → model → hình dựng sẵn ---------- */
  async function draw(raw, opts) {
    const o = opts || {}; const gauge = PROFILE[o.gauge] ? o.gauge : '12G';
    const rec = recognize(raw); const steps = [];
    const bg = (rec.colors.find((c) => c.bg) || {}).hex; const fg = (rec.colors.find((c) => !c.bg) || {}).hex;
    const colors = (o.colors && o.colors.length ? o.colors.slice() : [bg || '#efe6d2', fg || '#1f3a5f']).concat(['#efe6d2', '#1f3a5f', '#b3362f']).slice(0, 3);
    const out = {subject: rec.subject, core: rec.core, gauge, colors, via: null, steps, fixes: [], notes: []};
    steps.push({k: 'Nhận diện', v: rec.subject ? 'chủ thể "' + rec.subject + '"' : 'chưa thấy chủ thể'});
    if (!rec.subject) { out.message = 'Chưa thấy chủ thể để vẽ (ví dụ: con rùa, quả táo).'; return out; }
    if (isProtected(rec.subject)) { out.refused = true; out.message = 'Không tự vẽ nhân vật, logo hay thương hiệu có bản quyền. Dùng hình khách có giấy phép (tải ảnh lên).'; return out; }
    const mem = lookup(raw);
    steps.push({k: 'Tìm kho', v: mem ? 'có "' + mem.name + '" (thợ đã duyệt)' : 'kho chưa có'});
    if (mem) { Object.assign(out, {via: 'kho', cells: mem.cells, colors: mem.colors, label: 'synthetic_draft', checks: checks(mem.cells, gauge), aliases: mem.aliases, message: 'Kho đã có "' + mem.name + '", không vẽ lại.'}); return out; }
    let cells = null; let meta = {};
    const hit = findPicto(rec.subject) || findPicto(rec.core);
    const full = hit && [fold(rec.subject), fold(rec.core)].includes(hit.alias);
    if (full && !o.preferModel) { cells = parseRows(hit.p.rows); meta = {name_vi: hit.p.name}; out.via = 'dung_san'; }
    if (!cells && o.useModel !== false) {
      if (o.onStage) o.onStage('Đang nhờ Claude vẽ…');
      const m = await fromModel(rec.subject, gauge, o.signal);
      if (m.refused) { out.refused = true; out.message = 'Model không vẽ: ' + m.refused; steps.push({k: 'Vẽ', v: 'model từ chối'}); return out; }
      if (m.cells) { cells = m.cells; meta = m; out.via = 'claude'; } else if (m.skip) out.notes.push(m.skip);
    }
    if (!cells && hit) {
      cells = parseRows(hit.p.rows); meta = {name_vi: hit.p.name}; out.via = 'dung_san';
      if (!full) { out.partial = hit.p.name; out.notes.push('Chưa có hình "' + rec.core + '", dùng tạm hình "' + hit.p.name + '"'); }
    }
    steps.push({k: 'Vẽ', v: out.via === 'claude' ? 'Claude vẽ lưới ' + cells[0].length + '×' + cells.length : out.via === 'dung_san' ? 'hình dựng sẵn (offline)' : 'không vẽ được'});
    if (!cells) { out.message = 'Chưa vẽ được "' + rec.subject + '": hình dựng sẵn chưa có' + (out.notes.length ? ' và ' + out.notes[0].toLowerCase() : '') + '. Bật model (Ollama, Gemini) hoặc tải ảnh lên.'; return out; }
    const r = repair(cells, gauge, o.nColors || 2);
    Object.assign(out, {cells: r.cells, fixes: r.fixes, checks: r.checks, label: 'external_unverified',
      aliases: [...new Set(out.partial ? [rec.subject, rec.core] : [rec.subject, rec.core, meta.name_vi, meta.name_en].filter(Boolean))],
      message: (out.via === 'claude' ? 'Bộ não tự vẽ' : 'Hình dựng sẵn') + ' "' + rec.subject + '": chưa dệt thử, thợ duyệt thì vào kho.'});
    steps.push({k: 'Tự sửa', v: r.fixes.length ? r.fixes.length + ' bước' : 'không cần'});
    steps.push({k: 'Bộ kiểm', v: r.checks.ok ? 'đạt' : 'chưa đạt'});
    return out;
  }
  function approve(res, extra) {
    if (!res || !res.cells || res.via === 'kho') return null;
    const c = repair(res.cells, res.gauge, 3); if (!c.checks.ok) return null; // kiểm lại trước khi vào kho
    const entry = {name: res.subject, aliases: [...new Set([...(res.aliases || []), ...(extra || [])])], cells: c.cells, colors: res.colors, gauge: res.gauge, via: res.via, label: 'synthetic_draft', at: new Date().toISOString()};
    const m = loadMem().filter((x) => fold(x.name) !== fold(entry.name)); m.push(entry); saveMem(m); return entry;
  }

  /* ---------- Hiển thị ---------- */
  function paint(cv, cells, colors, rep) {
    const R = rep || [3, 2]; const H = cells.length * R[1], W = cells[0].length * R[0];
    const cs = Math.max(3, Math.floor(Math.min(420 / W, 240 / H))); cv.width = W * cs; cv.height = H * cs; const ctx = cv.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      ctx.fillStyle = colors[cells[y % cells.length][x % cells[0].length]] || colors[1];
      ctx.fillRect(x * cs, y * cs, cs, cs);
      if (cs >= 5) { ctx.strokeStyle = 'rgba(0,0,0,.07)'; ctx.strokeRect(x * cs + 0.5, y * cs + 0.5, cs - 1, cs - 1); }
    }
    ctx.strokeStyle = 'rgba(179,54,47,.55)'; ctx.setLineDash([4, 3]); ctx.strokeRect(0.5, 0.5, cells[0].length * cs - 1, cells.length * cs - 1);
  }
  const VIA = {kho: 'Kho (thợ đã duyệt)', claude: 'Claude vẽ', dung_san: 'Hình dựng sẵn'};
  async function mount(el, raw, opts) {
    const o = opts || {}; const id = (el.__kdw = (el.__kdw || 0) + 1);
    el.innerHTML = '<div class="kdw-res"><div class="kdw-wait">Đang nhận diện…</div></div>';
    const res = await draw(raw, {...o, onStage: (t) => { if (el.__kdw === id) { const w = el.querySelector('.kdw-wait'); if (w) w.textContent = t; } }});
    if (el.__kdw !== id) return res;
    const steps = '<ol class="kdw-steps">' + res.steps.map((s) => '<li><b>' + esc(s.k) + '</b> ' + esc(s.v) + '</li>').join('') + '</ol>';
    if (!res.cells) {
      el.innerHTML = '<div class="kdw-res">' + steps + '<p class="kdw-msg ' + (res.refused ? 'bad' : 'warn') + '">' + esc(res.message) + '</p></div>';
      return res;
    }
    const ck = res.checks.items.map((i) => '<li class="' + (i.ok ? 'ok' : 'bad') + '"><i></i>' + esc(i.k) + '<small>' + esc(i.v) + '</small></li>').join('');
    const fx = res.fixes.length ? '<ul class="kdw-fix">' + res.fixes.map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>' : '';
    el.innerHTML = '<div class="kdw-res">' + steps + '<div class="kdw-grid"><div><canvas class="kdw-cv" aria-label="Lưới mũi tự vẽ, lặp 3 x 2"></canvas>' +
      '<div class="kdw-sub">' + res.cells[0].length + ' kim × ' + res.cells.length + ' hàng · khung đỏ là một khối · lặp 3 × 2</div></div><div>' +
      '<div class="kdw-via">' + esc(VIA[res.via] || '') + '</div><ul class="kdw-ck">' + ck + '</ul>' + fx +
      '<div class="kdw-label l-' + res.label + '">' + esc(LBL[res.label]) + '<small>' + res.label + '</small></div>' +
      '<div class="kdw-gate ' + (res.label === 'synthetic_draft' && res.checks.ok ? 'ok' : 'bad') + '">' + (res.label === 'synthetic_draft' && res.checks.ok ? 'Cho xuất .DAT kèm cảnh báo chưa dệt thử' : 'Khóa xuất .DAT tới khi thợ duyệt') + '</div>' +
      '<div class="kdw-act">' + (res.via !== 'kho' ? '<button type="button" class="btn sm pri kdw-ok"' + (res.checks.ok ? '' : ' disabled') + '>Thợ duyệt → vào kho</button>' : '') +
      '<button type="button" class="btn sm kdw-again">Nhờ Claude vẽ lại</button></div>' +
      '<p class="kdw-msg">' + esc(res.message) + (res.notes.length ? ' <small>' + esc(res.notes.join(' · ')) + '</small>' : '') + '</p></div></div></div>';
    paint(el.querySelector('.kdw-cv'), res.cells, res.colors);
    const ok = el.querySelector('.kdw-ok');
    if (ok) ok.addEventListener('click', () => { const e = approve(res); if (e) { ok.disabled = true; ok.textContent = 'Đã vào kho · gõ lại sẽ tìm thấy'; if (o.onApprove) o.onApprove(e); document.dispatchEvent(new CustomEvent('knitdraw:approved', {detail: e})); } });
    el.querySelector('.kdw-again').addEventListener('click', () => mount(el, raw, {...o, preferModel: true}));
    return res;
  }

  window.KnitDraw = Object.freeze({recognize, lookup, draw, approve, repair, mount, paint, pictograms: () => PICTO.map((p) => p.name),
    canModel: async () => Boolean(await sampler())});

  /* ---------- Thẻ thử trong tab Bộ não AI ---------- */
  const CSS = '.kd #brain .kd-draw .kdw-in{display:flex;gap:8px;flex-wrap:wrap}.kd #brain .kd-draw .kdw-q{flex:1;min-width:180px;font:inherit;font-size:15px;padding:9px 12px;border:1px solid var(--color-border-line);border-radius:10px;background:var(--color-bg);color:var(--color-fg)}' +
    '.kd #brain .kd-draw select{font:inherit;border:1px solid var(--color-border-line);border-radius:10px;background:var(--color-bg);color:var(--color-fg);padding:0 8px}' +
    '.kd #brain .kd-draw .kdw-exs{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}.kd #brain .kd-draw .kdw-ex{font:inherit;font-size:12px;padding:3px 10px;border-radius:999px;border:1px solid var(--color-border-line);background:var(--color-bg);color:var(--color-fg-muted);cursor:pointer}' +
    '.kd #brain .kd-draw .kdw-steps{display:flex;flex-wrap:wrap;gap:6px 18px;list-style:none;padding:0;margin:0 0 10px;font-size:12.5px;color:var(--color-fg-muted)}.kd #brain .kd-draw .kdw-steps b{color:var(--color-fg);font-weight:600}' +
    '.kd #brain .kd-draw .kdw-grid{display:grid;grid-template-columns:minmax(0,auto) minmax(220px,1fr);gap:16px;align-items:start}@media (max-width:720px){.kd #brain .kd-draw .kdw-grid{grid-template-columns:1fr}}' +
    '.kd #brain .kd-draw .kdw-cv{max-width:100%;border-radius:8px;border:1px solid var(--color-border-line);image-rendering:pixelated}.kd #brain .kd-draw .kdw-sub,.kd #brain .kd-draw .kdw-note{font-size:12px;color:var(--color-fg-muted)}' +
    '.kd #brain .kd-draw .kdw-via{font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--color-fg-muted);margin-bottom:6px}' +
    '.kd #brain .kd-draw .kdw-ck,.kd #brain .kd-draw .kdw-fix{list-style:none;padding:0;margin:0 0 8px;font-size:13px}.kd #brain .kd-draw .kdw-ck li{display:flex;gap:6px;align-items:baseline;flex-wrap:wrap;margin:3px 0}' +
    '.kd #brain .kd-draw .kdw-ck i{width:8px;height:8px;border-radius:50%;background:var(--color-ok);flex:none}.kd #brain .kd-draw .kdw-ck .bad i{background:var(--color-bad)}.kd #brain .kd-draw .kdw-ck small{color:var(--color-fg-muted);flex-basis:100%;padding-left:14px}' +
    '.kd #brain .kd-draw .kdw-fix li{font-size:12px;color:var(--color-fg-muted);padding-left:14px;position:relative}.kd #brain .kd-draw .kdw-fix li::before{content:"↻";position:absolute;left:0}' +
    '.kd #brain .kd-draw .kdw-label{font-weight:600;color:var(--color-warn);margin:6px 0}.kd #brain .kd-draw .kdw-label.l-synthetic_draft{color:var(--color-ok)}.kd #brain .kd-draw .kdw-label small{display:block;font:400 11px ui-monospace,monospace;color:var(--color-fg-muted)}' +
    '.kd #brain .kd-draw .kdw-gate{font-size:12.5px;padding:6px 10px;border-radius:8px;margin:6px 0;background:color-mix(in srgb,var(--color-bad) 12%,transparent)}.kd #brain .kd-draw .kdw-gate.ok{background:color-mix(in srgb,var(--color-ok) 14%,transparent)}' +
    '.kd #brain .kd-draw .kdw-act{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.kd #brain .kd-draw .kdw-msg{font-size:13px;margin:6px 0 0}.kd #brain .kd-draw .kdw-msg.warn{color:var(--color-warn)}.kd #brain .kd-draw .kdw-msg.bad{color:var(--color-bad)}.kd #brain .kd-draw .kdw-msg small{color:var(--color-fg-muted)}' +
    '.kd #brain .kd-draw .kdw-wait{font-size:13px;color:var(--color-fg-muted)}.kd #brain .kd-draw .kdw-mem{font-size:12px;color:var(--color-fg-muted)}';
  function card() {
    const brain = document.getElementById('brain'); if (!brain || brain.querySelector('.kd-draw')) return;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const c = document.createElement('div'); c.className = 'card kd-draw';
    c.innerHTML = '<h3>Tự vẽ khi kho chưa có <span class="mute">thử nghiệm</span></h3>' +
      '<p class="kdw-note">Gõ con vật, đồ vật kho chưa có. Bộ não nhận diện chủ thể, tìm kho, nhờ Claude vẽ lưới mũi (không có model thì dùng ' + PICTO.length + ' hình dựng sẵn), tự sửa cho qua bộ kiểm, gắn nhãn chưa dệt thử. Thợ duyệt thì vào kho với từ vừa gõ. Ở tab Lab phía trên, câu nào kho không khớp sẽ tự vẽ ở đây.</p>' +
      '<div class="kdw-in"><input class="kdw-q" type="text" maxlength="120" placeholder="Ví dụ: con rùa" aria-label="Chủ thể cần vẽ"><select class="kdw-g" aria-label="Cỡ kim"><option>12G</option><option>7G</option></select><button type="button" class="btn pri kdw-run">Vẽ</button></div>' +
      '<div class="kdw-exs">' + ['con rùa', 'con khủng long', 'con cá voi', 'tuần lộc đỏ nền kem', 'quả táo', 'cây xương rồng'].map((t) => '<button type="button" class="kdw-ex">' + t + '</button>').join('') + '</div>' +
      '<div class="kdw-out" aria-live="polite"></div><div class="kdw-mem"></div>';
    const lab = brain.querySelector('.bn-lab'); if (lab && lab.nextSibling) brain.insertBefore(c, lab.nextSibling); else brain.appendChild(c);
    const out = c.querySelector('.kdw-out'); const q = c.querySelector('.kdw-q'); const g = c.querySelector('.kdw-g');
    const memLine = () => { const m = loadMem(); c.querySelector('.kdw-mem').textContent = m.length ? 'Kho tự vẽ đã duyệt (máy này): ' + m.map((x) => x.name).join(', ') : ''; };
    const go = (t, gauge) => { if (t) q.value = t; if (gauge) g.value = gauge; if (q.value.trim()) mount(out, q.value.trim(), {gauge: g.value, onApprove: memLine}); };
    c.querySelector('.kdw-run').addEventListener('click', () => go());
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    c.addEventListener('click', (e) => { const b = e.target.closest('.kdw-ex'); if (b) go(b.textContent); });
    memLine();
    /* Tab Lab rơi về dự phòng vì kho không khớp → tự vẽ chủ thể của câu đó. */
    const verdict = brain.querySelector('.bn-verdict');
    if (verdict) new MutationObserver(() => {
      if (!verdict.textContent.trim()) return;
      const note = brain.querySelector('.bn-panel[data-st="r"] .bn-sub');
      const raw = (brain.querySelector('.bn-q') || {}).value || '';
      if (note && /không khớp đủ/.test(note.textContent) && recognize(raw).subject) {
        const gm = /(^|[^0-9])(7|12)\s*g/i.exec(raw); go(raw, gm ? gm[2] + 'G' : '12G');
        c.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest'});
      }
    }).observe(verdict, {childList: true, subtree: true, characterData: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', card); else card();
})();
