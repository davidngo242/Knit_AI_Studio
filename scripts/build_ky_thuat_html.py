"""Build docs/ky-thuat/tai-lieu-ky-thuat.html (one readable page) from the Markdown files in docs/ky-thuat/.

Usage (from the repo root): python scripts/build_ky_thuat_html.py
Only the small Markdown subset used in those files is supported: headings, tables, lists,
paragraphs, blockquotes, **bold**, `code`, [links](x).
"""
from __future__ import annotations

import base64
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "docs" / "ky-thuat"
OUT = SRC / "tai-lieu-ky-thuat.html"
FILES = [
    ("ky-thuat", "README.md", "Giới thiệu"),
    ("dac-ta-det", "01-dac-ta-ky-thuat-det.md", "01. Kỹ thuật dệt"),
    ("bang-ma", "02-bang-ma-va-option-line.md", "02. Bảng mã & Option Line"),
    ("dinh-dang", "03-dinh-dang-file.md", "03. Định dạng file"),
    ("phan-mem", "04-dac-ta-phan-mem.md", "04. Phần mềm"),
    ("cau-hoi", "05-cau-hoi-chot.md", "05. Câu hỏi chờ chốt"),
]
LINKS = {f: k for k, f, _ in FILES}
BADGES = {
    "Đã kiểm chứng": "ok", "Nguồn ngoài": "rev", "Nội bộ/giả định": "warn", "Nội bộ": "warn",
    "Nghi vấn": "fail", "Chưa biết": "no",
}


def inline(t: str) -> str:
    codes: list[str] = []

    def keep(m):
        codes.append(f"<code>{html.escape(m.group(1))}</code>")
        return f"\x00{len(codes) - 1}\x00"

    t = re.sub(r"`([^`]+)`", keep, t)
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)

    def link(m):
        target = m.group(2)
        if target in LINKS:
            target = "#" + LINKS[target]
        return f'<a href="{html.escape(target)}">{m.group(1)}</a>'

    t = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", link, t)

    def badge(m):
        word = m.group(1)
        for k, cls in BADGES.items():
            if word.startswith(k):
                return f'<span class="s {cls}">{word}</span>'
        return m.group(0)

    t = re.sub(r"\[([^\]\x00]+?)\](?!\()", badge, t)
    return re.sub(r"\x00(\d+)\x00", lambda m: codes[int(m.group(1))], t)


MIME = {".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml"}


def figure(path: str, caption: str) -> str:
    """Inline an image of docs/ky-thuat/ as a data URI, with its caption."""
    f = SRC / path
    data = base64.b64encode(f.read_bytes()).decode("ascii")
    return (f'<figure><img src="data:{MIME[f.suffix.lower()]};base64,{data}" alt="{html.escape(caption)}" loading="lazy">'
            f"<figcaption>{inline(caption)}</figcaption></figure>")


def convert(md: str, sec: str) -> str:
    out: list[str] = []
    lines = md.splitlines()
    i = 0
    hcount = 0
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            i += 1
            continue
        m = re.match(r"(#{1,4}) (.*)", ln)
        if m:
            lvl = len(m.group(1)) + 1
            hcount += 1
            hid = f"{sec}-{hcount}" if lvl > 2 else sec
            out.append(f'<h{lvl} id="{hid}">{inline(m.group(2))}</h{lvl}>')
            i += 1
            continue
        if ln.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            head, body = rows[0], [r for r in rows[1:] if not re.fullmatch(r"[\s:\-|]*", "|".join(r))]
            th = "".join(f"<th>{inline(c)}</th>" for c in head)
            tb = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in body)
            out.append(f'<div class="wrap"><table class="stack"><thead><tr>{th}</tr></thead><tbody>{tb}</tbody></table></div>')
            continue
        if re.match(r"\s*(- |\d+\. )", ln):
            tag = "ol" if re.match(r"\s*\d+\. ", ln) else "ul"
            items = []
            while i < len(lines) and re.match(r"\s*(- |\d+\. )", lines[i]):
                items.append(re.sub(r"^\s*(- |\d+\. )", "", lines[i]))
                i += 1
                while i < len(lines) and lines[i].startswith("  ") and lines[i].strip():
                    items[-1] += " " + lines[i].strip()
                    i += 1
            out.append(f"<{tag}>" + "".join(f"<li>{inline(x)}</li>" for x in items) + f"</{tag}>")
            continue
        if ln.startswith("!["):
            figs = []
            while i < len(lines) and lines[i].startswith("!["):
                m2 = re.match(r"!\[(.*)\]\(([^)]+)\)\s*$", lines[i])
                figs.append(figure(m2.group(2), m2.group(1)))
                i += 1
            cls = "gal" if len(figs) > 1 else "one"
            out.append(f'<div class="{cls}">' + "".join(figs) + "</div>")
            continue
        if ln.startswith(">"):
            buf = []
            while i < len(lines) and lines[i].startswith(">"):
                buf.append(lines[i].lstrip("> "))
                i += 1
            out.append(f'<p class="note">{inline(" ".join(buf))}</p>')
            continue
        buf = []
        while i < len(lines) and lines[i].strip() and not re.match(r"(#|\||>|\s*(- |\d+\. ))", lines[i]):
            buf.append(lines[i])
            i += 1
        out.append(f"<p>{inline(' '.join(buf))}</p>")
    return "\n".join(out)


