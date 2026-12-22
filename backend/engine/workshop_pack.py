"""engine.workshop_pack (P6): one command that builds the workshop folder (19-20/12).

For each source ``.DAT`` (a file or a folder): write the text with :mod:`engine.dat_text`, check the
result with :mod:`engine.dat_check` against the source, and save, per file, in one folder:
the source and the new ``.DAT`` (both hold only the piece with the text, :mod:`engine.dat_split`),
before/after pictures, the cell-diff report and the check report.
``TONG-KET.md`` sums up every file and the two automatic "ready to weave" conditions
(only the text changed; 0 red findings). Nothing here writes ``.000``; the result stays
"thử nghiệm, chưa dệt kiểm chứng" until the workshop run.

    python -m engine.workshop_pack FILE_OR_FOLDER "TEXT" -o OUT_FOLDER
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

from engine import dat_check, pixel_font
from engine.dat2png import find_dat
from engine.dat_check import CheckReport
from engine.dat_io import STATUS_LABEL, DatFormatError
from engine.dat_split import single_piece
from engine.dat_text import DatTextError, TextResult, write_text


@dataclass
class FileResult:
    name: str                       # name shown to the user (folder + path inside it)
    folder: str                     # sub-folder of the output
    error: str | None = None        # why no new file was written
    text: TextResult | None = None
    check: CheckReport | None = None
    files: list[str] = field(default_factory=list)
    dropped: int = 0                # other pieces of the source drawing, left out of both .DAT files

    @property
    def only_text_changed(self) -> bool:
        if self.text is None:
            return False
        d = self.text.report["diff"]
        return bool(d["only_inside_regions"] and d["wrapper_same"])

    @property
    def ready(self) -> bool:
        """The two conditions this tool can judge. KnitPaint and the weaver judge the rest."""
        return self.only_text_changed and self.check is not None and self.check.ok


def _slug(name: str) -> str:
    return re.sub(r"[^\w.-]+", "_", Path(name).with_suffix("").as_posix(), flags=re.UNICODE).strip("_") or "file"


def _unique(slug: str, used: set[str]) -> str:
    out, k = slug, 2
    while out.lower() in used:
        out, k = f"{slug}_{k}", k + 1
    used.add(out.lower())
    return out


def is_product(path: Path) -> bool:
    """A ``-GOC.DAT`` or ``-KNITAI.DAT`` this tool wrote earlier (its report sits next to it)."""
    m = re.fullmatch(r"(.+)-(GOC|KNITAI)\.DAT", path.name)
    return m is not None and (path.parent / f"{m[1]}-bao-cao-so-o.json").is_file()


def set_aside(folder: Path) -> list[str]:
    """Rename the ``-KNITAI.DAT`` of an earlier run to ``.DAT.cu``: when this run writes no new file,
    the old one must not be taken to the machine. Nothing is deleted."""
    old = [p for p in folder.glob("*-KNITAI.DAT") if is_product(p)] if folder.is_dir() else []
    return [p.replace(p.with_name(p.name + ".cu")).name for p in old]


def diff_report_md(r: FileResult) -> str:
    rep, d = r.text.report, r.text.report["diff"]
    box, piece = rep["text_box"], rep["piece"]
    lines = [
        f"# Báo cáo so ô: {r.name}", f"Trạng thái: {STATUS_LABEL}", "",
        f"- Chữ: `{rep['text']}`, mảnh {piece['index']}, cột {box['x']}, hàng {box['y']} (từ trên), "
        f"{box['width']} kim × {box['height']} hàng, cách đáy {box['y_from_bottom']} hàng",
        f"- Mã nền: {rep['background_codes']}; mã chữ: {rep['ink_code']}; nền phẳng: {'có' if rep['panel'] else 'không'}",
        f"- Vùng được phép đổi: x={rep['region']['x']} y={rep['region']['y']} {rep['region']['width']} × {rep['region']['height']}",
        *([f"- Hai file `.DAT` chỉ chứa mảnh {piece['index']}; {r.dropped} mảnh khác của bản vẽ gốc không đưa vào"]
          if r.dropped else []),
        "", "| Mục | Giá trị |", "|---|---|",
        f"| Số ô đổi (tổng) | {d['changed']} |",
        f"| **Ô đổi ngoài vùng chữ** | **{d['outside']}** |",
        f"| Đổi theo mã | {', '.join(f'{k}: {v}' for k, v in d['code_changes'].items()) or 'không'} |",
        f"| Cùng kích thước | {'có' if d['same_size'] else 'KHÔNG'} |",
        f"| Header giữ nguyên | {'có' if d['header_same'] else 'KHÔNG'} |",
        f"| Bảng màu giữ nguyên | {'có' if d['palette_same'] else 'KHÔNG'} |",
        f"| Phần bọc file giữ nguyên | {'có' if d['wrapper_same'] else 'KHÔNG'} |",
        f"| Chỉ đổi trong vùng chữ | {'ĐẠT' if r.only_text_changed else 'KHÔNG ĐẠT'} |",
    ]
    if rep["warnings"]:
        lines += ["", "Cảnh báo khi ghi chữ:"] + [f"- {w}" for w in rep["warnings"]]
    return "\n".join(lines) + "\n"


def process_file(path: Path, name: str, text: str, out: Path, folder: str, limits, **opts) -> FileResult:
    res = FileResult(name, folder)
    try:
        src = path.read_bytes()
        res.text = write_text(src, text, **opts)
        one = single_piece(src, res.text.data, res.text.report["piece"]["index"], Path(name).stem)
    except (DatTextError, DatFormatError, OSError) as e:
        res.text = None
        res.error = str(e)
        aside = set_aside(out / folder)
        if aside:
            res.error += f" (file lần chạy trước đã đổi tên thành {', '.join(aside)}, không dùng)"
        return res
    res.check = dat_check.check_bytes(one.edited, limits, one.source, name=f"{name} (KNITAI)", source_name=name)
    d = out / folder
    d.mkdir(parents=True, exist_ok=True)
    stem = one.stem
    res.dropped = one.dropped
    items = {
        f"{stem}-GOC.DAT": one.source,
        f"{stem}-KNITAI.DAT": one.edited,
        f"{stem}-truoc.png": res.text.before_png,
        f"{stem}-sau.png": res.text.after_png,
        f"{stem}-bao-cao-so-o.md": diff_report_md(res).encode("utf-8"),
        f"{stem}-bao-cao-so-o.json": json.dumps(res.text.report, ensure_ascii=False, indent=1).encode("utf-8"),
        f"{stem}-bao-cao-kiem.txt": (dat_check.format_report(res.check) + "\n").encode("utf-8"),
        f"{stem}-bao-cao-kiem.json": json.dumps(res.check.to_dict(), ensure_ascii=False, indent=1).encode("utf-8"),
    }
    for fname, data in items.items():
        (d / fname).write_bytes(data)
        res.files.append(f"{folder}/{fname}")
    return res


def summary_md(results: list[FileResult], text: str, gauge: str, skipped: list[str] = ()) -> str:
    ok = [r for r in results if r.text]
    lines = [
        "# Bộ file buổi xưởng (KnitAI)", f"Trạng thái: {STATUS_LABEL}. Chưa dệt, chưa có `.000`.", "",
        f"Chữ: `{text}`; cỡ kim kiểm: {gauge}; {len(ok)}/{len(results)} file ghi được.", "",
        "| File | Ô đổi | Ngoài vùng chữ | Đỏ | Vàng | 2 điều kiện tự kiểm |", "|---|---|---|---|---|---|",
    ]
    for r in ok:
        d = r.text.report["diff"]
        lines.append(f"| {r.name} | {d['changed']} | {d['outside']} | {r.check.count(dat_check.ERROR)} | "
                     f"{r.check.count(dat_check.WARNING)} | {'ĐẠT' if r.ready else 'KHÔNG ĐẠT'} |")
    bad = [r for r in results if r.error]
    if bad:
        lines += ["", "## File không ghi được (không có file KnitAI, không dệt)", ""]
        lines += [f"- {r.name}: {r.error}" for r in bad]
    yellow = [(r, f) for r in ok for f in r.check.findings if f.level == dat_check.WARNING]
    writing = [(r, w) for r in ok for w in r.text.report["warnings"]]
    if writing:
        lines += ["", "## Cảnh báo khi ghi chữ (đọc cùng thợ trước khi dệt)", ""]
        lines += [f"- {r.name}: {w}" for r, w in writing]
    if yellow:
        lines += ["", "## Cảnh báo vàng (đọc cùng thợ trước khi dệt)", ""]
        lines += [f"- {r.name}, {f.check}" + (f" mảnh {f.piece}" if f.piece is not None else "") + f": {f.message}"
                  for r, f in yellow]
    if skipped:
        lines += ["", "## Bỏ qua (kết quả của lần chạy trước)", ""] + [f"- {n}" for n in skipped]
    lines += [
        "", "## Còn lại phải làm ở xưởng (công cụ này không kiểm được)", "",
        "3. KnitPaint mở đúng hướng, đúng màu; Auto Process chạy không báo lỗi; thợ KnitPaint xem lại.",
        "4. Chạy Auto Process bài gốc (`-GOC.DAT`) ra `.000` làm mốc, giữ lại.",
        "5. Đến 7: thợ máy đứng máy, tốc độ thấp, sợi thử, 1 miếng; chỉ nạp `.000` do KnitPaint xưởng sinh ra.",
    ]
    return "\n".join(lines) + "\n"


def build(inputs, text: str, out: Path, *, gauge: str = "12G", **opts) -> list[FileResult]:
    if Path(text.strip()).suffix.lower() == ".dat":  # "BO.DAT" is valid text for the font
        raise ValueError(f"Chữ cần ghi là {text!r}, giống tên file .DAT: thiếu TEXT ở đối số cuối?")
    limits = dat_check.load_limits(gauge)
    named = {Path(p) for p in inputs}
    found = find_dat(inputs)
    files = [(p, n) for p, n in found if p in named or not is_product(p)]
    skipped = [n for p, n in found if p not in named and is_product(p)]
    used: set[str] = set()
    results = [process_file(p, n, text, out, _unique(_slug(n), used), limits, **opts) for p, n in files]
    out.mkdir(parents=True, exist_ok=True)
    (out / "TONG-KET.md").write_text(summary_md(results, text, gauge, skipped), encoding="utf-8")
    (out / "tong-ket.json").write_text(json.dumps({
        "status": STATUS_LABEL, "text": text, "gauge": gauge,
        "files": [{"name": r.name, "folder": r.folder, "error": r.error, "ready": r.ready,
                   "only_text_changed": r.only_text_changed,
                   "errors": r.check.count(dat_check.ERROR) if r.check else None,
                   "warnings": r.check.count(dat_check.WARNING) if r.check else None,
                   "text_warnings": r.text.report["warnings"] if r.text else None,
                   "files": r.files} for r in results]}, ensure_ascii=False, indent=1), encoding="utf-8")
    return results


def main(argv=None) -> int:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(prog="python -m engine.workshop_pack",
                                 description=f"Dựng bộ file buổi xưởng từ .DAT bo cổ ({STATUS_LABEL})")
    ap.add_argument("inputs", nargs="+", help="file .DAT hoặc thư mục, rồi TEXT (đối số cuối)")
    ap.add_argument("-o", "--out", required=True, help="thư mục ghi kết quả")
    ap.add_argument("--gauge", default="12G")
    ap.add_argument("--piece", type=int)
    ap.add_argument("--x", type=int)
    ap.add_argument("--y", type=int)
    ap.add_argument("--ink", type=int)
    ap.add_argument("--stroke-x", type=int, default=pixel_font.DEFAULT_STROKE_X)
    ap.add_argument("--stroke-y", type=int, default=pixel_font.DEFAULT_STROKE_Y)
    ap.add_argument("--spacing", type=int, default=1)
    ap.add_argument("--rotate180", action="store_true")
    ap.add_argument("--panel", action="store_true")
    ap.add_argument("--allow-structure-change", action="store_true")
    a = ap.parse_args(argv)
    if len(a.inputs) < 2:
        ap.error("cần ít nhất 1 FILE_HOẶC_THƯ_MỤC và TEXT (đối số cuối)")
    *inputs, text = a.inputs
    try:
        results = build(inputs, text, Path(a.out), gauge=a.gauge, piece=a.piece, x=a.x, y=a.y, ink=a.ink,
                        stroke_x=a.stroke_x, stroke_y=a.stroke_y, spacing=a.spacing, rotate180=a.rotate180,
                        panel=a.panel, allow_structure_change=a.allow_structure_change)
    except ValueError as e:
        print(e, file=sys.stderr)
        return 2
    if not results:
        print("không thấy file .DAT nào", file=sys.stderr)
        return 2
    for r in results:
        if r.error:
            print(f"BỎ   {r.name}: {r.error}")
        else:
            d = r.text.report["diff"]
            print(f"{'ĐẠT ' if r.ready else 'LỖI '} {r.name}: ô đổi {d['changed']}, ngoài vùng {d['outside']}, "
                  f"đỏ {r.check.count(dat_check.ERROR)}, vàng {r.check.count(dat_check.WARNING)}")
            for w in r.text.report["warnings"]:
                print(f"     cảnh báo khi ghi chữ: {w}")
    written = [r for r in results if r.text]
    print(f"{len(written)}/{len(results)} file ghi được, {sum(not r.ready for r in written)} chưa đạt; "
          f"tổng kết: {Path(a.out) / 'TONG-KET.md'} ({STATUS_LABEL})")
    return 0 if written and all(r.ready for r in written) else 1


if __name__ == "__main__":
    sys.exit(main())
