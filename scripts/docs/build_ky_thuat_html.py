"""Build docs/ky-thuat/tai-lieu-ky-thuat.html (one readable page) from the Markdown files in docs/ky-thuat/.

Usage (from the repo root): python scripts/docs/build_ky_thuat_html.py
The output is git-ignored. The published copy to read is https://claude.ai/artifact/LtFeQDGpUvvMacxuMxH53u :
after editing the Markdown, rebuild and republish that same artifact (keep the link).
Only the small Markdown subset used in those files is supported: headings, tables, lists,
paragraphs, blockquotes, images, **bold**, `code`, [links](x).

Layout rules (so the Markdown stays plain while the page reads like a user guide):
- The "Bản ..." paragraph under each file title becomes a folded "Phiên bản và nguồn" box.
- A blockquote that starts with **Ý chính** becomes the highlighted summary box of the file.
- A trust label such as [Đã kiểm chứng] plus the text after it moves to a small source line.
- A list whose items all start with a bold or code term followed by ":" becomes a term/meaning grid.
- A numbered list whose items all start with a bold sentence becomes numbered cards;
  another numbered list of short items becomes a row of steps.
- A line made of "A → B → C" segments becomes a flow diagram.
"""
from __future__ import annotations

import base64
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "docs" / "ky-thuat"
OUT = SRC / "tai-lieu-ky-thuat.html"
FILES = [
    ("ky-thuat", "README.md", "Giới thiệu"),
    ("dac-ta-det", "01-dac-ta-ky-thuat-det.md", "01. Kỹ thuật dệt"),
    ("bang-ma", "02-bang-ma-va-option-line.md", "02. Bảng mã & Option Line"),
    ("dinh-dang", "03-dinh-dang-file.md", "03. Định dạng file"),
    ("phan-mem", "04-dac-ta-phan-mem.md", "04. Phần mềm"),
    ("package-khai-niem", "06-package-khai-niem.md", "06. Package: khái niệm"),
    ("package-jacquard", "07-package-bai-jacquard-va-cau-truc.md", "07. Package: jacquard và cấu trúc"),
    ("package-intarsia", "08-package-intarsia-va-paint-color.md", "08. Package: intarsia và Paint Color"),
    ("package-option-line", "09-package-option-line-va-bai-nang-cao.md", "09. Package: Option Line và bài nâng cao"),
    ("shaping", "10-shaping-knitpaint.md", "10. Shaping của KnitPaint"),
    ("wg-package", "11-wholegarment-package.md", "11. WG Package: tạo mẫu nguyên áo"),
    ("kp-auto", "12-knitpaint-xu-ly-tu-dong-intarsia-jacquard.md", "12. KnitPaint: xử lý tự động và khai triển"),
    ("kp-wg-size", "13-knitpaint-tao-mau-wg-theo-so-do.md", "13. KnitPaint: tạo mẫu WG theo số đo"),
    ("kp-shaping", "14-knitpaint-shaping-integrate-slide-cable.md", "14. KnitPaint: shaping, Integrate, Slide, cable"),
    ("wg-sweater", "15-wholegarment-sweater-first1x1-bang-ma-tung-buoc.md", "15. WG Sweater FIRST 1x1: bảng mã từng bước"),
    ("tinh-dang", "16-dac-ta-dau-vao-tinh-dang.md", "16. Đặc tả đầu vào tính dáng (đề xuất)"),
    ("cau-hoi", "05-cau-hoi-chot.md", "05. Câu hỏi chờ chốt (để cuối)"),
]
LINKS = {f: k for k, f, _ in FILES}
BADGES = {
    "Đã kiểm chứng": "ok", "Nguồn ngoài": "rev", "Nội bộ/giả định": "warn", "Nội bộ": "warn",
    "Nghi vấn": "fail", "Chưa biết": "no",
}
BADGE_RE = r"\[(?:" + "|".join(re.escape(k) for k in BADGES) + r")[^\]]*\]"
PATH_RE = re.compile(r"[/\\]|\.(md|html?|chm|json|py|ts|csv|cot|ps1)$")


