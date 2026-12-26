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


def test_brain_fit_matches_engine():
    """brain_fit.json là kết quả so thật của engine.baseline, và không có tên mẫu xưởng."""
    import importlib.util as iu
    page = ROOT / "scripts" / "dash" / "page"
    spec = iu.spec_from_file_location("export_brain_data", page / "export_brain_data.py")
    ex = iu.module_from_spec(spec)
    spec.loader.exec_module(ex)
    text = (page / "brain_fit.json").read_text(encoding="utf-8")
    assert json.loads(json.dumps(ex.export_fit())) == json.loads(text) and "MAU" not in text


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


NODE_ICON = r"""
global.window = {}; global.document = {readyState: 'complete', getElementById: () => null};
global.localStorage = {getItem: () => null, setItem() {}};
const icons = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
global.fetch = async () => ({ok: true, json: async () => icons});
require(process.argv[1]);
(async () => {
  const D = window.KnitDraw, draw = [], find = {};
  for (const i of icons.icons) for (const gauge of ['12G', '7G']) for (const name of (gauge === '12G' ? i.aliases : [i.name])) {
    const r = await D.drawFull(name, {gauge, useModel: false});
    draw.push({gauge, name, icon: i.name, has: Boolean(i[gauge]), via: r.via, raw: i[gauge] || null, cells: r.cells || null, label: r.label || null});
  }
  for (const s of JSON.parse(process.argv[3])) find[s] = await D.findIcon(s);
  console.log(JSON.stringify({draw, find}));
})();
"""


def test_brain_icons():
    """Kho biểu tượng: mọi tên gọi ra đúng hình không cần model, lưới trùng engine và qua bộ kiểm; tên lạ không bị nhận nhầm."""
    import shutil
    import subprocess

    import numpy as np
    import pytest

    from engine import motif_blocks as mb
    from engine import motif_draw as md
    from engine import motif_icons

    node = shutil.which("node")
    if not node:
        pytest.skip("không có node")
    page = ROOT / "scripts" / "dash" / "page"
    icons = ROOT / "backend" / "engine" / "icons"
    want = {
        "khăn 12G con hồng hạc trắng nền xanh navy": ("hồng hạc", "khăn 12g con trắng nền xanh navy"),
        "áo len hình quả cam": ("quả cam", "áo len hình"),
        "ao len 12G hinh hoa huong duong": ("hoa hướng dương", "ao len 12g hinh"),
        "hình hổ vàng": ("con hổ", "hình vàng"),
        "con bò cạp": None, "con chuột túi": None, "cây thông": None, "chữ \"con ếch\"": None, "áo pin nền đỏ": None,
    }
    r = subprocess.run([node, "-e", NODE_ICON, str(page / "brain-draw.js"), str(icons / "icons.json"), json.dumps(list(want))],
                       capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert r.returncode == 0, r.stderr
    got = json.loads(r.stdout)
    for s, w in want.items():
        f = got["find"][s]
        assert (f and (f["name"], f["rest"])) == w, s
        h = motif_icons.find(s)  # engine phải tra giống hệt tab
        assert (h and (h.icon.name, h.rest)) == w, s
    assert len(got["draw"]) > 800
    for d in got["draw"]:
        who = (d["gauge"], d["name"])
        if not d["has"]:
            assert d["via"] != "bieu_tuong", who
            continue
        assert d["via"] == "bieu_tuong" and d["label"] == "external_unverified", who
        if d["name"] != d["icon"]:
            continue
        w, rows = d["raw"].split(":")
        g = [[int(c) for c in f"{int(x, 36):0{int(w)}b}"] for x in rows.split(",")]
        assert md.repair(g, d["gauge"]).cells == d["cells"], who
        assert mb.float_report(np.asarray(d["cells"]), mb.float_limit(d["gauge"])).ok, who
        assert len(d["cells"][0]) <= md.size_of(d["gauge"])["max"] + 2 * md.MARGIN[1], who


def test_brain_icons_match_list():
    """Tên trong icons.json đúng danh sách icons.txt; sửa danh sách thì chạy lại gen_brain_icons.py."""
    icons = ROOT / "backend" / "engine" / "icons"
    data = json.loads((icons / "icons.json").read_text(encoding="utf-8"))
    rows = [ln.split("|") for ln in (icons / "icons.txt").read_text(encoding="utf-8").splitlines() if ln and ln[0] != "#"]
    assert data["license"] == "OFL-1.1" and "Noto Emoji" in data["credit"]
    assert [(r[1].split(",")[0].strip(" !"), r[2] == "7") for r in rows] == [(i["name"], "7G" in i) for i in data["icons"]]


NODE_PHRASES = r"""
const fs = require('fs'); const src = fs.readFileSync(process.argv[1], 'utf-8');
const between = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const code = between('const VN =', '/* app.search.text.fold_words') + between('/* ---------- 0. ', '/* ---------- 1. ') + '; return {prepare, offTopic};';
const T = new Function('M', code)(JSON.parse(fs.readFileSync(process.argv[2], 'utf-8')));
const lines = JSON.parse(fs.readFileSync(0, 'utf-8'));
console.log(JSON.stringify(lines.map((s) => [T.prepare(s), Boolean(T.offTopic(s))])));
"""


def test_brain_phrases_match_app():
    """Tab Bộ não AI viết lại câu nói đời thường giống hệt app, trên cả bộ câu khó."""
    import shutil
    import subprocess

    import pytest
    from app.ai import phrases
    node = shutil.which("node")
    if not node:
        pytest.skip("không có node")
    page = ROOT / "scripts" / "dash" / "page"
    lines = [d["cau"] for d in json.loads((ROOT / "scripts" / "eval" / "cau_kho.json").read_text(encoding="utf-8"))]
    out = subprocess.run([node, "-e", NODE_PHRASES, str(page / "brain.js"), str(page / "brain_motifs.json")],
                         input=json.dumps(lines), capture_output=True, text=True, encoding="utf-8", check=True).stdout
    for line, (said, off) in zip(lines, json.loads(out), strict=True):
        assert said == phrases.prepare(line), line
        assert off == phrases.off_topic(line), line
