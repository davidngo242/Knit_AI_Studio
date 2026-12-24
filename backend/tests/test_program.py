"""Hồ sơ bài dệt program.json: khuôn, bảng sợi, lưu, xuất (spec A5 23/12). Hai quy tắc: phần chưa biết giữ nguyên khi lưu; phần chưa
ghi được vào .DAT thì Đỏ."""

from __future__ import annotations

import gzip
import hashlib
import io
import json
import zipfile
from pathlib import Path

import numpy as np
import pytest
from app import db
from app.main import app
from engine import program as pg
from engine.dat_io import read_dat
from engine.dat_layers import DatLayersError, read_layers, write_piece
from engine.dat_check import load_limits
from fastapi.testclient import TestClient

from tests.test_dat_text import bed, drawing

GOLDEN = Path(__file__).resolve().parents[2] / "tests" / "shared" / "golden"
FILES = json.loads((GOLDEN / "files.json").read_text(encoding="utf-8"))
RED, NAVY, CREAM = "#8e2430", "#1f3a5f", "#efe6d2"
PINS = {"gauge": "12G", "density": [47, 67], "float_limit": 6}
client = TestClient(app)


def grid(rows=24, needles=30, colors=2):
    return [[(r // 3 + c // 3) % colors for c in range(needles)] for r in range(rows)]


def piece(pid="front", name="Thân trước", palette=(RED, CREAM), **kw):
    return {"id": pid, "kind": pid, "name": name, "size": "M", "grid": grid(colors=len(palette)), "palette": list(palette), **kw}


FIVE = [("front", "Thân trước"), ("back", "Thân sau"), ("sleeve_l", "Tay trái"), ("sleeve_r", "Tay phải"), ("collar", "Bo cổ")]


def project(kind="garment", data=None, **kw):
    r = client.post("/api/projects", json={"kind": kind, "name": "Áo thử", "gauge": "12G", "piece": "body", "wcm": 50, "hcm": 62, "needles": 30,
                                           "rows": 24, "data": data or {"v": 1, "garment": {"size": "M", "ground": RED}}, **kw})
    assert r.status_code == 201, r.text
    return r.json()["id"]


def save(pid, base=0, ok=200, **kw):
    r = client.put(f"/api/projects/{pid}/program", json={"base_rev": base, "pins": PINS, **kw})
    assert r.status_code == ok, r.text[:400]
    return r.json()


def on_disk(pid):
    return db.project_folder(pid) / db.PROGRAM_FILE


def edit_file(pid, change):
    p = json.loads(on_disk(pid).read_text(encoding="utf-8"))
    change(p)
    on_disk(pid).write_text(json.dumps(p), encoding="utf-8")


def check(pid, **kw):
    r = client.post(f"/api/projects/{pid}/program/check", json=kw)
    assert r.status_code == 200, r.text[:400]
    return {p["id"]: p for p in r.json()["pieces"]}


def rules_of(p, level):
    return sorted(f["check"] for f in p["findings"] if f["level"] == level)


def export(pid, ok=200, **kw):
    r = client.post(f"/api/projects/{pid}/program/export", json=kw)
    assert r.status_code == ok, r.text[:400]
    if ok != 200:
        return r.json()["detail"]
    with zipfile.ZipFile(io.BytesIO(r.content)) as z:
        return {n: z.read(n) for n in z.namelist()}


def r3(data):
    img = read_dat(data)
    from engine.dat_text import find_pieces
    p = find_pieces(img, (1, 1))[0]
    return set(img.cells[p.y:p.y + p.height, p.x + p.width + 5].tolist())


# --------------------------------------------------------------------------- lớp lưới

def test_packed_layers_come_back_the_same_and_bad_ones_are_refused():
    rng = np.random.default_rng(1)
    for a in (rng.integers(-1, 5, (40, 33)), np.full((9, 200), -1), np.tile([1, 2], (415, 60)), np.zeros((1, 1), int)):
        packed = json.loads(json.dumps(pg.pack(a)))
        assert np.array_equal(pg.unpack(packed), a)
        assert sum(pg._values(packed).values()) == a.size
    assert len(json.dumps(pg.pack(np.tile([1, 2], (415, 118))))) < 1000  # hàng giống nhau chỉ ghi một lần
    good = pg.pack(np.zeros((4, 6), int))
    for bad in ({**good, "w": 7}, {**good, "h": 5}, {**good, "rows": [[4, "0*9"]]}, {**good, "rows": [[4, "x"]]}, {**good, "rows": [[10**9, "0*6"]]}, {}):
        with pytest.raises(pg.ProgramError):
            pg.unpack(bad)

    shared = json.loads((GOLDEN.parent / "program_layers.json").read_text(encoding="utf-8"))
    for c in shared["cases"]:
        assert pg.pack(c["grid"]) == c["packed"] and pg.unpack(c["packed"]).tolist() == c["grid"]
    for bad in shared["broken"]:
        with pytest.raises(pg.ProgramError):
            pg.unpack(bad)


# --------------------------------------------------------------------------- một dự án đủ 5 mảnh, bảng sợi

def test_five_pieces_are_saved_opened_and_exported_as_five_files():
    pid = project()
    parts = [piece(i, n, palette=[RED] if i == "collar" else (NAVY, RED, CREAM) if i == "back" else (RED, CREAM)) for i, n in FIVE]
    out = save(pid, pieces=parts, ground=RED, carriers="table")
    assert out["saved"] and out["program"]["rev"] == 1
    again = client.get(f"/api/projects/{pid}/program").json()
    assert again == out and [p["id"] for p in again["program"]["pieces"]] == [i for i, _ in FIVE]
    for sent, p in zip(parts, again["program"]["pieces"], strict=True):
        assert pg.unpack(p["sizes"]["M"]["color"]).tolist() == sent["grid"]

    # một bảng sợi: đỏ là nền ở mọi mảnh dù ở mảnh thân sau nó là màu thứ hai
    yarns = {y["color"]: y for y in again["program"]["yarns"]}
    assert {c: (y["carriers"], y["role"]) for c, y in yarns.items()} == {RED: ([5], "ground"), CREAM: ([4], "pattern"), NAVY: ([3], "pattern")}
    files = export(pid)
    dats = {n: b for n, b in files.items() if n.endswith(".DAT")}
    assert list(dats) == [f"{n}/{n}.DAT" for n in ("12G-AOTHUMTHANTRUOC", "12G-AOTHUMTHANSAU", "12G-AOTHUMTAYTRAI", "12G-AOTHUMTAYPHAI", "12G-AOTHUMBOCO")]
    assert [r3(b) for b in dats.values()] == [{5, 4}, {3, 5, 4}, {5, 4}, {5, 4}, {5}]
    back = read_layers(read_dat(dats["12G-AOTHUMTHANSAU/12G-AOTHUMTHANSAU.DAT"]), [3, 5, 4])
    assert back.colors.tolist() == parts[1]["grid"]
    sheet = json.loads(files["12G-AOTHUMTHANSAU/12G-AOTHUMTHANSAU-luoi.json"])["sheet"]
    assert [c["carrier"] for c in sheet["colours"]] == [3, 5, 4]
    log = client.get(f"/api/projects/{pid}/program/log").json()
    assert [(e["event"], e["rev"]) for e in log] == [("save", 1), ("export", 1)]
    assert log[1]["files"] == {n: hashlib.sha256(b).hexdigest() for n, b in dats.items()}


def test_yarns_keep_id_and_carrier_when_pieces_change():
    pid = project()
    save(pid, pieces=[piece(palette=(RED, CREAM, NAVY))], carriers="table", ground=RED)
    p = save(pid, 1, pieces=[piece("back", "Thân sau", palette=(NAVY, RED))])["program"]
    assert [(y["id"], y["color"], y["carriers"]) for y in p["yarns"]] == [("y1", RED, [5]), ("y2", CREAM, [4]), ("y3", NAVY, [3])]
    # kem không còn dệt ở đâu: trả cò, màu mới lấy cò đó; sợi đổi màu theo mã thì vẫn là sợi cũ
    p = save(pid, 2, pieces=[piece(palette=("#aa0000", "#00aa00"), yarn_ids=["y1", None]), piece("back", "Thân sau", palette=(NAVY, "#aa0000"))])["program"]
    assert [(y["id"], y["color"], y["carriers"], y["role"]) for y in p["yarns"]] == [
        ("y1", "#aa0000", [5], "ground"), ("y2", CREAM, [], "unused"), ("y3", NAVY, [3], "pattern"), ("y4", "#00aa00", [4], "pattern")]


def test_two_equal_colours_of_one_piece_stay_two_yarns():
    p = pg.merge(None, "app", pins={"gauge": "12G"}, pieces=[piece(palette=(RED, RED))])
    assert len({*p["pieces"][0]["sizes"]["M"]["yarns"]}) == 2


def test_a_fifth_yarn_has_no_carrier_and_is_red():
    pid = project()
    save(pid, pieces=[piece(palette=(RED, CREAM)), piece("back", "Thân sau", palette=(RED, NAVY)), piece("collar", "Bo cổ", palette=("#111111", "#222222"))], carriers="table", ground=RED)
    got = check(pid)
    assert rules_of(got["front"], "error") == [] and rules_of(got["collar"], "error") == ["yarn_carrier"]
    assert "chưa có cò" in export(pid, 422)
    assert len(export(pid, pieces=["front"])) == 4  # mảnh khác vẫn xuất riêng được


def test_writer_refuses_a_carrier_used_twice_or_missing():
    g = np.array(grid())
    for bad in ([5, 5], [5], [5, 0], [5, 200]):
        with pytest.raises(DatLayersError):
            write_piece(g, np.ones_like(g), load_limits("12G"), carriers=bad)
    assert write_piece(g, np.ones_like(g), load_limits("12G"), carriers=[1, 2]).data == write_piece(g, np.ones_like(g), load_limits("12G")).data
    r = client.post("/api/export/package", json={"name": "A", "gauge": "12G", "grid": grid(), "palette": [RED, CREAM], "carriers": [5]})
    assert r.status_code == 422


# --------------------------------------------------------------------------- mẫu cũ: .DAT, .bmp giống từng byte

@pytest.mark.parametrize("name", FILES)
def test_old_samples_go_through_the_program_and_export_the_same_bytes(name):
    sample = json.loads(gzip.decompress((GOLDEN / f"{name}.json.gz").read_bytes()))
    rec, req = sample["record"], sample["request"]
    pid = project(kind=rec.get("kind") or "app", data=rec["data"], gauge=rec["gauge"], name=rec["name"])
    old = json.loads((db.project_folder(pid) / db.PATTERN_FILE).read_text(encoding="utf-8"))
    keep = ("stitches", "base_stitches", "palette", "color_names", "yarn_codes", "back", "float_limit", "grid")
    parts = [{"id": f"p{i}", "kind": "free", "name": q["piece"] or "Mảnh", "cm": [q["wcm"], q["hcm"]], **{k: q[k] for k in keep}} for i, q in enumerate(req.get("pieces", [req]))]
    g = rec["gauge"]
    pins = {"gauge": g, "density": [47, 67] if g == "12G" else [28, 40], "float_limit": parts[0]["float_limit"]}
    save(pid, pieces=parts, pins=pins)
    signs = {i: {"name": "Mẫu chuẩn", "reason": "Kiểm", "keys": [f["key"] for f in p["findings"] if f["level"] == "warning"]} for i, p in check(pid).items()}
    want = {h for n, h in FILES[name].items() if n.endswith((".DAT", ".bmp"))}
    assert {hashlib.sha256(b).hexdigest() for n, b in export(pid, signs=signs).items() if n.endswith((".DAT", ".bmp"))} == want
    now = json.loads((db.project_folder(pid) / db.PATTERN_FILE).read_text(encoding="utf-8"))
    assert now["data"] == old["data"]  # file cũ không bị sửa
    # bấm "theo bảng sợi": chỉ số cò đổi, lưới đọc lại vẫn vậy
    p = save(pid, 1, pieces=[], carriers="table", pins=None)["program"]
    assert not any(e.get("carriers") for x in p["pieces"] for e in x["sizes"].values())


# --------------------------------------------------------------------------- quy tắc 1: phần chưa biết giữ nguyên

def test_unknown_parts_survive_a_save():
    pid = project()
    save(pid, pieces=[piece(), piece("back", "Thân sau")], carriers="table", ground=RED)

    def newer(p):
        p["future"] = {"a": [1]}
        p["pins"]["tension"] = 7
        p["pins"]["machine"] = "WEI HUAN WSG122SV"
        p["share"]["external_ai"] = False
        p["share"]["with"] = "x"
        p["locks"].append({"id": "k1", "on": "motif", "ref": "m3", "note": 1})
        p["yarns"][0]["ply"] = 2
        p["pieces"][0]["seam"] = "s"
        e = p["pieces"][0]["sizes"]["M"]
        e.update(sensor=[1, 2], params=[{"col": "R6", "rows": [3, 9], "on": "last", "value": 15, "why": "w"}],
                 structures=[{"id": "c1", "kind": "cable", "row": 12, "needle": 9, "left": 3, "right": 3, "over": "left"}], ends={"waste": 6})
        p["pieces"][1]["sizes"]["L"] = {"form": "layers3d", "blob": 1}
    edit_file(pid, newer)
    before = json.loads(on_disk(pid).read_text(encoding="utf-8"))
    after = save(pid, 1, pieces=[piece(grid=grid(20))], edits=[{"piece": "front", "step": {"op": "x"}, "by": "ai", "proposal": "dx41", "anchor": {"motif": "m3"}}])["program"]
    assert pg.unpack(after["pieces"][0]["sizes"]["M"]["color"]).shape == (20, 30)

    def missing(a, b, path=""):
        if isinstance(a, dict):
            return [m for k in a for m in ([f"{path}/{k}"] if k not in b else missing(a[k], b[k], f"{path}/{k}"))]
        if isinstance(a, list) and isinstance(b, list) and a and isinstance(a[0], dict):
            return [m for i, x in enumerate(a) for m in missing(x, b[i], f"{path}/{i}")]
        return [] if a == b else [path]
    changed = missing(before, after)
    layer = "/pieces/0/sizes/M/"
    assert set(changed) <= {"/rev", "/edits", *(f"{layer}{k}" for k in ("color/h", "color/rows", "stitch/h", "stitch/rows"))}
    e = after["edits"][0]
    assert e["id"] and (e["by"], e["proposal"], e["anchor"], e["rev"]) == ("ai", "dx41", {"motif": "m3"}, 2)


def test_newer_format_and_broken_file_are_not_overwritten():
    pid = project()
    save(pid, pieces=[piece()])
    edit_file(pid, lambda p: p.update(schema=2))
    for text in (on_disk(pid).read_text(encoding="utf-8"), "{hỏng"):
        on_disk(pid).write_text(text, encoding="utf-8")
        assert client.get(f"/api/projects/{pid}/program").status_code == 422
        save(pid, 1, 422, pieces=[piece()])
        assert on_disk(pid).read_text(encoding="utf-8") == text


# --------------------------------------------------------------------------- quy tắc 2: chưa ghi được vào .DAT thì Đỏ

def _first(p):
    return p["pieces"][0]["sizes"]["M"]


@pytest.mark.parametrize("change, rule", [
    (lambda p: _first(p).update(params=[{"col": "R6", "rows": [0, 9], "on": "all", "value": 15}]), "not_written"),
    (lambda p: _first(p).update(structures=[{"id": "c1", "kind": "cable"}]), "not_written"),
    (lambda p: _first(p).update(ends={"waste": 6}), "not_written"),
    (lambda p: _first(p).update(sensor=1), "not_written"),
    (lambda p: _first(p).update(form="layers3d"), "not_written"),
    (lambda p: _first(p).update(back={"kind": "birdseye"}), "not_written"),
    (lambda p: p["pieces"][0].update(mirror=True), "not_written"),
    (lambda p: p["yarns"][0].update(plating="y2"), "not_written"),
    (lambda p: p["yarns"][0].update(carriers=[5, 6]), "not_written"),
    (lambda p: p["pins"].update(codes="stoll"), "not_written"),
    (lambda p: p["yarns"][1].update(carriers=[5]), "yarn_carrier"),
    (lambda p: p["open"].append({"id": "q1", "piece": "front", "size": "M"}), "open_question"),
])
def test_what_the_file_cannot_hold_is_red(change, rule):
    pid = project()
    save(pid, pieces=[piece()], carriers="table")
    assert rules_of(check(pid)["front"], "error") == []
    edit_file(pid, change)
    assert rules_of(check(pid)["front"], "error") == [rule]
    assert "Thân trước" in export(pid, 422)


def test_every_reserved_place_is_known_to_the_exporter():
    """Thêm một chỗ vào khuôn mà quên bộ xuất thì mảnh phải Đỏ: chỉ các khóa liệt kê ở đây được coi là đã ghi hoặc không ảnh hưởng vải."""
    p = pg.merge(None, "app", pins={"gauge": "12G"}, pieces=[piece()])
    e = _first(p)
    assert set(e) - pg._ENTRY == set() and set(p["pieces"][0]) - pg._PIECE == set() and set(p["yarns"][0]) - pg._YARN == set()
    assert {"schema", "rev", "pins", "yarns", "pieces", "edits", "locks", "share", "open", "signs"} <= set(p)
    assert (p["pins"]["machine"], p["pins"]["codes"], p["share"]["external_ai"], e["structures"], e["ends"]) == (None, "knitpaint", None, [], None)


def test_backing_stays_yellow_and_params_are_checked_when_sent():
    pid = project()
    save(pid, pieces=[piece(back="birdseye")])
    got = check(pid)["front"]
    assert (rules_of(got, "error"), rules_of(got, "warning")) == ([], ["back_not_drawn"])
    ok = {"col": "R6", "rows": [0, 24], "on": "not_first", "value": 15}
    assert _first(save(pid, 1, pieces=[piece(params=[ok])])["program"])["params"] == [ok]
    assert _first(save(pid, 2, pieces=[piece()])["program"])["params"] == [ok]
    for bad in ({"col": "R3"}, {"col": "X1"}, {"rows": [0, 25]}, {"rows": [5, 5]}, {"on": "y99"}, {"value": 256}):
        save(pid, 3, 422, pieces=[piece(params=[{**ok, **bad}])])
    assert _first(save(pid, 3, pieces=[piece(params=[])])["program"])["params"] == []


def test_motif_cut_by_the_neckline_is_yellow_until_it_is_moved():
    pid = project()
    save(pid, pieces=[piece(neck_cut=[{"name": "Trái tim", "stitches": 30}, {"name": "Sao", "stitches": 4}])])
    got = check(pid)["front"]
    assert (rules_of(got, "error"), rules_of(got, "warning")) == ([], ["neck_cut"])
    assert "“Trái tim”, “Sao”, mất 34 mũi" in next(f["message"] for f in got["findings"] if f["check"] == "neck_cut")
    save(pid, 1, pieces=[piece()])
    assert rules_of(check(pid)["front"], "warning") == []


# --------------------------------------------------------------------------- chữ ký, lệch bản, hai nơi cùng lưu

def _float_grid(length=20):
    g = np.zeros((6, 60), int)
    g[2, 5:9] = g[2, 9 + length:13 + length] = 1
    return g.tolist()


def test_a_signature_is_stored_and_counts_until_the_finding_changes():
    pid = project()
    save(pid, pieces=[piece(grid=_float_grid()), piece("back", "Thân sau", grid=_float_grid())])
    got = check(pid)
    assert rules_of(got["front"], "warning") == ["float"] and got["front"]["signed"] is None
    assert "chưa ký nhận" in export(pid, 409)
    sign = {i: {"name": "Lam", "reason": "Dựng mặt sau", "keys": [f["key"] for f in p["findings"] if f["level"] == "warning"]} for i, p in got.items()}
    first = export(pid, signs=sign)
    p = client.get(f"/api/projects/{pid}/program").json()["program"]
    assert p["rev"] == 1 and [(s["piece"], s["size"], s["name"], s["items"][0]["check"]) for s in p["signs"]] == [("front", "M", "Lam", "float"), ("back", "M", "Lam", "float")]
    assert check(pid)["front"]["signed"] == {"name": "Lam", "reason": "Dựng mặt sau"}
    assert {k: v for k, v in export(pid).items() if k.endswith("-luoi.json")}.keys() == {k for k in first if k.endswith("-luoi.json")}
    # lưới đổi thì mục Vàng đổi: chữ ký cũ hết hiệu lực ở đúng mảnh đó
    save(pid, 1, pieces=[piece(grid=_float_grid(25))])
    got = check(pid)
    assert got["front"]["signed"] is None and got["back"]["signed"]
    assert "Thân trước" in export(pid, 409)


def test_design_changed_without_the_piece_is_yellow_but_a_view_change_is_not():
    pid = project()
    g = {"size": "M", "name": "a", "ground": RED}
    save(pid, pieces=[piece(), piece("back", "Thân sau")], design={"v": 1, "garment": g})
    save(pid, 1, pieces=[], design={"v": 1, "garment": {**g, "size": "L", "name": "b"}})
    assert rules_of(check(pid)["front"], "warning") == []
    save(pid, 2, pieces=[piece()], design={"v": 1, "garment": {**g, "ground": NAVY}})
    got = check(pid)
    assert rules_of(got["front"], "warning") == [] and rules_of(got["back"], "warning") == ["design_drift"]


def test_stale_save_is_refused_and_an_old_app_writing_is_seen():
    pid = project()
    save(pid, pieces=[piece()])
    save(pid, 0, 409, pieces=[piece()])
    assert not client.put(f"/api/projects/{pid}", json={"name": "Tên mới", "status": "Đã xuất"}).json() is None
    assert client.get(f"/api/projects/{pid}/program").json()["pattern_changed"] is False
    client.put(f"/api/projects/{pid}", json={"data": {"v": 1, "garment": {"ground": NAVY}}})
    assert client.get(f"/api/projects/{pid}/program").json()["pattern_changed"] is True
    save(pid, 1, pieces=[piece()], drop=[])
    assert client.get(f"/api/projects/{pid}/program").json()["pattern_changed"] is False


def test_opening_writes_nothing_and_bad_requests_are_named():
    pid = project()
    got = client.get(f"/api/projects/{pid}/program").json()
    assert (got["program"], got["saved"]) == (None, False) and not on_disk(pid).exists()
    assert client.get("/api/projects/khongco/program").status_code == 404
    save(pid, 0, 422)  # chưa có mảnh nào
    assert "bấm Lưu" in export(pid, 422)
    save(pid, pieces=[piece(), piece(size="L")])
    assert "M, L" in export(pid, 422)
    save(pid, 1, 422, pieces=[piece(yarn_ids=["y9"])])
    save(pid, 1, 422, pieces=[piece(palette=(RED,), grid=grid())])
    assert save(pid, 1, pieces=[piece("back", "Thân sau")], drop=["front"])["program"]["pieces"][0]["id"] == "back"


# --------------------------------------------------------------------------- hai nguồn đổi ở máy chủ

def test_a_grid_from_the_library_becomes_a_program():
    r = client.post("/api/library", json={"name": "Lưới", "gauge": "7G", "grid": grid(), "palette": [RED, CREAM], "tags": []})
    pid = r.json()["id"]
    got = client.get(f"/api/projects/{pid}/program").json()
    assert got["kind"] == "grid" and not got["saved"] and got["program"]["rev"] == 0 and not on_disk(pid).exists()
    assert r3(export(pid)["7G-LUOI.DAT"]) == {1, 2}
    assert save(pid, pins=None)["program"]["rev"] == 1


def test_a_dat_stays_a_drawing_and_exports_each_piece_cell_for_cell():
    img = drawing(bed(80, 60, 1), bed(50, 60, 2))
    r = client.post("/api/projects/import-dat", files={"file": ("MAU.DAT", img)}, data={"name": "Mẫu cũ", "verified": "true"})
    pid = r.json()["id"]
    got = client.get(f"/api/projects/{pid}/program").json()
    assert not got["external_ai"] and [(p["id"], p["sizes"]["one"]["form"], p["sizes"]["one"]["piece"]) for p in got["program"]["pieces"]] == [("m01", "drawing", 1), ("m02", "drawing", 2)]
    save(pid, pins=None)
    files = export(pid)
    assert len(files) == 2
    img = read_dat(client.get(f"/api/projects/{pid}/dat").content)
    total = sum(int((read_dat(b).cells != 0).sum()) for b in files.values())
    assert total == int((img.cells != 0).sum())
    save(pid, 1, 422, pieces=[piece()])
    src = db.project_folder(pid) / "source.DAT"
    src.write_bytes(src.read_bytes() + b"\0")
    assert client.post(f"/api/projects/{pid}/program/check", json={}).status_code == 422


def test_external_ai_is_closed_for_customers_and_dat():
    p = pg.empty("app")
    assert pg.external_ai_allowed(p, "") and not pg.external_ai_allowed(p, "Khách A") and not pg.external_ai_allowed(pg.empty("dat"), "")
    p["share"]["external_ai"] = True
    assert pg.external_ai_allowed(p, "Khách A")


# --------------------------------------------------------------------------- màn hình lưu cả mẫu lẫn hồ sơ (bước 3)

RECORD = {"kind": "app", "name": "Áo thử", "gauge": "12G", "piece": "body", "wcm": 50, "hcm": 62, "needles": 30, "rows": 24}


def create(ok=201, data=None, **program):
    r = client.post("/api/programs", json={"record": {**RECORD, "data": data or {"v": 1, "n": 1}}, "program": {"pins": PINS, **program}})
    assert r.status_code == ok, r.text[:400]
    return r.json()


def attempt(pid=None, name="Áo thử", size="M", ok=200, **program):
    r = client.post("/api/programs/check", json={"project_id": pid, "name": name, "size": size, "program": {"pins": PINS, **program}})
    assert r.status_code == ok, r.text[:400]
    return r.json()


def files_of(pid):
    return {p.name: p.read_bytes() for p in db.project_folder(pid).iterdir() if p.is_file()}


def test_a_new_pattern_is_stored_with_its_program_in_one_step():
    v = create(pieces=[piece()], carriers="table")
    assert v["saved"] and not v["pattern_changed"] and v["program"]["rev"] == 1
    assert v["program"]["design"] == {"v": 1, "n": 1} == client.get(f"/api/projects/{v['id']}").json()["data"]
    before = len(client.get("/api/projects").json())
    create(ok=422, pieces=[piece(grid=[[9]])])
    assert len(client.get("/api/projects").json()) == before, "hồ sơ sai khuôn thì không để lại mẫu dở"


def test_pattern_and_program_are_written_together_or_not_at_all():
    v = create(pieces=[piece()], carriers="table")
    pid, seen = v["id"], v["pattern_hash"]
    record = {"name": "Tên mới", "data": {"v": 1, "n": 2}}
    v2 = save(pid, 1, record=record, pattern_hash=seen, pieces=[piece()])
    assert v2["program"]["design"]["n"] == 2 and not v2["pattern_changed"] and v2["pattern_hash"] != seen
    kept = files_of(pid)
    save(pid, 1, ok=409, record={"data": {"v": 1, "n": 3}}, pieces=[piece()])                              # hồ sơ cũ hơn bản trên đĩa
    save(pid, 2, ok=409, record={"data": {"v": 1, "n": 3}}, pattern_hash=seen, pieces=[piece()])            # app cũ ghi pattern.json sau khi mở
    save(pid, 2, ok=422, record={"data": {"v": 1, "n": 3}}, pieces=[piece(grid=[[9]])])
    assert files_of(pid) == kept


def test_two_windows_on_an_old_pattern_do_not_overwrite_each_other():
    pid = project("app", data={"v": 1, "n": 1})
    seen = client.get(f"/api/projects/{pid}/program").json()["pattern_hash"]
    client.put(f"/api/projects/{pid}", json={"data": {"v": 1, "n": 2}})
    save(pid, 0, ok=409, record={"data": {"v": 1, "n": 9}}, pattern_hash=seen, pieces=[piece()])
    assert client.get(f"/api/projects/{pid}").json()["data"]["n"] == 2 and not on_disk(pid).exists()


def test_trying_writes_nothing_and_says_what_the_saved_check_will_say():
    long = piece(grid=_float_grid())
    alone = attempt(pieces=[long], carriers="table")
    v = create(pieces=[piece()], carriers="table")
    pid = v["id"]
    kept = files_of(pid)
    tried = attempt(pid, pieces=[long], carriers="table")
    assert files_of(pid) == kept
    assert alone["pieces"] == tried["pieces"] and tried["pieces"][0]["carriers"] == [5, 4]
    save(pid, 1, record={"data": {"v": 1, "n": 2}}, pieces=[long])
    assert list(check(pid, size="M").values()) == tried["pieces"]


def test_trying_counts_a_stored_signature_until_the_piece_changes():
    long = piece(grid=_float_grid())
    pid = create(pieces=[long], carriers="table")["id"]
    keys = [f["key"] for f in check(pid)["front"]["findings"] if f["level"] == "warning"]
    export(pid, signs={"front": {"name": "Hùng", "reason": "Thử", "keys": keys}})
    assert attempt(pid, pieces=[long])["pieces"][0]["signed"] == {"name": "Hùng", "reason": "Thử"}
    assert attempt(pid, pieces=[piece(grid=_float_grid(15))])["pieces"][0]["signed"] is None


def test_trying_an_old_pattern_keeps_its_carriers_until_the_table_is_asked_for():
    pid = project("app")
    assert attempt(pid, pieces=[piece()])["pieces"][0]["carriers"] == [1, 2]
    assert attempt(pid, pieces=[piece()], carriers="table")["pieces"][0]["carriers"] == [5, 4]
    five = attempt(pieces=[piece(palette=(RED, NAVY, CREAM, "#111111", "#222222"))], carriers="table")["pieces"][0]
    assert five["carriers"][-1] == 0 and any(f["check"] == "yarn_carrier" for f in five["findings"])


def test_a_knit_result_is_tied_to_a_file_that_was_exported():
    pid = create(pieces=[piece()], carriers="table")["id"]
    url = f"/api/projects/{pid}/program/log"
    knit = {"sha256": "0" * 64, "ok": True, "date": "2026-12-27", "machine": "WSG122SV", "yarn": "NV-10", "washed_cm": [40.5, 61], "note": ""}
    assert client.post(url, json=knit).status_code == 422                       # chưa xuất file này
    export(pid)
    before = client.get(url).json()
    [(name, sha)] = before[-1]["files"].items()
    for bad in ({"washed_cm": [0, 61]}, {"date": "mai"}, {"sha256": "x"}):
        assert client.post(url, json={**knit, "sha256": sha, **bad}).status_code == 422
    log = client.post(url, json={**knit, "sha256": sha}).json()
    assert log[:-1] == before and {k: log[-1][k] for k in ("event", "file", "sha256", "ok", "washed_cm", "rev")} == {
        "event": "knit", "file": name.split("/")[-1], "sha256": sha, "ok": True, "washed_cm": [40.5, 61.0], "rev": 1}


def test_one_piece_with_several_sizes_names_the_size_in_the_package():
    pid = project(kind="app")
    save(pid, pieces=[piece("p1", size="M")])
    save(pid, base=1, pieces=[piece("p1", size="L", grid=grid(28, 34))])
    for size, shape in (("M", (30, 24)), ("L", (34, 28))):
        z = export(pid, size=size, pieces=["p1"])
        dats = [n for n in z if n.endswith(".DAT")]
        assert len(dats) == 1 and dats[0].removesuffix(".DAT").endswith(size), dats
        assert read_dat(z[dats[0]]).cells.shape[1] > shape[0]


NEW = ("#2f5d46", "#d98a2b", "#27406b")


def test_colours_of_another_size_do_not_take_the_carriers():
    """AG-113: đổi màu sau khi đã nhảy size. Size cũ còn dệt màu cũ, nhưng một áo chỉ là một size."""
    pid = project()
    save(pid, pieces=[piece(size=s, palette=(RED, CREAM, NAVY)) for s in ("M", "L")], carriers="table")
    p = save(pid, 1, pieces=[piece(palette=NEW)])["program"]
    assert [y["carriers"] for y in p["yarns"]] == [[5], [4], [3], [5], [4], [3]]
    got = {s: check(pid, size=s)["front"] for s in ("M", "L")}
    assert [rules_of(x, "error") for x in got.values()] == [[], []]
    assert [x["carriers"] for x in got.values()] == [[5, 4, 3], [5, 4, 3]]


def test_yarns_that_meet_in_one_size_get_their_own_carrier():
    pid = project()
    save(pid, pieces=[piece(size="L", palette=(RED, CREAM)), piece(palette=(NEW[0], CREAM))], carriers="table")
    p = save(pid, 1, pieces=[piece(palette=(NEW[0], CREAM, RED))])["program"]  # đỏ là nền của L, nay thêm vào M
    by = {y["color"]: y["carriers"] for y in p["yarns"]}
    assert len({by[c][0] for c in (NEW[0], CREAM, RED)}) == 3
    assert [rules_of(check(pid, size=s)["front"], "error") for s in ("M", "L")] == [[], []]


def test_the_ground_named_by_a_garment_gets_the_ground_carrier_in_a_new_size():
    pid = project()
    save(pid, pieces=[piece(palette=(RED, CREAM))], carriers="table", ground=RED)
    p = save(pid, 1, pieces=[piece(size="L", palette=(CREAM, NAVY))], ground=NAVY)["program"]
    assert {y["color"]: y["carriers"] for y in p["yarns"]} == {RED: [5], CREAM: [4], NAVY: [5]}