def inline(t: str) -> str:
    codes: list[str] = []

    def keep(m):
        body = m.group(1)
        cls = ' class="path"' if PATH_RE.search(body) else ""
        codes.append(f"<code{cls}>{html.escape(body)}</code>")
        return f"\x00{len(codes) - 1}\x00"

    t = re.sub(r"`([^`]+)`", keep, t)
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"(?<![\w*])\*(?![\s*])([^*\n]+?)(?<![\s*])\*(?![\w*])", r"<i>\1</i>", t)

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


def split_source(t: str) -> tuple[str, str]:
    """Split 'text [Label] where it comes from' into ('text', '[Label] where it comes from').

    A parenthesis made only of code spans right before the label (a help page, a file) goes with it.
    """
    t = re.sub(r"\*\*(" + BADGE_RE + r")\*\*", r"\1", t)
    m = None
    for c in re.finditer(BADGE_RE, t):
        if not re.match(r"\s*[,;:]", t[c.end():]):
            m = c
            break
    if not m or not t[:m.start()].strip():
        return t, ""
    body, src = t[:m.start()].rstrip(), t[m.start():].strip()
    pm = re.search(r"\s*\(((?:`[^`]+`[,;\s]*)+)\)\s*\.?$", body)
    if pm:
        src = f"{src} · {pm.group(1).strip()}"
        body = body[:pm.start()].rstrip()
    return body, src


def block_text(t: str) -> str:
    """Inline HTML for a paragraph or list item, with its source moved to a small line."""
    body, src = split_source(t)
    out = inline(body)
    if src:
        out += f'<span class="src">{inline(src)}</span>'
    return out


MIME = {".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml"}


def figure(path: str, caption: str) -> str:
    """Inline an image of docs/ky-thuat/ as a data URI, with its caption."""
    f = SRC / path
    data = base64.b64encode(f.read_bytes()).decode("ascii")
    return (f'<figure><img src="data:{MIME[f.suffix.lower()]};base64,{data}" alt="{html.escape(caption)}" loading="lazy">'
            f"<figcaption>{inline(caption)}</figcaption></figure>")


TERM_RE = re.compile(r"^((?:\*\*[^*]+\*\*|`[^`]+`)(?: \([^)]*\))?)\s*:\s+(.+)$")
LEAD_RE = re.compile(r"^\*\*([^*]+?)\*\*\s*(.*)$")


def render_list(tag: str, items: list[str]) -> str:
    if all(TERM_RE.match(x) for x in items):
        rows = []
        for x in items:
            m = TERM_RE.match(x)
            rows.append(f"<dt>{inline(m.group(1))}</dt><dd>{block_text(m.group(2))}</dd>")
        return '<dl class="kv">' + "".join(rows) + "</dl>"
    if tag == "ol" and sum(bool(LEAD_RE.match(x)) for x in items) * 2 > len(items):
        cards = []
        for n, x in enumerate(items, 1):
            m = LEAD_RE.match(x)
            title = f'<b class="lead">{inline(m.group(1).rstrip(".:"))}</b>' if m else ""
            cards.append(f'<li><span class="no">{n}</span><div>{title}'
                         f"<p>{block_text(m.group(2) if m else x)}</p></div></li>")
        return '<ol class="cards">' + "".join(cards) + "</ol>"
    if tag == "ol" and len(items) >= 3 and all(len(x) <= 140 for x in items):
        return '<ol class="steps">' + "".join(f"<li>{block_text(x)}</li>" for x in items) + "</ol>"
    return f"<{tag}>" + "".join(f"<li>{block_text(x)}</li>" for x in items) + f"</{tag}>"


def flow(line: str) -> str | None:
    """Render 'A → B → C' (3+ short parts) as a flow diagram; None if the line is not one."""
    parts, depth, cur = [], 0, ""
    for ch in line:
        depth += (ch == "(") - (ch == ")")
        if ch == "→" and depth == 0:
            parts.append(cur.strip())
            cur = ""
        else:
            cur += ch
    parts.append(cur.strip())
    if len(parts) < 3:
        return None
    tail = ""
    m = re.match(r"(.+?\))\.\s+(.+)$", parts[-1]) or re.match(r"(.+?)\.\s+(.+)$", parts[-1])
    if m:
        parts[-1], tail = m.group(1), m.group(2)
    if any(len(p) > 90 for p in parts):
        return None
    chips = '<span class="arr" aria-hidden="true">→</span>'.join(f'<span class="node">{inline(p)}</span>' for p in parts)
    out = f'<div class="flow" role="list" aria-label="Sơ đồ luồng">{chips}</div>'
    if tail:
        out += f"<p>{block_text(tail)}</p>"
    return out