CSS = """
:root{color-scheme:light dark;--ink:light-dark(#1c2530,#e4e9ef);--mute:light-dark(#5a6675,#9aa7b5);--line:light-dark(#dde3ea,#2c3743);--bg:light-dark(#f5f7f9,#11171d);--card:light-dark(#fff,#18212a);--acc:light-dark(#1f5f99,#7fb4e6);--fail:light-dark(#a3221b,#f19b94);--failb:light-dark(#fbe6e4,#3a1d1b);--warn:light-dark(#8a5200,#f0c070);--warnb:light-dark(#fdf0d9,#3a2c12);--rev:light-dark(#1f5f99,#9cc7f0);--revb:light-dark(#e3eef8,#1b2c3d);--no:light-dark(#59636f,#b3bcc6);--nob:light-dark(#eef1f4,#252f39);--ok:light-dark(#1d6b3a,#8fd6a6);--okb:light-dark(#e2f3e8,#173323)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;scroll-padding-top:60px}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 "Segoe UI",Arial,sans-serif;overflow-x:clip}
nav{position:sticky;top:0;z-index:2;background:var(--card);border-bottom:1px solid var(--line)}
nav div{max-width:1080px;margin:0 auto;padding:0 16px;display:flex;gap:20px;overflow-x:auto}
nav a{flex:none;padding:12px 0;color:var(--ink);text-decoration:none;white-space:nowrap;border-bottom:2px solid transparent}
nav a:hover,nav a:focus-visible,nav a.on{color:var(--acc);border-bottom-color:var(--acc)}
main{max-width:1080px;margin:0 auto;padding:24px 16px 64px}
header h1{font-size:28px;line-height:1.2;margin:8px 0 6px;text-wrap:balance}
.meta{color:var(--mute);margin:0 0 14px}
.map{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:16px 0 8px}
.map a{display:block;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px 14px;color:var(--ink);text-decoration:none}
.map a:hover,.map a:focus-visible{border-color:var(--acc)}
.map b{display:block;color:var(--acc)}.map span{font-size:13px;color:var(--mute)}
section{margin-top:12px}
.part{margin:44px 0 0;padding:10px 14px;border-radius:8px;background:var(--acc);color:var(--card);font-size:21px;line-height:1.3;font-weight:600}
h3{font-size:18px;margin:28px 0 8px;padding-bottom:4px;border-bottom:2px solid var(--line)}
h4{font-size:16px;margin:20px 0 6px}
p,ul,ol{max-width:80ch;margin:0 0 10px}ul,ol{padding-left:20px}li{margin:2px 0}
.note{background:var(--revb);border-left:3px solid var(--acc);padding:8px 12px;border-radius:4px}
.wrap{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:8px;margin:0 0 14px}
table{border-collapse:collapse;width:100%}
th,td{text-align:left;vertical-align:top;padding:8px 12px;border-top:1px solid var(--line)}
thead th{border-top:0;font-size:13px;color:var(--mute)}
code{font:13px Consolas,monospace;background:var(--nob);padding:1px 5px;border-radius:3px;overflow-wrap:anywhere}
a{color:var(--acc)}
.s{display:inline-block;padding:0 7px;border-radius:4px;font-size:12.5px;font-weight:600;white-space:nowrap}
.fail{color:var(--fail);background:var(--failb)}.warn{color:var(--warn);background:var(--warnb)}.rev{color:var(--rev);background:var(--revb)}.no{color:var(--no);background:var(--nob)}.ok{color:var(--ok);background:var(--okb)}
figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px}
figure img{display:block;width:100%;height:auto;background:#fff;border-radius:4px;image-rendering:auto}
figure img[src^="data:image/png"]{image-rendering:pixelated}
figcaption{font-size:13.5px;color:var(--mute);margin-top:8px;max-width:80ch}
.one{margin:6px 0 16px;max-width:900px}
.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:10px;margin:6px 0 16px}
.top{position:fixed;right:16px;bottom:16px;background:var(--card);border:1px solid var(--line);border-radius:22px;padding:10px 16px;color:var(--ink);text-decoration:none}
@media(max-width:600px){table{font-size:13px}.stack thead{display:none}.stack tr{display:grid;padding-block:8px;border-top:1px solid var(--line)}.stack td{display:flow-root;border:0;padding:3px 10px;padding-inline-start:8.5em}.stack td::before{content:attr(data-l);float:inline-start;width:7.5em;margin-inline-start:-8em;color:var(--mute);font-weight:400}.stack td:empty{display:none}}
@media print{nav,.top{display:none}body{background:#fff}}
"""


