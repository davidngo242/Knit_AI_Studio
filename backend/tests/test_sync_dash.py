"""Dash Knit sync script (scripts/dash/sync_dash.py): parsers, pm.json rules, end-to-end offline run."""
import importlib.util
import json
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
_spec = importlib.util.spec_from_file_location("sync_dash", ROOT / "scripts" / "dash" / "sync_dash.py")
sync = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(sync)

ISSUES = """# Issues

| Mã | Loại | Mức | Trạng thái | Tiêu đề |
|---|---|---|---|---|
| AG-001 | Lỗi | Cao | Còn mở | Lưới lệch |
| AG-002 | Lỗi | Thấp | Đã sửa PR #9 | Chữ tràn |
| AG-003 | Lỗi | Thấp | Chờ G0 | Hướng 20/30 |

### AG-001 Lưới lệch
- Ngày giờ: 15/12/2026 10:00
- Vị trí: Studio
- Gợi ý giải pháp: sửa `grid.ts`
  thêm dòng hai
"""

SPEC = """<p>Bản <b>2.58</b> · cập nhật <b>15/12/2026</b></p>
<section id="b1"><div class="tricol ok"><ul><li>P1 <b>xong</b></li></ul></div>
<div class="tricol wait"><ul><li>P4</li><li>P5</li></ul></div></section>
<table id="b2"><tbody><tr><th>Ngày</th></tr>
<tr><td>15/12</td><td>Code</td><td>Bộ ghi .DAT</td><td>Claude</td><td>Đang làm</td></tr></tbody></table>
<table id="b3"><tbody><tr><td>Đo mật độ</td><td>Xưởng</td><td>Thợ</td><td>Chờ lịch</td></tr></tbody></table>
<table id="b4"><tbody><tr><td>v0.9</td><td>Code</td><td>15/12</td><td>pytest -q 684 pass</td><td>PR #173</td><td>Xong</td></tr></tbody></table>
<div id="p3"><table><tr><td>UAT-01</td><td>Bo cổ</td><td>ảnh</td><td>đúng</td><td>Chờ</td></tr></table></div>
<div id="p4"><table><tr><td>2.58 Mới 15/12</td><td>15/12</td><td>Gỡ c18</td></tr></table></div>
<div id="p5"></div>
"""

AGENT = """| Mã | Việc | Trạng thái | Kết quả |
|---|---|---|---|
| [BUG-005](BUG-005.md) | Hai lỗi chặn | Xong (PR #170) | PR |
| [UI-008](../ui/UI-008.md) | Màn ghi chữ | Chờ API P4 | PR |
"""

UI = """| Mã | Màn | Trạng thái | Việc |
|---|---|---|---|
| [UI-002](UI-002.md) | Điện thoại | Không làm | Thanh trên vỡ |
| [UI-008](UI-008.md) | Xuất xưởng | Chờ API P4 | Màn ghi chữ |
"""


def _pr(n, title, state, updated="2026-12-15T10:00:00Z"):
    return {"number": n, "title": title, "branch": "b", "state": state, "updated": updated, "url": ""}


def _task(id_, ref="", title="", status="Cần làm", result=""):
    return {"id": id_, "ref": ref, "title": title or id_, "status": status, "result": result,
            "updated": "2026-12-14T00:00:00Z"}


def test_parse_issues_reads_table_and_detail_blocks():
    rows = {r["id"]: r for r in sync.parse_issues(ISSUES)}
    assert set(rows) == {"AG-001", "AG-002", "AG-003"}
    assert rows["AG-001"]["open"] and rows["AG-001"]["group"] == "Còn mở"
    assert not rows["AG-002"]["open"] and rows["AG-002"]["group"] == "Xong"
    assert rows["AG-003"]["group"] == "Chờ G0/xưởng"
    assert rows["AG-001"]["when"] == "15/12/2026 10:00"
    assert rows["AG-001"]["fix"] == "sửa grid.ts\n  thêm dòng hai"


def test_parse_spec_sections():
    s = sync.parse_spec(SPEC)
    assert s["version"] == "bản 2.58, 15/12/2026"
    assert [w["section"] for w in s["work"]] == ["Đang làm (B2)", "Chờ xưởng (B3)"]
    assert s["milestones"][0]["pytest_pass"] == 684
    assert [r["item"] for r in s["spec_status"]] == ["P1 xong", "P4", "P5"]
    assert s["uat"][0]["id"] == "UAT-01"
    assert s["spec_history"][0] == {"version": "2.58", "when": "15/12", "change": "Gỡ c18"}


