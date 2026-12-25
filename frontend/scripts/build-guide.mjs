/* Dựng nội dung popup Hướng dẫn cho app: docs/huong-dan/su-dung.md (cách dùng) và ky-thuat.md (kỹ thuật).
   Chạy tự động trước dev/build. Nếu không thấy file nguồn thì giữ bản đã dựng sẵn. */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const DOCS = resolve(here, "../../docs/huong-dan");
const BOOKS = [{ id: "dung", title: "Cách dùng", file: "su-dung.md", en: "su-dung.en.md" }, { id: "kt", title: "Kỹ thuật", file: "ky-thuat.md", en: "ky-thuat.en.md" }];
const OUT = resolve(here, "../src/lib/guide/guide.generated.json");
if (!BOOKS.every((b) => [b.file, b.en].every((f) => existsSync(resolve(DOCS, f))))) { console.log("guide: không thấy nguồn, giữ bản dựng sẵn"); process.exit(0); }

const LABELS = {
  vi: { xuong: ["ok", "Đã kiểm trên máy xưởng"], hang: ["rev", "Theo tài liệu hãng"], tam: ["warn", "Tạm tính, chờ xưởng"], nghi: ["bad", "Chưa chắc"] },
  en: { xuong: ["ok", "Checked on the workshop machine"], hang: ["rev", "From maker documents"], tam: ["warn", "Provisional, awaiting workshop"], nghi: ["bad", "Not certain"] },
};
let labels = LABELS.vi;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
  .replace(/\[\[(\w+)\]\]/g, (m, k) => labels[k] ? `<span class="gl gl-${labels[k][0]}">${labels[k][1]}</span>` : m);

function build(file, lang = "vi") {
  labels = LABELS[lang];
  const lines = readFileSync(resolve(DOCS, file), "utf8").split(/\r?\n/);
  const sections = [];
  let cur = null, list = null, table = null, para = [], steps = null;
  const flushPara = () => { if (para.length) { cur?.html.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const flushList = () => { if (list) { cur.html.push(`<ul>${list.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`); list = null; } };
  const flushTable = () => {
    if (!table) return;
    const [head, ...rows] = table;
    cur.html.push(`<div class="gt"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    table = null;
  };
  const flushSteps = () => { if (steps) { cur.html.push(`<ol class="gn">${steps.map((x) => `<li>${inline(x)}</li>`).join("")}</ol>`); steps = null; } };
  const flush = () => { flushPara(); flushList(); flushTable(); flushSteps(); };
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
    else if ((m = line.match(/^!\[([^\]]*)\]\(([\w.-]+)\)$/))) {
      flush(); // ảnh chụp app ở public/huong-dan/, bấm để xem lớn
      cur.html.push(`<figure><button type="button" class="guide-shot"><img src="/huong-dan/${m[2]}" alt="${esc(m[1])}" loading="lazy"></button><figcaption>${inline(m[1])}</figcaption></figure>`);
    }
    else if ((m = line.match(/^\d+\.\s+(.*)$/))) { flushPara(); flushList(); flushTable(); (steps ??= []).push(m[1]); }
    else if (line.startsWith("|")) {
      flushPara(); flushList(); flushSteps();
      const cells = line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      (table ??= []).push(cells);
    } else if ((m = line.match(/^-\s+(.*)$/))) {
      flushPara(); flushTable(); flushSteps(); (list ??= []).push(m[1]);
    } else if (line === "") { flush(); }
    else { flushList(); flushTable(); flushSteps(); para.push(line); }
  }
  flush();
  return sections.map((s) => ({ id: s.id, title: s.title, subs: s.subs, html: s.html.join("") }));
}

const books = BOOKS.map((b) => {
  const sections = build(b.file), en = build(b.en, "en");
  const ids = (l) => l.map((s) => [s.id, ...s.subs.map((x) => x.id)].join()).join(";");
  if (ids(sections) !== ids(en)) throw new Error(`Mục của ${b.en} lệch ${b.file}`);
  return { id: b.id, title: b.title, sections, en };
});
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ books }, null, 1) + "\n");
console.log(`guide: ${books.map((b) => `${b.title} ${b.sections.length} mục`).join(", ")}`);
