/* Dash Knit, tab Bộ não AI: tìm kho tri thức kỹ thuật ngay trong trình duyệt.
   Port từ backend/app/search (text.py, bm25.py, embed.py NgramEmbedder, fusion.py, hybrid.py, rerank.py
   LexicalReranker) và backend/app/knowledge/service.py (expand_query). Dữ liệu: data/brain_kb.json do
   scripts/dash/page/export_brain_data.py xuất từ chính code đó (749 đoạn, từ điển, tham số).
   Đây là bản dự phòng chạy không cần model (vector n-gram ký tự, rerank theo từ khóa), giống chế độ
   offline của backend khi chưa tải model ONNX. */
window.BrainKB = (() => {
  let K = null; let loading = null;
  const WORD = /[\p{L}\p{N}_]+/gu;
  const nfc = (s) => String(s || '').normalize('NFC');
  const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '').normalize('NFC').replace(/đ/g, 'd');
  const hasDia = (s) => fold(s) !== String(s).toLowerCase();
  const words = (s) => (nfc(s).toLowerCase().match(WORD) || []).filter((w) => w !== '_');
  let STOP_A, STOP_F, STOP_E;
  const isStop = (w) => STOP_A.has(w) || STOP_E.has(w) || (!hasDia(w) && STOP_F.has(w));
  const content = (s) => words(s).filter((w) => !isStop(w));
  function terms(s, bigrams = true) {
    const ws = content(s); const out = [];
    for (const w of ws) { const f = fold(w); out.push(f); if (f !== w) out.push('~' + w); }
    if (bigrams) for (let i = 0; i + 1 < ws.length; i++) out.push(fold(ws[i]) + '_' + fold(ws[i + 1]));
    return out;
  }
  function ngrams(s) {
    const out = [];
    for (const w of content(s)) {
      const f = Array.from('<' + fold(w) + '>'); out.push('w:' + f.join(''));
      for (const n of [3, 4]) { if (f.length < n) continue; for (let i = 0; i + n <= f.length; i++) out.push(f.slice(i, i + n).join('')); }
    }
    return out;
  }
  /* zlib.crc32 trên UTF-8 */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const enc = new TextEncoder();
  const crc32 = (s) => { let c = 0xFFFFFFFF; for (const b of enc.encode(s)) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

  function build(data) {
    STOP_A = new Set(data.stop.accented); STOP_F = new Set(data.stop.folded); STOP_E = new Set(data.stop.en);
    const cfg = data.cfg; const docs = data.chunks; const N = docs.length;
    const passage = (d) => (d.t ? d.t + '\n' + d.x : d.x);
    /* BM25 */
    const post = new Map(); const lens = [];
    docs.forEach((d, i) => {
      const t = terms(d.t).concat(terms(passage(d))); lens.push(t.length);
      const tf = new Map(); t.forEach((x) => tf.set(x, (tf.get(x) || 0) + 1));
      tf.forEach((f, x) => { if (!post.has(x)) post.set(x, []); post.get(x).push([i, f]); });
    });
    const avg = lens.reduce((a, b) => a + b, 0) / (N || 1);
    const idf = new Map(); post.forEach((p, t) => idf.set(t, Math.log(1 + (N - p.length + 0.5) / (p.length + 0.5))));
    /* Vector n-gram ký tự, băm 4096 chiều, TF-IDF, chuẩn L2 */
    const dim = cfg.dim; const counts = (s) => { const m = new Map(); for (const g of ngrams(s)) { const h = crc32(g) % dim; m.set(h, (m.get(h) || 0) + 1); } return m; };
    const pc = docs.map((d) => counts(passage(d)));
    const df = new Float64Array(dim); pc.forEach((m) => m.forEach((_, h) => { df[h] += 1; }));
    const vidf = new Float32Array(dim); for (let h = 0; h < dim; h++) vidf[h] = Math.fround(Math.log((1 + N) / (1 + df[h])) + 1);
    const vec = (m) => { const v = new Map(); let n = 0; m.forEach((c, h) => { const x = (1 + Math.log(c)) * vidf[h]; v.set(h, x); n += x * x; }); n = Math.sqrt(n) || 1; v.forEach((x, h) => v.set(h, x / n)); return v; };
    const dv = pc.map(vec);
    /* Từ điển đồng nghĩa */
    const gloss = data.glossary.map((g) => g.map((m) => [words(m).join(' '), words(m).map(fold).join(' ')]));
    const lexIdf = new Map(); idf.forEach((v, t) => { if (!t.includes('_') && !t.startsWith('~')) lexIdf.set(t, v); });
    K = {data, cfg, docs, post, lens, avg, idf, dv, vec, counts, gloss, lexIdf, N};
  }

  function expand(q) {
    const acc = ' ' + words(q).join(' ') + ' '; const fol = ' ' + words(q).map(fold).join(' ') + ' '; const accented = hasDia(q);
    const extra = [];
    for (const g of K.gloss) {
      let hit = false;
      for (const [ma, mf] of g) {
        if (!mf) continue;
        if (accented && hasDia(ma)) hit = acc.includes(' ' + ma + ' ');
        else {
          if (!accented && !mf.includes(' ') && mf.length < 4 && !/^\d+$/.test(mf) && hasDia(ma)) continue;
          hit = fol.includes(' ' + mf + ' ');
        }
        if (hit) break;
      }
      if (hit) g.forEach(([ma]) => { if (!acc.includes(' ' + ma + ' ')) extra.push(ma); });
    }
    return extra;
  }
  function bm25Rank(q0, n, ew) {
    const q = terms(q0); const w = new Map(); const ex = expand(q0);
    for (const ph of ex) for (const t of terms(ph)) if (!q.includes(t)) { if (!w.has(t)) w.set(t, ew); q.push(t); }
    const qtf = new Map(); q.forEach((t) => qtf.set(t, (qtf.get(t) || 0) + 1));
    const sc = new Map(); const k1 = 1.2, b = 0.75;
    qtf.forEach((c, t) => {
      const p = K.post.get(t); if (!p) return;
      const wt = K.idf.get(t) * (w.has(t) ? w.get(t) : 1) * (1 + 0.2 * (c - 1));
      for (const [i, tf] of p) sc.set(i, (sc.get(i) || 0) + wt * tf * (k1 + 1) / (tf + k1 * (1 - b + b * K.lens[i] / (K.avg || 1))));
    });
    return {rank: [...sc.entries()].sort((a, b2) => b2[1] - a[1] || a[0] - b2[0]).slice(0, n).map((x) => x[0]), ex};
  }
  function vecRank(q, n) {
    const qv = K.vec(K.counts(q));
    const sims = K.dv.map((v, i) => { let s = 0; qv.forEach((x, h) => { const y = v.get(h); if (y) s += x * y; }); return [i, Math.fround(s)]; });
    return sims.sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, n).filter((x) => x[1] > 0).map((x) => x[0]);
  }
  function rrf(lists, k, ws) {
    const sc = new Map();
    lists.forEach((r, j) => r.forEach((id, rank) => sc.set(id, (sc.get(id) || 0) + ws[j] / (k + rank + 1))));
    return [...sc.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  }
  /* LexicalReranker */
  const CODE = new Set(['ma', 'code', 'cot', 'thanh', 'column', 'bar']);
  function rowKeys(text) {
    const keys = new Set(); let m;
    const r1 = /^\s*\|\s*([^|]+?)\s*\|/gm; while ((m = r1.exec(text))) content(m[1]).forEach((w) => keys.add(fold(w)));
    const r2 = /^(?:id|ma|mã|thanh|code)\s*:\s*(.+)$/gm; while ((m = r2.exec(text))) content(m[1]).forEach((w) => keys.add(fold(w)));
    return keys;
  }
  function minSpan(pos) {
    const ev = []; Object.entries(pos).forEach(([t, ps]) => ps.forEach((p) => ev.push([p, t])));
    ev.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
    const need = Object.keys(pos).length; const have = new Map(); let best = Infinity; let left = 0;
    for (const [p, t] of ev) {
      have.set(t, (have.get(t) || 0) + 1);
      while (have.size === need) { best = Math.min(best, p - ev[left][0] + 1); const lt = ev[left][1]; have.set(lt, have.get(lt) - 1); if (!have.get(lt)) have.delete(lt); left++; }
    }
    return best === Infinity ? 1e6 : best;
  }
  function rerank(q, cands) {
    const qf = [...new Set(content(q).map(fold))];
    if (!qf.length) return cands.map((c) => c.prior);
    const wt = (t) => (K.lexIdf.has(t) ? K.lexIdf.get(t) : 1);
    const qbi = new Set(); for (let i = 0; i + 1 < qf.length; i++) qbi.add(qf[i] + ' ' + qf[i + 1]);
    const codes = new Set(qf.filter((t) => /\d/.test(t)));
    const all = words(q).map(fold); let lookup = false;
    for (let i = 0; i + 1 < all.length; i++) if (CODE.has(all[i]) && /\d/.test(all[i + 1])) lookup = true;
    const kw = K.cfg.key_weight * (lookup ? 2.5 : 1); const tw = qf.reduce((s, t) => s + wt(t), 0) || 1;
    return cands.map((c) => {
      const fl = content(c.text).map(fold); const fs = new Set(fl);
      const head = c.title ? c.title.split(' > ').slice(-1)[0] : ''; const hf = new Set(content(head).map(fold));
      const found = qf.filter((t) => fs.has(t) || hf.has(t));
      const cov = found.reduce((s, t) => s + wt(t), 0) / tw;
      const hcov = qf.filter((t) => hf.has(t)).reduce((s, t) => s + wt(t), 0) / tw;
      const joined = ' ' + fl.join(' ') + ' ';
      const phrase = qbi.size ? [...qbi].filter((bg) => joined.includes(' ' + bg + ' ')).length / qbi.size : 0;
      let prox = 0;
      if (found.length >= 2) {
        const pos = {}; found.forEach((t) => { if (fs.has(t)) pos[t] = fl.map((f, i) => (f === t ? i : -1)).filter((i) => i >= 0); });
        const n = Object.keys(pos).length; if (n >= 2) prox = n / Math.max(minSpan(pos), n);
      }
      let key = 0; if (codes.size) { const ks = rowKeys(c.text); key = [...codes].filter((x) => ks.has(x)).length / codes.size; }
      return K.cfg.prior_weight * c.prior + 0.18 * cov + 0.12 * hcov + 0.08 * phrase + 0.06 * prox + kw * key;
    });
  }

  function search(q, k = 5) {
    const t0 = performance.now(); const c = K.cfg;
    const {rank: rb, ex} = bm25Rank(q, c.candidates, c.expansion_weight); const rv = vecRank(q, c.candidates);
    const lists = []; const ws = []; if (rb.length) { lists.push(rb); ws.push(1); } if (rv.length) { lists.push(rv); ws.push(c.vector_weight_ngram); }
    const fused = lists.length ? rrf(lists, c.rrf_k, ws) : [];
    const top = fused.slice(0, Math.max(c.rerank_k, k)); if (!top.length) return {hits: [], ex, ms: performance.now() - t0};
    const best = top[0][1] || 1;
    const rs = rerank(q, top.map(([i, s]) => ({text: K.docs[i].x, title: K.docs[i].t, prior: s / best})));
    const sc = top.map(([i, s], fr) => ({i, s: rs[fr] + K.docs[i].b, fr, rrf: s}));
    sc.sort((a, b) => b.s - a.s || a.fr - b.fr);
    const pb = new Map(rb.map((d, i) => [d, i + 1])); const pv = new Map(rv.map((d, i) => [d, i + 1]));
    return {ex, ms: performance.now() - t0, hits: sc.slice(0, k).map((x) => ({doc: K.docs[x.i], score: x.s, rrf: x.rrf, bm25: pb.get(x.i) || null, vector: pv.get(x.i) || null, fused: x.fr + 1}))};
  }
  function load() {
    if (K) return Promise.resolve(K);
    if (!loading) loading = fetch('data/brain_kb.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { build(d); return K; });
    return loading;
  }
  return {load, search, fold, size: () => (K ? K.N : 0), note: (t) => (K ? K.data.trust_note[t] || '' : ''), _build: build};
})();