def convert(md: str, sec: str, toc: list[tuple[int, str, str]]) -> str:
    out: list[str] = []
    lines = md.splitlines()
    i = 0
    hcount = 0
    after_title = False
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
            text, src = split_source(m.group(2))
            label = re.sub(r"\*\*", "", re.sub(r"`", "", re.sub(r"\s*\(`[^)]*\)", "", text)))
            toc.append((lvl, hid, label))
            sub = f'<span class="hsrc">{inline(src)}</span>' if src else ""
            out.append(f'<h{lvl} id="{hid}">{inline(text)}{sub}</h{lvl}>')
            after_title = lvl == 2
            i += 1
            continue
        if after_title and ln.startswith("Bản "):
            out.append(f'<details class="ver"><summary>Phiên bản và nguồn</summary><p>{inline(ln)}</p></details>')
            after_title = False
            i += 1
            continue
        after_title = False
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
            out.append(render_list(tag, items))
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
                buf.append(lines[i][1:].strip())
                i += 1
            head = buf[0]
            bullets = [b[2:] for b in buf[1:] if b.startswith("- ")]
            if head.startswith("**Ý chính**"):
                out.append('<aside class="key"><b class="kt">Ý chính</b><ul>'
                           + "".join(f"<li>{block_text(b)}</li>" for b in bullets) + "</ul></aside>")
            else:
                cls = "note warn-box" if re.match(r"\*\*(Lưu ý|Quan trọng)", head) else "note"
                out.append(f'<p class="{cls}">{inline(" ".join(buf))}</p>')
            continue
        f = flow(ln)
        if f:
            out.append(f)
            i += 1
            continue
        buf = []
        while i < len(lines) and lines[i].strip() and not re.match(r"(#|\||>|!\[|\s*(- |\d+\. ))", lines[i]):
            buf.append(lines[i])
            i += 1
        out.append(f"<p>{block_text(' '.join(buf))}</p>")
    return "\n".join(out)


