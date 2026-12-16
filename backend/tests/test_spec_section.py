"""scripts/spec_section.py: print one spec section as plain text."""
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
_spec = importlib.util.spec_from_file_location("spec_section", ROOT / "scripts" / "spec_section.py")
spec_section = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(spec_section)

HTML = """<!DOCTYPE html><html><head><title>t</title><style>h2{color:red}</style></head><body>
<h2 id="a1">A1. Tổng quan</h2>
<p>Đoạn <b>một</b> &gt; hai.</p>
<svg><text>không in</text></svg>
<script>var x = "không in";</script>
<h3>A1.1 Con</h3><p>Mục con thuộc A1.</p>
<div id="t1"><table><tr><th>Mã</th><th>Việc</th></tr><tr><td>EX1</td><td>Xuất BMP</td></tr></table></div>
<p>Sau bảng, vẫn A1.</p>
<h2 id="b2">B2. Đang làm</h2>
<ul><li>Việc một</li><li>Việc hai <img src="x.png" alt="ảnh mẫu"></li></ul>
<h2 id="b3">B3</h2><p>Cuối.</p>
</body></html>"""


def _sections(tmp_path):
    f = tmp_path / "spec.html"
    f.write_text(HTML, encoding="utf-8")
    return {s["id"]: s["text"] for s in spec_section.parse(f)}


def test_heading_section_runs_to_next_same_level_heading(tmp_path):
    a1 = _sections(tmp_path)["a1"]
    assert a1.startswith("## A1. Tổng quan")
    assert "Đoạn một > hai." in a1
    assert "### A1.1 Con" in a1 and "Sau bảng, vẫn A1." in a1
    assert "B2. Đang làm" not in a1


def test_scripts_styles_and_svg_are_skipped(tmp_path):
    text = "".join(_sections(tmp_path).values())
    assert "không in" not in text and "color:red" not in text


def test_element_id_covers_only_that_element(tmp_path):
    t1 = _sections(tmp_path)["t1"]
    assert "Mã | Việc" in t1 and "EX1 | Xuất BMP" in t1
    assert "Sau bảng" not in t1


def test_lists_and_image_alt(tmp_path):
    b2 = _sections(tmp_path)["b2"]
    assert "- Việc một" in b2 and "[hình: ảnh mẫu]" in b2
    assert "Cuối." not in b2


def test_cli_prints_section_and_reports_missing_id(tmp_path, capsys):
    f = tmp_path / "spec.html"
    f.write_text(HTML, encoding="utf-8")
    assert spec_section.main(["--file", str(f), "B2"]) == 0
    assert "Việc hai" in capsys.readouterr().out
    assert spec_section.main(["--file", str(f), "zz"]) == 1
    assert "no id 'zz'" in capsys.readouterr().err


def test_real_spec_has_the_fixed_ids_and_sections_are_small():
    secs = {s["id"]: s["text"] for s in spec_section.parse(spec_section.DEFAULT_FILE)}
    for sid in ("a1", "a5", "b1", "b2", "b3", "b4", "b5", "p3", "t1", "t2", "t3"):
        assert sid in secs, sid
        assert secs[sid].strip(), sid
    raw = spec_section.DEFAULT_FILE.stat().st_size
    assert len(secs["a1"].encode("utf-8")) < raw / 10
