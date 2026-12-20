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
    assert tab.CSS_TAG in once and tab.JS_TAG in once
    assert tab.patch(once) == once


def test_brain_json_valid():
    data = json.loads((ROOT / "scripts" / "dash" / "page" / "brain.json").read_text(encoding="utf-8"))
    assert data["rows"] and all({"title", "state"} <= set(r) for r in data["rows"])
