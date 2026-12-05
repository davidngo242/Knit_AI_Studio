/* Dựng nguồn Hướng dẫn kỹ thuật cho app từ docs/huong-dan/ky-thuat.md (nguồn duy nhất).
   Chạy tự động trước dev/build. Nếu không thấy file nguồn thì giữ bản đã dựng sẵn. */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(here, "../../docs/huong-dan/ky-thuat.md");
const OUT = resolve(here, "../src/lib/guide/guide.generated.json");
if (!existsSync(SRC)) { console.log("guide: không thấy nguồn, giữ bản dựng sẵn"); process.exit(0); }

const LABELS = { xuong: ["ok", "Đã kiểm trên máy xưởng"], hang: ["rev", "Theo tài liệu hãng"], tam: ["warn", "Tạm tính, chờ xưởng"], nghi: ["bad", "Chưa chắc"] };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/\[\[(\w+)\]\]/g, (m, k) => LABELS[k] ? `<span class="gl gl-${LABELS[k][0]}">${LABELS[k][1]}</span>` : m);

const lines = readFileSync(SRC, "utf8").split(/\r?\n/);
const sections = [];
let cur = null, list = null, table = null, para = [];
const flushPara = () => { if (para.length) { cur?.html.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
const flushList = () => { if (list) { cur.html.push(`<ul>${list.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`); list = null; } };
const flushTable = () => {
  if (!table) return;
  const [head, ...rows] = table;
  cur.html.push(`<div class="gt"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
  table = null;
};
const flush = () => { flushPara(); flushList(); flushTable(); };
const head = (txt) => { const m = txt.match(/^(.*?)\s*\{#([\w-]+)\}\s*$/); return m ? { title: m[1], id: m[2] } : { title: txt, id: "" }; };

for (const raw of lines) {
  const line = raw.trimEnd();
  let m;
  if ((m = line.match(/^##\s+(.*)$/)) && !line.startsWith("###")) {
    flush(); const h = head(m[1]);
    if (!h.id) throw new Error("Thiếu {#id} ở mục: " + h.title);
    cur = { id: h.id, title: h.title, html: [], subs: [] }; sections.push(cur);
  } else if ((m = line.match(/^###\s+(.*)$/)) && cur) {
    flush(); const h = head(m[1]);
    cur.subs.push({ id: h.id, title: h.title });
    cur.html.push(`<h3${h.id ? ` id="g-${h.id}"` : ""}>${inline(h.title)}</h3>`);
  } else if (!cur) { continue; }
  else if (line.startsWith("|")) {
    flushPara(); flushList();
    const cells = line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
    (table ??= []).push(cells);
  } else if ((m = line.match(/^-\s+(.*)$/))) {
    flushPara(); flushTable(); (list ??= []).push(m[1]);
  } else if (line === "") { flush(); }
  else { flushList(); flushTable(); para.push(line); }
}
flush();
const out = { sections: sections.map((s) => ({ id: s.id, title: s.title, subs: s.subs, html: s.html.join("") })) };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`guide: ${out.sections.length} mục`);
