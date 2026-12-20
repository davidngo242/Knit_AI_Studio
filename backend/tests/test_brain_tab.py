"""Dash Knit, tab Bộ não AI (scripts/dash/page/add_brain_tab.py): chèn tab đúng chỗ, chạy lại không chèn thêm."""
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
_spec = importlib.util.spec_from_file_location("add_brain_tab", ROOT / "scripts" / "dash" / "page" / "add_brain_tab.py")
tab = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tab)

PAGE = """<html><head><link rel="stylesheet" href="kd2.css">
</head><body><nav class="nav">
  <button data-tab="team">Nhóm</button>
 </nav>
<main><section id="team"></section>
</main>
<script src="kd2.js"></script>
</body></html>"""


def test_patch_inserts_once():
    once = tab.patch(PAGE)
    assert once.count('id="tab-brain"') == 1 and once.count('<section id="brain"') == 1
    assert once.index('id="tab-brain"') < once.index("</nav>") < once.index('<section id="brain"') < once.index("</main>")
    assert tab.CSS_TAG in once and tab.JS_TAG in once and tab.KB_TAG in once
    assert once.index(tab.KB_TAG) < once.index(tab.JS_TAG)
    assert tab.patch(once) == once


def test_brain_json_valid():
    page = ROOT / "scripts" / "dash" / "page"
    data = json.loads((page / "brain.json").read_text(encoding="utf-8"))
    assert data["rows"] and all({"title", "state"} <= set(r) for r in data["rows"])
    motifs = json.loads((page / "brain_motifs.json").read_text(encoding="utf-8"))
    assert motifs["seeds"] and motifs["float_limit"] == {"7G": 4, "12G": 6}
    kb = json.loads((page / "brain_kb.json").read_text(encoding="utf-8"))
    assert kb["chunks"] and all({"t", "x", "c", "tr"} <= set(c) for c in kb["chunks"])


def test_brain_motifs_match_code():
    """brain_motifs.json phải khớp code hiện tại (xuất lại bằng export_brain_data.py khi đổi luật hoặc kho)."""
    import sys
    sys.path.insert(0, str(ROOT / "backend"))
    spec = importlib.util.spec_from_file_location("export_brain_data", ROOT / "scripts" / "dash" / "page" / "export_brain_data.py")
    ex = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ex)
    saved = json.loads((ROOT / "scripts" / "dash" / "page" / "brain_motifs.json").read_text(encoding="utf-8"))
    assert json.loads(json.dumps(ex.export_motifs(), ensure_ascii=False)) == saved