CSS = """
:root{color-scheme:light dark;--ink:light-dark(#1c2530,#e4e9ef);--mute:light-dark(#5d6977,#9aa7b5);--line:light-dark(#dde3ea,#2c3743);--bg:light-dark(#f4f6f8,#11171d);--card:light-dark(#fff,#18212a);--acc:light-dark(#1f5f99,#7fb4e6);--accb:light-dark(#e8f1fa,#172839);--fail:light-dark(#a3221b,#f19b94);--failb:light-dark(#fbe6e4,#3a1d1b);--warn:light-dark(#8a5200,#f0c070);--warnb:light-dark(#fdf0d9,#3a2c12);--rev:light-dark(#1f5f99,#9cc7f0);--revb:light-dark(#e3eef8,#1b2c3d);--no:light-dark(#59636f,#b3bcc6);--nob:light-dark(#eef1f4,#252f39);--ok:light-dark(#1d6b3a,#8fd6a6);--okb:light-dark(#e2f3e8,#173323)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;scroll-padding-top:64px}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 "Segoe UI",system-ui,Arial,sans-serif;overflow-x:clip}
nav.top-nav{position:sticky;top:0;z-index:3;background:var(--card);border-bottom:1px solid var(--line)}
nav.top-nav div{max-width:1240px;margin:0 auto;padding:0 20px;display:flex;gap:22px;overflow-x:auto}
nav.top-nav a{flex:none;padding:13px 0;color:var(--ink);text-decoration:none;white-space:nowrap;border-bottom:2px solid transparent;font-size:15px}
nav.top-nav a:hover,nav.top-nav a:focus-visible,nav.top-nav a.on{color:var(--acc);border-bottom-color:var(--acc)}
.layout{max-width:1240px;margin:0 auto;padding:0 20px;display:grid;grid-template-columns:250px minmax(0,1fr);gap:40px}
aside.toc{position:sticky;top:58px;align-self:start;max-height:calc(100vh - 70px);overflow:auto;padding:24px 0 40px;font-size:14px;line-height:1.45}
aside.toc input{width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink);font:inherit;margin-bottom:12px}
aside.toc a{display:block;padding:4px 8px;border-radius:5px;color:var(--mute);text-decoration:none;border-left:2px solid transparent}
aside.toc a.l2{color:var(--ink);font-weight:600;margin-top:10px}
aside.toc a.l3{padding-left:18px}aside.toc a.l4{padding-left:28px;font-size:13px}
aside.toc a:hover,aside.toc a:focus-visible{background:var(--accb);color:var(--acc)}
aside.toc a.on{color:var(--acc);border-left-color:var(--acc);background:var(--accb)}
aside.toc .hide{display:none}
main{padding:28px 0 80px;max-width:880px}
header h1{font-size:30px;line-height:1.25;margin:4px 0 8px;text-wrap:balance}
.meta{color:var(--mute);margin:0 0 16px;font-size:14.5px}
.map{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin:18px 0 8px}
.map a{display:block;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;color:var(--ink);text-decoration:none;line-height:1.5}
.map a:hover,.map a:focus-visible{border-color:var(--acc)}
.map b{display:block;color:var(--acc);margin-bottom:2px}.map span{font-size:14px;color:var(--mute)}
section{margin-top:16px}
h2{margin:56px 0 14px;padding:12px 16px;border-radius:10px;background:var(--acc);color:var(--card);font-size:22px;line-height:1.3}
h3{font-size:19px;line-height:1.35;margin:40px 0 12px;padding-bottom:6px;border-bottom:2px solid var(--line)}
h4{font-size:16.5px;margin:28px 0 8px}
.hsrc{display:block;margin-top:4px;font-size:13px;font-weight:400;color:var(--mute)}
h2 .hsrc{color:inherit;opacity:.85}
p,ul,ol,dl{max-width:72ch;margin:0 0 14px}
ul,ol{padding-left:22px}li{margin:0 0 8px}li::marker{color:var(--acc)}
b{font-weight:650}
.src{display:block;margin-top:3px;font-size:13px;line-height:1.5;color:var(--mute)}
.src .s{font-size:11.5px}
details.ver{margin:0 0 16px;font-size:14px;color:var(--mute);max-width:72ch}
details.ver summary{cursor:pointer;width:max-content;padding:2px 0}
details.ver p{margin:6px 0 0;padding:10px 12px;border-left:3px solid var(--line);background:var(--card);border-radius:4px}
.key{background:var(--accb);border:1px solid color-mix(in srgb,var(--acc) 35%,transparent);border-left:5px solid var(--acc);border-radius:10px;padding:14px 18px 6px;margin:0 0 24px;max-width:78ch}
.key .kt{display:block;color:var(--acc);text-transform:uppercase;letter-spacing:.06em;font-size:13px;margin-bottom:6px}
.key ul{margin:0;padding-left:20px}.key li{margin-bottom:8px}
.note{background:var(--revb);border-left:4px solid var(--acc);padding:10px 14px;border-radius:6px}
.warn-box{background:var(--warnb);border-left-color:var(--warn)}
dl.kv{display:grid;grid-template-columns:fit-content(32%) minmax(0,1fr);gap:0;background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden;max-width:78ch}
dl.kv dt,dl.kv dd{margin:0;padding:10px 14px;border-top:1px solid var(--line)}
dl.kv dt{font-weight:650;background:var(--nob);min-width:120px;overflow-wrap:anywhere}
dl.kv dt:first-of-type,dl.kv dt:first-of-type+dd{border-top:0}
ol.cards{list-style:none;padding:0;display:grid;gap:10px;max-width:78ch}
ol.cards li{display:grid;grid-template-columns:34px 1fr;gap:12px;margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 16px}
ol.cards .no{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--acc);color:var(--card);font-weight:700;font-size:14px}
ol.cards .lead{display:block;margin-bottom:2px}ol.cards p{margin:0}
ol.steps{list-style:none;padding:0;counter-reset:st;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;max-width:none}
ol.steps li{counter-increment:st;margin:0;background:var(--card);border:1px solid var(--line);border-top:4px solid var(--acc);border-radius:8px;padding:10px 12px;font-size:14.5px;line-height:1.5}
ol.steps li::before{content:"Bước " counter(st);display:block;font-size:12px;font-weight:700;color:var(--acc);text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
.flow{display:flex;flex-wrap:wrap;align-items:stretch;gap:8px;margin:6px 0 16px}
.flow .node{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 12px;font-size:14.5px;line-height:1.45;max-width:260px}
.flow .node:first-child{border-color:var(--acc);background:var(--accb)}
.flow .arr{align-self:center;color:var(--acc);font-weight:700;font-size:18px}
.wrap{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:10px;margin:0 0 18px}
table{border-collapse:collapse;width:100%;font-size:14.5px;line-height:1.55}
th,td{text-align:left;vertical-align:top;padding:9px 12px;border-top:1px solid var(--line)}
thead th{border-top:0;font-size:12.5px;color:var(--mute);text-transform:uppercase;letter-spacing:.04em;background:var(--nob)}
tbody tr:nth-child(even){background:color-mix(in srgb,var(--nob) 45%,transparent)}
td:first-child{font-weight:600}
code{font:13.5px Consolas,monospace;background:var(--nob);padding:1px 5px;border-radius:4px;overflow-wrap:anywhere}
code.path{background:none;padding:0;font-size:12.5px;color:var(--mute)}
a{color:var(--acc)}
.s{display:inline-block;padding:0 7px;border-radius:4px;font-size:12px;font-weight:600;white-space:nowrap;line-height:1.7;vertical-align:1px}
.fail{color:var(--fail);background:var(--failb)}.warn{color:var(--warn);background:var(--warnb)}.rev{color:var(--rev);background:var(--revb)}.no{color:var(--no);background:var(--nob)}.ok{color:var(--ok);background:var(--okb)}
figure{margin:0;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px}
figure img{display:block;width:100%;height:auto;background:#fff;border-radius:6px;image-rendering:auto}
figure img[src^="data:image/png"]{image-rendering:pixelated}
figcaption{font-size:13.5px;line-height:1.5;color:var(--mute);margin-top:8px}
.one{margin:8px 0 20px;max-width:880px}
.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px;margin:8px 0 20px}
.top{position:fixed;right:16px;bottom:16px;background:var(--card);border:1px solid var(--line);border-radius:22px;padding:10px 16px;color:var(--ink);text-decoration:none;font-size:14px}
@media(max-width:1000px){.layout{display:block}aside.toc{display:none}main{max-width:none}}
@media(max-width:600px){body{font-size:15.5px}h2{font-size:20px}table{font-size:13.5px}.stack thead{display:none}.stack tr{display:grid;padding-block:8px;border-top:1px solid var(--line)}.stack td{display:flow-root;border:0;padding:3px 10px;padding-inline-start:8.5em}.stack td::before{content:attr(data-l);float:inline-start;width:7.5em;margin-inline-start:-8em;color:var(--mute);font-weight:400}.stack td:empty{display:none}dl.kv{grid-template-columns:1fr}dl.kv dd{border-top:0;padding-top:0}ol.cards li{grid-template-columns:28px 1fr;gap:10px;padding:12px}.flow{flex-direction:column}.flow .arr{transform:rotate(90deg)}}
@media print{nav,.top,aside.toc{display:none}.layout{display:block}body{background:#fff}}
"""

