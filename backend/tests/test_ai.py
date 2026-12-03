import httpx
import pytest
from fastapi.testclient import TestClient

from app.ai import providers, rules, service
from app.ai.intent import ExplainRequest
from app.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def tmp_ai_config(tmp_path, monkeypatch):
    monkeypatch.setenv("KNITAI_AI_CONFIG_PATH", str(tmp_path / "ai.json"))
    monkeypatch.delenv("KNITAI_AI_PROVIDER", raising=False)


@pytest.mark.parametrize(
    "text, motif, palette",
    [
        ("bông tuyết đỏ trắng kiểu Noel", "snow", "noel"),
        ("họa tiết thoi xanh navy", "diamond", "navy"),
        ("sọc ngang tông biển", "stripe", "sea"),
        ("caro đen trắng", "check", "bw"),
        ("hoa nhí pastel", "flower", "pastel"),
        ("trái tim xanh rêu", "heart", "forest"),
    ],
)
def test_parse_motif_and_palette(text, motif, palette):
    r = rules.parse(text)
    assert r.motif == motif and r.motif_found
    assert r.palette_id == palette
    assert len(r.colors) == 4
    assert r.confidence == "cao"


def test_parse_without_diacritics():
    r = rules.parse("bong tuyet noel")
    assert (r.motif, r.palette_id) == ("snow", "noel")


def test_tim_purple_is_not_heart():
    r = rules.parse("sọc tím trắng")
    assert r.motif == "stripe"
    assert "Tím" in r.color_names


def test_hoa_van_is_not_flower():
    r = rules.parse("hoa văn sọc màu đỏ")
    assert r.motif == "stripe"


def test_text_in_quotes_and_unquoted():
    assert rules.parse('chữ “An Phát” trên nền navy').text == "AN PHÁT"
    r = rules.parse("logo KNIT nền đỏ")
    assert r.text == "KNIT" and r.motif == "text"
    assert r.colors[0] == "#b3362f"  # màu nền lên đầu


def test_piece_gauge_size_and_count():
    r = rules.parse("bo cổ polo 12G 40x8 cm, 2 màu, sọc")
    assert (r.piece, r.gauge, r.width_cm, r.height_cm, r.n_colors) == ("polo", "12G", 40, 8, 2)
    r = rules.parse("thân áo cổ V kim 7 hoa nhí")
    assert (r.piece, r.gauge) == ("vneck", "7G")


def test_out_of_range_size_ignored():
    assert rules.parse("sọc 400x2 cm").width_cm is None


def test_unsupported_motif_reported_not_guessed():
    r = rules.parse("hình tuần lộc")
    assert "tuần lộc" in r.unknown
    assert not r.motif_found
    assert r.confidence == "thấp"


def test_base_motif_kept_for_variation():
    r = rules.parse("đổi màu Noel", base_motif="diamond")
    assert r.motif == "diamond" and r.palette_id == "noel"


def test_parse_is_deterministic():
    a = rules.parse("bông tuyết đỏ trắng").model_dump()
    assert a == rules.parse("bông tuyết đỏ trắng").model_dump()


def test_api_parse_and_status():
    r = client.post("/api/ai/parse", json={"text": "họa tiết thoi xanh navy"})
    assert r.status_code == 200
    body = r.json()
    assert body["motif"] == "diamond" and body["provider"] == "rules"
    s = client.get("/api/ai/status").json()
    assert s["paid"] is False and s["tasks"]["parse"]["provider"] == "rules"


def test_api_parse_rejects_empty():
    assert client.post("/api/ai/parse", json={"text": ""}).status_code == 422


@pytest.mark.parametrize("kind", ["float", "adjacent_tuck", "row_colors", "rib", "bed_width",
                                  "small_cluster", "bmp_untested"])
def test_explain_every_kind(kind):
    a = rules.explain(ExplainRequest(kind=kind, count=3, value=5, limit=4, row=2, needle=7))
    assert a.title and a.why and a.fix


