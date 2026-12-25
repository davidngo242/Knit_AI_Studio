import numpy as np
import pytest
from app import db
from app.ai import commands_plan, providers
from app.library import programs
from app.main import app
from engine.commands import Canvas
from fastapi.testclient import TestClient

client = TestClient(app)

COLORS = [
    {"code": 0, "name": "Xanh navy", "hex": "#1f3a5f"},
    {"code": 1, "name": "Kem", "hex": "#efe6d2"},
    {"code": 2, "name": "Vàng", "hex": "#d9a441"},
    {"code": 3, "name": "Đỏ", "hex": "#b3362f"},
]


@pytest.fixture(autouse=True)
def _ai_cfg(tmp_path, monkeypatch):
    monkeypatch.setenv("KNITAI_AI_CONFIG_PATH", str(tmp_path / "ai.json"))


def shape(h=20, w=24):
    """Nền = màu 1 (kem), logo = màu 3 (đỏ) ở giữa, bo gấu 4 hàng cuối."""
    m = np.ones((h, w), dtype=int)
    m[6:10, 8:14] = 3
    S = np.ones((h, w), dtype=int)
    return Canvas(m, S, np.ones((h, w), dtype=bool))


def ctx(**kw):
    base = dict(colors=COLORS, regions=[{"id": "rib", "label": "bo gấu", "areas": [[16, 0, 19, 23]]}],
                rows_per_cm=4.0, needles_per_cm=2.8, rib="hem", rib_rows=4)
    base.update(kw)
    return commands_plan.PlanContext(**base)


def body(c, text, **kw):
    return {"text": text, "canvas": c.to_lists(), "context": ctx(**kw).model_dump(), "mask": {"color": [], "stitch": []}}


def test_rib_phrase_fills_rib_region_with_1x1():
    c = shape()
    r = client.post("/api/commands/plan", json=body(c, "phủ bo 1x1 vào vùng bo cổ")).json()
    assert r["provider"] == "rules" and r["steps"][0]["op"] == "repeat" and r["steps"][0]["tile"] == [[1, 2]]
    ap = client.post("/api/commands/apply", json={"canvas": c.to_lists(), "steps": r["steps"], "n_colors": 4}).json()
    S = np.array(ap["canvas"]["S"])
    assert S[16, :4].tolist() == [1, 2, 1, 2] and (S[:16] == 1).all()


def test_rib_2x2():
    r = client.post("/api/commands/plan", json=body(shape(), "bo 2x2 vào vùng bo")).json()
    assert r["steps"][0]["tile"] == [[1, 1, 2, 2]]


def test_longer_body_cm_to_rows_with_provisional_note():
    c = shape()
    r = client.post("/api/commands/plan", json=body(c, "thân dài thêm 2 cm")).json()
    st = r["steps"][0]
    assert st == {"op": "insert", "axis": "row", "at": 16, "count": 8, "repeat": True}
    assert any("TẠM" in n for n in r["notes"])
    ap = client.post("/api/commands/apply", json={"canvas": c.to_lists(), "steps": r["steps"], "n_colors": 4}).json()
    assert ap["rows"] == 28 and ap["cols"] == 24


def test_shorter_rows_unit():
    r = client.post("/api/commands/plan", json=body(shape(), "thân ngắn bớt 3 hàng")).json()
    assert r["steps"][0]["op"] == "delete" and r["steps"][0]["count"] == 3 and not r["notes"]


def test_keep_logo_change_background():
    c = shape()
    r = client.post("/api/commands/plan", json=body(c, "giữ logo, đổi nền sang vàng")).json()
    assert [s["op"] for s in r["steps"]] == ["mask", "change"]
    assert r["steps"][0]["codes"] == [3] and r["steps"][1]["pairs"] == [[1, 2]]
    ap = client.post("/api/commands/apply", json={"canvas": c.to_lists(), "steps": r["steps"], "n_colors": 4}).json()
    m = np.array(ap["canvas"]["m"])
    assert (m[6:10, 8:14] == 3).all() and (m[0] == 2).all()
    assert ap["mask"]["color"] == [3]