def test_parse_cards_resolves_card_file_paths():
    cards = sync.parse_cards("docs/tasks/agent/README.md", AGENT)
    assert [(c["id"], c["file"]) for c in cards] == [
        ("BUG-005", "docs/tasks/agent/BUG-005.md"), ("UI-008", "docs/tasks/ui/UI-008.md")]
    assert cards[0]["what"] == "Hai lỗi chặn"
    ui = sync.parse_cards("docs/tasks/ui/README.md", UI)
    assert ui[0]["what"] == "Thanh trên vỡ"  # UI index keeps the task text in column 4


@pytest.mark.parametrize("status,done", [("Xong (PR #170)", True), ("Không làm", True),
                                         ("Chờ API P4", False), ("Đang làm", False),
                                         ("Giao", False), ("Bỏ vì trùng", True),
                                         # AG-076 edge cases
                                         ("Chưa xong", False), ("Đợt 1 xong (PR 59), đợt 2 đang làm", False),
                                         ("Đã hủy", True), ("Hoãn, không làm", True), ("Review", False)])
def test_card_done_matches_page_rule(status, done):
    assert sync.card_done(status) is done


def test_derive_pm_moves_status_forward_only():
    pm = {"tasks": [
        _task("T-p1", ref="P1"),
        _task("T-p4", ref="P4"),
        _task("T-p5", ref="P5", status="Chờ duyệt"),
        _task("T-ag2", ref="AG-002"),
        _task("T-ag1", ref="AG-001"),
        _task("T-bug", ref="BUG-005"),
        _task("T-ui2", title="UI-002: điện thoại"),
        _task("T-ui8", ref="UI-008"),
        _task("T-done", ref="P1", status="Hoàn thành", result="giữ"),
    ]}
    prs = [_pr(169, "feat: dat_io (P1)", "Đã merge", "2026-12-15T07:30:00Z"),
           _pr(180, "feat: font (P4)", "Đang mở"),
           _pr(181, "feat: checks (P5)", "Đang mở")]
    issues = sync.parse_issues(ISSUES)
    cards = sync.parse_cards("docs/tasks/agent/README.md", AGENT) + \
        sync.parse_cards("docs/tasks/ui/README.md", UI)[:1]
    changes = sync.derive_pm(pm, prs, issues, cards)
    t = {x["id"]: x for x in pm["tasks"]}
    assert t["T-p1"]["status"] == "Hoàn thành"
    assert t["T-p1"]["updated"] == "2026-12-15T07:30:00Z"
    assert t["T-p1"]["result"].startswith("PR #169 đã merge 15/12")
    assert t["T-p4"]["status"] == "Chờ duyệt"  # open PR = Chờ duyệt (scripts/dash/README.md)
    assert t["T-p5"]["status"] == "Chờ duyệt"  # open PR never moves a task back
    assert t["T-ag2"]["status"] == "Hoàn thành"
    assert t["T-ag1"]["status"] == "Cần làm"
    assert t["T-bug"]["status"] == "Hoàn thành"
    assert t["T-ui2"]["status"] == "Đã hủy"
    assert t["T-ui8"]["status"] == "Cần làm"
    assert t["T-done"] == _task("T-done", ref="P1", status="Hoàn thành", result="giữ")
    assert len(changes) == 5


def test_diff_rows_summary():
    old = [{"id": "a", "v": 1}, {"id": "b", "v": 1}]
    new = [{"id": "a", "v": 2}, {"id": "c", "v": 1}]
    assert sync.diff_rows(old, new) == "thêm 1 (c); bớt 1 (b); đổi 1 (a)"
    assert sync.diff_rows(old, old) == "không đổi"


def _git(repo, *args):
    subprocess.run(["git", "-C", str(repo), *args], check=True, capture_output=True)


class _FakeRepo:
    def __init__(self, files):
        self.files = files

    def show(self, rel):
        return self.files[rel]

    def changed_at(self, rel):
        return "2026-12-22T00:00:00Z" if rel in self.files else ""


def test_load_issues_reads_open_and_closed_files():
    closed = ISSUES.replace("AG-00", "AG-01").replace("Còn mở", "Đã sửa PR #1") + "- Trạng thái: Đã sửa\n"
    both = _FakeRepo({sync.ISSUES_PATH: ISSUES.replace(
        "\n\n### ", "\n| AG-012 | Lỗi | Cao | Còn mở | Mở lại |\n\n### "),
                      sync.CLOSED_ISSUES_PATH: closed})
    rows = sync.load_issues(both)
    assert [r["id"] for r in rows] == ["AG-001", "AG-002", "AG-003", "AG-011", "AG-012", "AG-013"]
    assert rows[4]["title"] == "Mở lại"  # an id in both files keeps the open row
    assert rows[0]["fix"].endswith("thêm dòng hai")  # closed file does not leak into the last open block
    # refs from before the split have only one file
    assert [r["id"] for r in sync.load_issues(_FakeRepo({sync.ISSUES_PATH: ISSUES}))] == [
        "AG-001", "AG-002", "AG-003"]