def build() -> str:
    parts = []
    for key, fname, label in FILES:
        md = (SRC / fname).read_text(encoding="utf-8")
        if key == "ky-thuat":
            md = re.sub(r"^# .*\n\n[^\n]*\n", "", md)
            md = "# Giới thiệu và cách đọc\n" + md
        parts.append(f'<section id="s-{key}">{convert(md, key)}</section>')
    first = (SRC / "README.md").read_text(encoding="utf-8").splitlines()
    title = first[0].lstrip("# ").strip()
    meta = inline(first[2]) if len(first) > 2 else ""
    nav = "".join(f'<a href="#{k}">{html.escape(l)}</a>' for k, _, l in FILES)
    cards = "".join(
        f'<a href="#{k}"><b>{html.escape(l)}</b><span>{html.escape(d)}</span></a>'
        for (k, _, l), d in zip(FILES[1:], [
            "Máy, kiểu dệt, float, sợi và mật độ, quy trình ra máy, ngưỡng, tính dáng, thuật ngữ",
            "Mã mũi theo loại máy, Option Line, bảng 256 màu, chỗ lệch với app",
            ".DAT, .PAK, .000, .SEQ, BMP của KnitAI, hãng khác",
            "Kiến trúc, engine K1–K11, lệnh, SH1, xuất gói, API, AI, lưu trữ",
            "Câu hỏi kỹ thuật còn mở, để cuối cùng",
        ]))
    return f"""<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tài liệu kỹ thuật KnitAI</title>
<style>{CSS}</style>
<script>new MutationObserver(()=>{{for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}}}).observe(document,{{childList:true,subtree:true}})</script>
</head><body>
<nav aria-label="Mục lục"><div>{nav}</div></nav>
<main>
<header><h1>{html.escape(title)}</h1><p class="meta">{meta} Trang này sinh tự động từ <code>docs/ky-thuat/*.md</code> (nguồn chính) bằng <code>scripts/build_ky_thuat_html.py</code>.</p>
<div class="map">{cards}</div></header>
{''.join(parts)}
</main>
<a class="top" href="#ky-thuat">Lên đầu</a>
<script>{{const links=[...document.querySelectorAll('nav a')];const secs=links.map(a=>document.getElementById(a.getAttribute('href').slice(1)));const io=new IntersectionObserver(es=>{{for(const e of es)if(e.isIntersecting){{const i=secs.indexOf(e.target);links.forEach((a,j)=>a.classList.toggle('on',j===i))}}}},{{rootMargin:'0px 0px -80% 0px'}});secs.forEach(s=>s&&io.observe(s))}}</script>
</body></html>
"""


if __name__ == "__main__":
    OUT.write_text(build(), encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}")