JS = """
{const links=[...document.querySelectorAll('nav.top-nav a')];const secs=links.map(a=>document.getElementById(a.getAttribute('href').slice(1)));
const tl=[...document.querySelectorAll('aside.toc a')];const hs=tl.map(a=>document.getElementById(a.getAttribute('href').slice(1)));
const last=list=>{let k=0;list.forEach((h,i)=>{if(h&&h.getBoundingClientRect().top<90)k=i});return k};
let busy=false;const upd=()=>{busy=false;const i=last(secs);links.forEach((a,j)=>a.classList.toggle('on',j===i));const k=last(hs);tl.forEach((a,j)=>a.classList.toggle('on',j===k));if(tl[k]&&getComputedStyle(tl[k].parentElement).display!=='none'){const box=tl[k].parentElement,r=tl[k].offsetTop;if(r<box.scrollTop||r>box.scrollTop+box.clientHeight-40)box.scrollTop=r-box.clientHeight/3}};
addEventListener('scroll',()=>{if(!busy){busy=true;requestAnimationFrame(upd)}},{passive:true});upd();
const q=document.getElementById('tocq');q&&q.addEventListener('input',()=>{const v=q.value.trim().toLowerCase();tl.forEach(a=>a.classList.toggle('hide',!!v&&!a.textContent.toLowerCase().includes(v)))})}
"""


