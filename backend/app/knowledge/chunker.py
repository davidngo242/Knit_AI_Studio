"""Cắt tài liệu thành đoạn theo cấu trúc, không cắt ngang bảng.

Luật cắt (markdown):
- Không vượt ranh giới tiêu đề: mỗi đoạn thuộc đúng một mục, mang đường dẫn mục cha
  (``01. Đặc tả kỹ thuật dệt > 5. Bảng ngưỡng``) để dẫn nguồn và để tìm theo tiêu đề.
- Bảng là một khối nguyên. Bảng dài hơn ``max_table`` ký tự thì chia theo dòng, mỗi phần lặp lại
  dòng tiêu đề và dòng kẻ của bảng, nên không phần nào mất tên cột.
- Câu dẫn ngắn ngay trước bảng được đưa kèm vào đoạn bảng.
- Đoạn văn, danh sách gom tới ``max_chars``; khối code giữ nguyên.

JSON (presets/machines.json, docs/ky-thuat/du-lieu/*.json): mỗi phần tử một đoạn, viết thành
dòng ``khóa: giá trị`` dễ đọc.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path

HEADING_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*#*\s*$")
TABLE_SEP_RE = re.compile(r"^\|?\s*:?-{2,}")
CHUNKER_VERSION = "1"


@dataclass
class Chunk:
    source: str  # đường dẫn tương đối với gốc repo
    path: list[str]  # tiêu đề file > mục cha > mục
    line: int  # dòng bắt đầu (1-based)
    text: str
    kind: str = "text"  # text | table | code | json
    heading_text: str = ""  # nối các tiêu đề, kể cả nhãn [..] ghi trên tiêu đề
    meta: dict = field(default_factory=dict)

    @property
    def title(self) -> str:
        return " > ".join(self.path)


def _strip_md(h: str) -> str:
    return re.sub(r"[`*]", "", h).strip()


@dataclass
class _Block:
    kind: str
    lines: list[str]
    line: int

    @property
    def text(self) -> str:
        return "\n".join(self.lines).strip()


def _blocks(lines: list[str], start: int) -> list[_Block]:
    """Tách thân một mục thành khối: bảng, code, đoạn văn (ngăn bởi dòng trống)."""
    out: list[_Block] = []
    cur: _Block | None = None
    in_code = False
    for off, raw in enumerate(lines):
        ln = start + off
        s = raw.rstrip()
        if in_code:
            assert cur is not None
            cur.lines.append(s)
            if s.lstrip().startswith("```"):
                in_code = False
                out.append(cur)
                cur = None
            continue
        if s.lstrip().startswith("```"):
            if cur:
                out.append(cur)
            cur = _Block("code", [s], ln)
            in_code = True
            continue
        is_table = s.lstrip().startswith("|")
        if not s.strip():
            if cur:
                out.append(cur)
                cur = None
            continue
        if s.lstrip().startswith("<!--") and s.rstrip().endswith("-->"):
            continue
        kind = "table" if is_table else "text"
        if cur is None or cur.kind != kind:
            if cur:
                out.append(cur)
            cur = _Block(kind, [s], ln)
        else:
            cur.lines.append(s)
    if cur:
        out.append(cur)
    return out


def _split_table(tb: _Block, max_table: int) -> list[tuple[str, int]]:
    rows = tb.lines
    if len(tb.text) <= max_table or len(rows) < 4:
        return [(tb.text, tb.line)]
    # dòng tiêu đề + dòng kẻ (nếu có) lặp lại ở mỗi phần
    head_n = 2 if len(rows) > 1 and TABLE_SEP_RE.match(rows[1].strip()) else 1
    head, body = rows[:head_n], rows[head_n:]
    parts: list[tuple[str, int]] = []
    cur: list[str] = []
    cur_line = tb.line + head_n
    size = sum(len(r) + 1 for r in head)
    for i, r in enumerate(body):
        if cur and size + len(r) + 1 > max_table:
            parts.append(("\n".join(head + cur), cur_line))
            cur, size, cur_line = [], sum(len(x) + 1 for x in head), tb.line + head_n + i
        cur.append(r)
        size += len(r) + 1
    if cur:
        parts.append(("\n".join(head + cur), cur_line))
    return parts


def _split_long_text(text: str, max_chars: int) -> list[str]:
    if len(text) <= max_chars:
        return [text]
    out, cur = [], ""
    for piece in re.split(r"(?<=\n)|(?<=[.;:])\s+", text):
        if cur and len(cur) + len(piece) > max_chars:
            out.append(cur.strip())
            cur = ""
        cur += piece if piece.endswith("\n") else piece + " "
    if cur.strip():
        out.append(cur.strip())
    return out


def chunk_markdown(
    text: str, source: str, *, max_chars: int = 1200, max_table: int = 1800, intro_max: int = 300
) -> list[Chunk]:
    lines = text.splitlines()
    # gom các mục: (tiêu đề stack, dòng bắt đầu thân, các dòng thân)
    sections: list[tuple[list[tuple[int, str]], int, list[str]]] = []
    stack: list[tuple[int, str]] = []
    body: list[str] = []
    body_start = 1
    in_code = False
    for i, raw in enumerate(lines, start=1):
        if raw.lstrip().startswith("```"):
            in_code = not in_code
        m = None if in_code else HEADING_RE.match(raw)
        if m:
            sections.append((list(stack), body_start, body))
            level = len(m.group(1))
            stack = [(lv, h) for lv, h in stack if lv < level] + [(level, _strip_md(m.group(2)))]
            body, body_start = [], i + 1
        else:
            body.append(raw)
    sections.append((list(stack), body_start, body))

    file_title = next((h for st, _, _ in sections for lv, h in st if lv == 1), Path(source).stem)
    chunks: list[Chunk] = []
    for st, start, blines in sections:
        heads = [h for _, h in st]
        path = heads if heads and st[0][0] == 1 else [file_title, *heads]
        heading_text = " ".join(heads)
        blocks = _blocks(blines, start)
        buf: list[_Block] = []

        def flush() -> None:
            if not buf:
                return
            txt = "\n\n".join(b.text for b in buf)
            for part in _split_long_text(txt, max_chars):
                chunks.append(Chunk(source, path, buf[0].line, part, "text", heading_text))
            buf.clear()

        for bi, b in enumerate(blocks):
            if b.kind == "table":
                intro = ""
                prev = blocks[bi - 1] if bi > 0 else None
                if prev is not None and prev.kind == "text" and len(prev.text) <= intro_max:
                    intro = prev.text
                flush()
                for part, ln in _split_table(b, max_table):
                    body_txt = f"{intro}\n\n{part}" if intro else part
                    chunks.append(Chunk(source, path, ln, body_txt, "table", heading_text))
                continue
            if b.kind == "code":
                flush()
                chunks.append(Chunk(source, path, b.line, b.text[: max_chars * 2], "code", heading_text))
                continue
            nxt = blocks[bi + 1] if bi + 1 < len(blocks) else None
            if b.kind == "text" and nxt is not None and nxt.kind == "table" and len(b.text) <= intro_max:
                continue  # câu dẫn đi kèm đoạn bảng ngay sau
            size = sum(len(x.text) for x in buf)
            if buf and size + len(b.text) > max_chars:
                flush()
            buf.append(b)
        flush()
    return [c for c in chunks if len(c.text.strip()) >= 20]


# --- JSON -----------------------------------------------------------------------------
def _flatten(obj, prefix: str = "", out: list[str] | None = None, depth: int = 0) -> list[str]:
    out = [] if out is None else out
    if isinstance(obj, dict):
        for k, v in obj.items():
            key = f"{prefix}.{k}" if prefix else str(k)
            _flatten(v, key, out, depth + 1)
    elif isinstance(obj, list):
        if all(not isinstance(x, (dict, list)) for x in obj):
            out.append(f"{prefix}: {', '.join(str(x) for x in obj)}")
        else:
            for i, x in enumerate(obj):
                _flatten(x, f"{prefix}[{i}]", out, depth + 1)
    else:
        out.append(f"{prefix}: {obj}")
    return out


def _item_name(item, idx: int) -> str:
    if isinstance(item, dict):
        for k in ("ten", "tên", "name", "label", "model", "id", "ma", "mã", "thanh", "kieu", "code"):
            if k in item and isinstance(item[k], (str, int)):
                return str(item[k])
    return f"#{idx + 1}"


def _any_pending(obj) -> bool:
    if isinstance(obj, dict):
        if obj.get("pending_workshop") is True:
            return True
        return any(_any_pending(v) for v in obj.values())
    if isinstance(obj, list):
        return any(_any_pending(v) for v in obj)
    return False


def _json_chunk(source: str, path: list[str], obj, max_chars: int) -> list[Chunk]:
    lines = _flatten(obj)
    out: list[Chunk] = []
    cur: list[str] = []
    for ln in lines:
        if cur and sum(len(x) + 1 for x in cur) + len(ln) > max_chars:
            out.append(Chunk(source, path, 1, "\n".join(cur), "json", " ".join(path)))
            cur = []
        cur.append(ln[: max_chars])
    if cur:
        out.append(Chunk(source, path, 1, "\n".join(cur), "json", " ".join(path)))
    for c in out:
        c.meta["pending"] = _any_pending(obj)
    return out


def chunk_json(text: str, source: str, *, max_chars: int = 1200) -> list[Chunk]:
    data = json.loads(text)
    title = Path(source).name
    chunks: list[Chunk] = []
    if isinstance(data, dict):
        desc = data.get("_mo_ta") or data.get("_note") or data.get("_description")
        if isinstance(desc, str):
            short = re.split(r"(?<=[.(])\s", desc, maxsplit=1)[0].rstrip(" .(")
            title = f"{title}: {short[:70]}"
            head = {k: v for k, v in data.items() if k.startswith("_")}
            chunks += _json_chunk(source, [title], head, max_chars)
        for key, val in data.items():
            if key.startswith("_") or key.startswith("$"):
                continue
            if isinstance(val, list) and val and all(isinstance(x, dict) for x in val):
                for i, item in enumerate(val):
                    name = _item_name(item, i)
                    sub = {k: v for k, v in item.items() if not (isinstance(v, list) and v and all(isinstance(x, dict) for x in v))}
                    chunks += _json_chunk(source, [title, key, name], sub, max_chars)
                    # danh sách con (vd preset → machines) thành đoạn riêng
                    for sk, sv in item.items():
                        if isinstance(sv, list) and sv and all(isinstance(x, dict) for x in sv):
                            for j, sitem in enumerate(sv):
                                chunks += _json_chunk(source, [title, key, name, sk, _item_name(sitem, j)], sitem, max_chars)
            else:
                chunks += _json_chunk(source, [title, key], val, max_chars)
    else:
        chunks += _json_chunk(source, [title], data, max_chars)
    return chunks