def test_mask_fence_even_if_change_targets_locked_color():
    c = shape()
    r = client.post("/api/commands/plan", json=body(c, "giữ logo, đổi đỏ sang vàng")).json()
    ap = client.post("/api/commands/apply", json={"canvas": c.to_lists(), "steps": r["steps"], "n_colors": 4}).json()
    assert (np.array(ap["canvas"]["m"])[6:10, 8:14] == 3).all()
    assert ap["reports"][-1]["blocked"] > 0


def test_change_unknown_color_reported_not_guessed():
    r = client.post("/api/commands/plan", json=body(shape(), "đổi nền sang xanh lá")).json()
    assert not r["steps"] and r["unknown"]


def test_swap_colors():
    r = client.post("/api/commands/plan", json=body(shape(), "hoán đổi đỏ và kem")).json()
    assert r["steps"][0]["mode"] == "exchange" and r["steps"][0]["pairs"] == [[3, 1]]


def test_unaccented_text():
    r = client.post("/api/commands/plan", json=body(shape(), "giu logo, doi nen sang vang")).json()
    assert [s["op"] for s in r["steps"]] == ["mask", "change"]


def test_unknown_sentence_listed():
    r = client.post("/api/commands/plan", json=body(shape(), "vẽ con rồng")).json()
    assert not r["steps"] and r["unknown"]


def test_apply_validation_errors():
    c = shape()
    bad = {"canvas": c.to_lists(), "steps": [{"op": "change", "pairs": [[1, 9]]}], "n_colors": 4}
    assert client.post("/api/commands/apply", json=bad).status_code == 422
    bad2 = {"canvas": c.to_lists(), "steps": [{"op": "nope"}], "n_colors": 4}
    assert client.post("/api/commands/apply", json=bad2).status_code == 422
    ragged = c.to_lists(); ragged["S"][0] = ragged["S"][0][:-1]
    assert client.post("/api/commands/apply", json={"canvas": ragged, "steps": [], "n_colors": 4}).status_code == 422


def test_apply_accepts_codes_up_to_255():
    c = shape()
    r = client.post("/api/commands/apply", json={"canvas": c.to_lists(), "n_colors": 4, "steps": [
        {"op": "repeat", "layer": "stitch", "tile": [[255]], "area": [0, 0, 0, 0], "mode": "force"}]})
    assert r.status_code == 200 and r.json()["canvas"]["S"][0][0] == 255


def test_tools_schema_lists_four_ops():
    sch = client.get("/api/commands/tools").json()
    text = str(sch)
    for op in ("repeat", "insert", "delete", "mask", "change"):
        assert op in text


def test_llm_plan_used_when_rules_do_not_understand(monkeypatch):
    providers.set_tasks({"parse": "ollama"})
    monkeypatch.setattr(providers, "call_json", lambda *a: {"steps": [
        {"op": "change", "layer": "color", "pairs": [[1, 2]]}], "unsupported": []})
    r = client.post("/api/commands/plan", json=body(shape(), "chuyển mấy cái kia thành màu vàng nhé")).json()
    assert r["provider"] == "ollama" and r["steps"][0]["pairs"] == [[1, 2]]


def test_llm_bad_plan_falls_back(monkeypatch):
    providers.set_tasks({"parse": "ollama"})
    monkeypatch.setattr(providers, "call_json", lambda *a: {"steps": [{"op": "change", "pairs": [[1, 99]]}]})
    r = client.post("/api/commands/plan", json=body(shape(), "chuyển mấy cái kia thành màu vàng nhé")).json()
    assert r["provider"] == "rules" and r["fallback_reason"]