def test_main_offline_end_to_end(tmp_path, capsys):
    repo = tmp_path / "repo"
    for rel, text in {"docs/test-log/ISSUES.md": ISSUES, "docs/spec-knit-ai-design.html": SPEC,
                      "docs/tasks/agent/README.md": AGENT, "docs/tasks/agent/BUG-005.md": "x",
                      "docs/tasks/ui/README.md": UI, "docs/tasks/ui/UI-008.md": "x"}.items():
        p = repo / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(text, encoding="utf-8")
    _git(repo, "init", "-q")
    _git(repo, "add", ".")
    _git(repo, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "init")

    prev = tmp_path / "prev"
    prev.mkdir()
    (prev / "prs.json").write_text(json.dumps({"rows": [_pr(169, "x (P1)", "Đã merge")]}), encoding="utf-8")
    (prev / "pm.json").write_text(json.dumps({"tasks": [_task("T-p1", ref="P1")], "week": {"title": "W"}},
                                             ensure_ascii=False), encoding="utf-8")
    out = tmp_path / "out"

    assert sync.main(["--repo", str(repo), "--ref", "HEAD", "--offline", "--prev", str(prev),
                      "--out", str(out), "--dry-run"]) == 0
    assert not out.exists()

    assert sync.main(["--repo", str(repo), "--ref", "HEAD", "--offline", "--prev", str(prev),
                      "--out", str(out)]) == 0
    printed = capsys.readouterr().out
    assert "T-p1: Cần làm -> Hoàn thành" in printed

    publish = json.loads((out / "publish.json").read_text(encoding="utf-8"))
    assert sorted(p["as"] for p in publish) == sorted(
        [f"data/{n}.json" for n in sync.SNAPSHOT_FILES] + ["data/pm.json"])
    agtasks = json.loads((out / "data" / "agtasks.json").read_text(encoding="utf-8"))
    assert [r["id"] for r in agtasks["rows"]] == ["BUG-005", "UI-008", "UI-002"]  # UI-008 once
    assert all(r["updated"] for r in agtasks["rows"] if r["id"] != "UI-002")
    meta = {m["label"]: m["value"] for m in agtasks["meta"]}
    assert meta["Script"] == sync.SCRIPT and meta["main"] and meta["Chụp lúc"]
    prs = json.loads((out / "data" / "prs.json").read_text(encoding="utf-8"))
    assert prs["rows"][0]["number"] == 169 and "bản cũ" in prs["meta"][0]["value"]
    pm = json.loads((out / "data" / "pm.json").read_text(encoding="utf-8"))
    assert pm["week"] == {"title": "W"} and pm["tasks"][0]["status"] == "Hoàn thành"
    issues = json.loads((out / "data" / "issues.json").read_text(encoding="utf-8"))
    assert "updated" not in issues["rows"][0]


def test_derive_overlay_pushes_hand_edited_tasks_forward(tmp_path):
    docs = [
        {"id": "T-p1", "version": 3, "data": {"ref": "P1", "title": "Bộ ghi .DAT", "status": "Cần làm"}},
        {"id": "T-p2", "version": 2, "data": {"ref": "P2", "title": "x", "status": "Hoàn thành"}},
        {"id": "T-d", "version": 1, "data": {"ref": "Kế hoạch tuần 2", "title": "y", "status": "Cần làm"}},
    ]
    path = tmp_path / "overlay.json"
    path.write_text(json.dumps(docs, ensure_ascii=False), encoding="utf-8")
    prs = [_pr(169, "feat: dat_io (P1)", "Đã merge", "2026-12-15T07:30:00Z"),
           _pr(172, "feat: read (P2)", "Đã merge", "2026-12-15T08:00:00Z")]
    ops = sync.derive_overlay(path, prs, [], [])
    assert len(ops) == 1
    op = ops[0]
    assert op["op"] == "merge" and op["path"] == "data/pm/tasks/T-p1" and op["ifVersion"] == 3
    assert op["data"]["status"] == "Hoàn thành" and op["data"]["updated"] == "2026-12-15T07:30:00Z"


