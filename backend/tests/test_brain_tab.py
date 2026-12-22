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
    assert once.index(tab.KB_TAG) < once.index(tab.DRAW_TAG) < once.index(tab.JS_TAG)
    assert tab.patch(once) == once


def test_brain_json_valid():
    page = ROOT / "scripts" / "dash" / "page"
    data = json.loads((page / "brain.json").read_text(encoding="utf-8"))
    assert data["need"] and all({"title", "why", "how"} <= set(r) for r in data["need"])
    assert data["able"] and all({"title", "state", "now", "next"} <= set(r) for r in data["able"])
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


NODE_DRAW = r"""
global.window = {}; global.document = {readyState: 'complete', getElementById: () => null};
global.localStorage = {getItem: () => null, setItem() {}};
require(process.argv[1]);
(async () => {
  const D = window.KnitDraw, out = [];
  for (const gauge of ['7G', '12G']) for (const name of [...D.pictograms(), 'con voi', 'cái ô']) {
    const r = await D.drawFull(name, {gauge, useModel: false});
    out.push({gauge, name, partial: r.partial || null, cells: r.cells || null, ok: Boolean(r.checks && r.checks.ok), label: r.label});
  }
  console.log(JSON.stringify(out));
})();
"""


def test_brain_draw_matches_engine_cell_by_cell():
    """Bản JS trên tab và engine vẽ ra cùng một lưới, và lưới đó qua bộ kiểm của engine."""
    import json
    import shutil
    import subprocess
    from pathlib import Path

    import numpy as np
    import pytest

    from engine import motif_blocks as mb
    from engine import motif_draw as md

    node = shutil.which("node")
    if not node:
        pytest.skip("không có node")
    js = Path(__file__).resolve().parents[2] / "scripts" / "dash" / "page" / "brain-draw.js"
    r = subprocess.run([node, "-e", NODE_DRAW, str(js)], capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert r.returncode == 0, r.stderr
    rows = json.loads(r.stdout)
    assert len(rows) >= 60
    for d in rows:
        who = (d["gauge"], d["name"])
        assert d["cells"] and d["ok"] and not d["partial"], who
        a = np.asarray(d["cells"])
        assert mb.float_report(a, mb.float_limit(d["gauge"])).ok, who
        assert a.max() == 1 and a.shape[1] <= md.size_of(d["gauge"])["max"] + 2 * md.MARGIN[1], who
        assert d["label"] == "external_unverified", who
        pic = md.find_pictogram(d["name"])
        assert md.repair(pic.grid(d["gauge"]), d["gauge"]).cells == d["cells"], who