def test_llm_plan_still_fenced_by_mask(monkeypatch):
    providers.set_tasks({"parse": "ollama"})
    monkeypatch.setattr(providers, "call_json", lambda *a: {"steps": [
        {"op": "change", "layer": "color", "pairs": [[3, 0]]}]})
    c = shape()
    b = body(c, "tô lại mọi thứ giúp anh")
    b["mask"] = {"color": [3], "stitch": []}
    r = client.post("/api/commands/plan", json=b).json()
    ap = client.post("/api/commands/apply", json={"canvas": c.to_lists(), "steps": r["steps"], "n_colors": 4,
                                                  "mask": {"color": [3], "stitch": []}}).json()
    assert (np.array(ap["canvas"]["m"])[6:10, 8:14] == 3).all()


# ---------- mẫu khách chỉ dùng model trên máy (A5 23/12) ----------

UNCLEAR = "chuyển mấy cái kia thành màu vàng nhé"


@pytest.fixture
def cloud(monkeypatch):
    """Gemini đang được chọn; trả danh sách những câu đã gửi ra ngoài."""
    providers.update_provider("gemini", {"api_key": "k" * 12})
    providers.set_tasks({"parse": "gemini"})
    sent = []

    def call(pid, system, user, model):
        sent.append(user)
        return {"steps": [{"op": "change", "layer": "color", "pairs": [[1, 2]]}], "unsupported": []}

    monkeypatch.setattr(providers, "call_json", call)
    return sent


def _plan(**kw):
    return client.post("/api/commands/plan", json={**body(shape(), UNCLEAR), **kw}).json()


def _saved(customer=""):
    return db.create_project({"name": "Mẫu", "customer": customer, "gauge": "12G", "piece": "body", "wcm": 50, "hcm": 60, "needles": 24, "rows": 20, "data": {}})["id"]


def test_cloud_ai_gets_own_pattern(cloud):
    assert _plan(customer="")["provider"] == "gemini"
    assert _plan(customer="", project_id=_saved())["provider"] == "gemini" and len(cloud) == 2


@pytest.mark.parametrize("kw", [{"customer": "Khách A"}, {}, {"customer": "", "project_id": "khong-co"}])
def test_cloud_ai_never_gets_customer_or_unknown_pattern(cloud, kw):
    r = _plan(**kw)
    assert not cloud and r["provider"] == "rules" and "trên máy" in r["fallback_reason"]


def test_cloud_ai_never_gets_saved_customer_pattern(cloud):
    """Clearing the name on screen does not open a pattern saved for a customer."""
    assert _plan(customer="", project_id=_saved("Khách A"))["provider"] == "rules" and not cloud


def test_customer_pattern_still_uses_model_on_this_machine(monkeypatch, cloud):
    providers.set_tasks({"parse": "ollama"})
    assert _plan(customer="Khách A")["provider"] == "ollama"


def test_own_choice_on_the_pattern_wins(cloud, monkeypatch):
    pid = _saved("Khách A")
    monkeypatch.setattr(programs, "_read", lambda folder: {"share": {"external_ai": True}, "source": {"kind": "app"}})
    assert _plan(customer="Khách A", project_id=pid)["provider"] == "gemini"
    monkeypatch.setattr(programs, "_read", lambda folder: {"share": {"external_ai": False}, "source": {"kind": "app"}})
    assert _plan(customer="", project_id=pid)["provider"] == "rules" and len(cloud) == 1


@pytest.mark.parametrize("text", ["ngắn bớt 6 hàng và hẹp bớt 4 kim", "ngan bot 6 hang va hep bot 4 kim"])
def test_two_size_commands_joined_by_and(text):
    """AG-063: both size commands around "và" are planned, none silently dropped."""
    r = client.post("/api/commands/plan", json=body(shape(), text)).json()
    assert [(s["op"], s["axis"], s["count"]) for s in r["steps"]] == [("delete", "row", 6), ("delete", "col", 4)]
    assert not r["notes"] and not r["unknown"]


def test_and_between_colors_still_one_swap():
    """AG-063: "và" between two colours is not split into separate clauses."""
    r = client.post("/api/commands/plan", json=body(shape(), "hoán đổi kem và đỏ")).json()
    assert len(r["steps"]) == 1 and r["steps"][0]["mode"] == "exchange" and not r["unknown"]