def test_derive_pm_edge_cases_ag076():
    """AG-076: draft PR, (P4/P5) tag, bare P4, several AG refs, AG code in the title, odd status."""
    pm = {"tasks": [
        _task("T-p6", ref="P6"),
        _task("T-p7", ref="P7"),
        _task("T-p8", ref="P8"),
        _task("T-multi", ref="AG-002, AG-001"),
        _task("T-multi2", ref="AG-002, AG-003"),
        _task("T-title", title="AG-002 cần anh chọn"),
        _task("T-odd", ref="P6", status="Tạm dừng"),
    ]}
    prs = [_pr(190, "feat: pack (P6/P7)", "Đã merge", "2026-12-16T07:30:00Z"),
           _pr(191, "test: thử P8", "Đã merge", "2026-12-16T08:00:00Z"),
           _pr(192, "docs: ticket (P8 docs)", "Đã merge", "2026-12-16T08:00:00Z")]
    issues = [{"id": "AG-001", "status": "Mới", "open": True},
              {"id": "AG-002", "status": "Đã sửa PR #9", "open": False, "updated": "2026-12-16T01:00:00+00:00"},
              {"id": "AG-003", "status": "Không sửa", "open": False}]
    sync.derive_pm(pm, prs, issues, [])
    t = {x["id"]: x["status"] for x in pm["tasks"]}
    assert t["T-p6"] == "Hoàn thành" and t["T-p7"] == "Hoàn thành"
    assert t["T-p8"] == "Cần làm"  # "P8" without its own (P8) tag is not the plan item
    assert t["T-multi"] == "Cần làm"  # AG-001 still open
    assert t["T-multi2"] == "Hoàn thành"
    assert t["T-title"] == "Hoàn thành"
    assert t["T-odd"] == "Tạm dừng"  # status typed by hand is kept
    pm = {"tasks": [_task("T-d", ref="P9")]}
    sync.derive_pm(pm, [_pr(193, "wip (P9)", "Nháp")], [], [])
    assert pm["tasks"][0]["status"] == "Đang làm"


def test_parse_issues_status_groups_ag076():
    text = """| Mã | Loại | Mức độ | Trạng thái | Tiêu đề |
|---|---|---|---|---|
| AG-001 | Bug | Cao | Không sửa | a |
| AG-002 | Bug | Cao | Đã sửa một phần (PR #9) | b |
| AG-003 | Bug | Cao | Đã sửa PR #9 | c |

### AG-003 c
- Ngày giờ (giờ VN), máy: 17/12/2026 16:00 (UTC+7), devbox
"""
    rows = {r["id"]: r for r in sync.parse_issues(text)}
    assert rows["AG-001"]["open"] is False
    assert rows["AG-002"]["open"] is True and rows["AG-002"]["group"] == "Sửa một phần"
    assert rows["AG-003"]["open"] is False
    assert sync.issue_time(rows["AG-003"]["when"]) == "2026-12-17T09:00:00+00:00"


def test_milestone_pytest_count_with_colon_ag075():
    spec = (Path(__file__).resolve().parents[2] / "docs/spec-knit-ai-design.html").read_text(encoding="utf-8")
    miles = sync.parse_spec(spec)["milestones"]
    assert sum(m["pytest_pass"] is not None for m in miles) > 3


def test_times_and_cut_ag082_ag083():
    assert sync.utc("2026-12-17T03:00:00Z") == sync.utc("2026-12-17T03:00:00+00:00")
    assert sync.utc("2026-12-17T10:00:00+07:00") == "2026-12-17T03:00:00+00:00"
    assert sync.diff_rows([{"id": "a", "updated": "2026-12-17T03:00:00Z"}],
                          [{"id": "a", "updated": "2026-12-17T03:00:00+00:00"}]) == "không đổi"
    assert sync.cut("abcdef", 4) == "abc…" and sync.cut("abc", 4) == "abc"


def test_derive_overlay_uses_pm_base_ag077(tmp_path):
    docs = [{"id": "T-p1", "version": 4, "data": {"status": "Đang làm"}}]
    path = tmp_path / "overlay.json"
    path.write_text(json.dumps(docs, ensure_ascii=False), encoding="utf-8")
    prs = [_pr(169, "feat: dat_io (P1)", "Đã merge", "2026-12-15T07:30:00Z")]
    assert sync.derive_overlay(path, prs, [], []) == []  # no ref without the base
    ops = sync.derive_overlay(path, prs, [], [], base=[_task("T-p1", ref="P1")])
    assert len(ops) == 1 and ops[0]["data"]["status"] == "Hoàn thành" and ops[0]["ifVersion"] == 4