def test_explain_float_mentions_limit():
    a = client.post("/api/ai/explain", json={"kind": "float", "gauge": "7G", "count": 12, "limit": 4}).json()
    assert "4 mũi" in a["title"] and a["provider"] == "rules"


def test_ollama_falls_back_to_rules_when_down(monkeypatch):
    providers.update_provider("ollama", {"url": "http://127.0.0.1:9"})
    providers.set_tasks({"parse": "ollama"})

    def boom(*a, **k):
        raise httpx.ConnectError("down")

    monkeypatch.setattr(providers.httpx, "post", boom)
    r = service.parse("sọc tông biển")
    assert r.provider == "rules" and "Không kết nối" in r.fallback_reason
    assert r.motif == "stripe"


def test_external_module_fills_only_missing_fields(monkeypatch):
    providers.set_tasks({"parse": "ollama"})
    monkeypatch.setattr(providers, "call_json", lambda pid, sys_, user, model: {
        "motif": "heart", "piece": "cuff", "gauge": "7G", "text": None, "unsupported": ["rồng"]})
    r = service.parse("sọc xanh, bo tay")  # bộ luật đã hiểu sọc và bo tay
    assert r.provider == "ollama"
    assert r.motif == "stripe" and r.piece == "cuff" and r.gauge == "7G"
    assert "rồng" in r.unknown


def test_invalid_model_output_falls_back(monkeypatch):
    providers.set_tasks({"parse": "ollama"})
    monkeypatch.setattr(providers, "call_json", lambda *a: {"motif": "dragon"})
    r = service.parse("thoi")
    assert r.provider == "rules" and "sai mẫu" in r.fallback_reason


def test_unconfigured_cloud_module_cannot_be_selected():
    r = client.put("/api/ai/tasks", json={"parse": "gemini"})
    assert r.status_code == 422


def test_secret_key_never_returned(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    r = client.put("/api/ai/providers/gemini", json={"values": {"api_key": "AIzaSECRET-1234567890"}})
    body = r.json()
    assert "SECRET" not in r.text
    gem = next(m for m in body["modules"] if m["id"] == "gemini")
    key = next(f for f in gem["fields"] if f["key"] == "api_key")
    assert key["has_value"] and key["hint"] == "…7890" and "value" not in key
    assert gem["configured"]
    # để trống = giữ khóa cũ
    client.put("/api/ai/providers/gemini", json={"values": {"api_key": "", "model": "gemini-x"}})
    assert providers.settings_of("gemini")["api_key"] == "AIzaSECRET-1234567890"
    assert client.put("/api/ai/tasks", json={"parse": "gemini"}).status_code == 200
    # ngắt kết nối: xóa cấu hình, việc đang dùng quay về bộ luật
    body = client.delete("/api/ai/providers/gemini").json()
    assert body["tasks"]["parse"] == "rules"
    assert not providers.settings_of("gemini")["api_key"]


def test_provider_url_validated_and_rules_not_editable():
    assert client.put("/api/ai/providers/ollama", json={"values": {"url": "file:///etc"}}).status_code == 422
    assert client.put("/api/ai/providers/rules", json={"values": {}}).status_code == 400
    assert client.post("/api/ai/providers/nope/test").status_code == 404


def test_test_endpoint(monkeypatch):
    assert client.post("/api/ai/providers/rules/test").json()["ok"] is True
    assert client.post("/api/ai/providers/gemini/test").json()["ok"] is False
    monkeypatch.setattr(providers, "call_json", lambda *a: {"motif": "stripe", "piece": "polo", "gauge": "12G"})
    r = client.post("/api/ai/providers/ollama/test").json()
    assert r["ok"] and "sọc" in r["sample"]


def test_explain_via_module_keeps_title(monkeypatch):
    providers.set_tasks({"explain": "ollama"})
    monkeypatch.setattr(providers, "call_json", lambda *a: {"why": "Sợi nổi dài dễ móc.", "fix": ["Chèn mũi bắt sợi"]})
    a = service.explain(ExplainRequest(kind="float", count=3, limit=4))
    assert a.provider == "ollama" and a.why == "Sợi nổi dài dễ móc." and "4 mũi" in a.title