def build() -> str:
    parts = []
    toc: list[tuple[int, str, str]] = []
    for key, fname, label in FILES:
        md = (SRC / fname).read_text(encoding="utf-8")
        if key == "ky-thuat":
            md = re.sub(r"^# .*\n\n[^\n]*\n", "", md)
            md = "# Giới thiệu và cách đọc\n" + md
        parts.append(f'<section id="s-{key}">{convert(md, key, toc)}</section>')
    first = (SRC / "README.md").read_text(encoding="utf-8").splitlines()
    title = first[0].lstrip("# ").strip()
    meta = inline(first[2]) if len(first) > 2 else ""
    nav = "".join(f'<a href="#{k}">{html.escape(l)}</a>' for k, _, l in FILES)
    side = "".join(f'<a class="l{lvl}" href="#{hid}">{html.escape(text)}</a>' for lvl, hid, text in toc)
    cards = "".join(
        f'<a href="#{k}"><b>{html.escape(l)}</b><span>{html.escape(d)}</span></a>'
        for (k, _, l), d in zip(FILES[1:], [
            "Máy, kiểu dệt, float, sợi và mật độ, quy trình ra máy, ngưỡng, tính dáng, thuật ngữ",
            "Mã mũi theo loại máy, Option Line, bảng 256 màu, chỗ lệch với app",
            ".DAT, .PAK, .000, .SEQ, BMP của KnitAI, hãng khác",
            "Kiến trúc, engine K1–K11, lệnh, SH1, xuất gói, API, AI, lưu trữ",
            "Package KnitPaint: mẫu gốc, mẫu nén, mẫu bung, Free/Paint Color, Option Line đăng ký",
            "Ladder backing, tubular, blister, transfer JQ, pin-tuck, bind off, cáp có giảm: sơ đồ và bảng mã",
            "Intarsia, partial transfer, cổ V, cổ tròn, màu thường trong màu đăng ký",
            "Thanh R1 đến L20, nhóm mã, Compose, chia dọc tự vẽ, cộng cò",
            "Tăng/giảm mũi, bind off, tay áo, cổ V và tròn, dệt tuần tự",
            "WG package: loại máy, bước wizard, mã set up/ground, bung package, số hiệu dệt, carrier",
            "Auto Process, khai triển intarsia/jacquard, kick back, flechage, Knit Check",
            "Số đo, gauge, kiểu áo, màu vẽ cố định, Outline Adjust, WG Knit Set",
            "Kiểu đường giảm Curve 1–5, Slide Process, tách chuyển mũi/cable, Integrate",
            "Connect, cổ V/U, mũ tay phẳng, vai trước/sau, bind off, cổ cao: bảng mã từng bước",
            "Đối chiếu SH1 với KnitPaint: số đo, mật độ, kiểu giảm, bảng size, luật kiểm",
            "Câu hỏi kỹ thuật còn mở, để cuối cùng",
        ]))
    return f"""<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tài liệu kỹ thuật KnitAI</title>
<meta name="claude:search" content="Bộ tài liệu kỹ thuật dệt kim phẳng của KnitAI: kỹ thuật dệt, bảng mã mũi và Option Line, định dạng file, phần mềm, Package, shaping và WHOLEGARMENT của KnitPaint. Trang tra cứu dài có mục lục bên trái, ô lọc mục lục, bảng và hình minh họa. Còn gọi là sổ tay kỹ thuật, cẩm nang KnitPaint.">
<style>{CSS}</style>
<script>new MutationObserver(()=>{{for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}}}).observe(document,{{childList:true,subtree:true}})</script>
</head><body>
<nav class="top-nav" aria-label="Các phần"><div>{nav}</div></nav>
<div class="layout">
<aside class="toc" aria-label="Mục lục chi tiết"><input id="tocq" type="search" placeholder="Lọc mục lục…" aria-label="Lọc mục lục">{side}</aside>
<main>
<header><h1>{html.escape(title)}</h1><p class="meta">{meta} Trang này sinh tự động từ <code class="path">docs/ky-thuat/*.md</code> bằng <code class="path">scripts/docs/build_ky_thuat_html.py</code>.</p>
<div class="map">{cards}</div></header>
{''.join(parts)}
</main>
</div>
<a class="top" href="#ky-thuat">Lên đầu</a>
<script>{JS}</script>
</body></html>
"""


if __name__ == "__main__":
    OUT.write_text(build(), encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}")
