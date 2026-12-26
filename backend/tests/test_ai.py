import httpx
import pytest
from app.ai import providers, rules, service
from app.ai.intent import ExplainRequest
from app.main import app
from fastapi.testclient import TestClient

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


@pytest.mark.parametrize(
    "text, piece",
    [
        ("bo cổ polo sọc", "polo"), ("bo co polo soc", "polo"), ("polo collar stripe", "polo"),
        ("bo tay đỏ", "cuff"), ("bo tay do", "cuff"), ("cuff stripe", "cuff"),
        ("áo len cổ tròn hoa nhí", "body"), ("ao len co tron", "body"), ("thân áo caro", "body"),
        ("áo sát nách caro", "vest"), ("ao sat nach", "vest"), ("sleeveless diamond", "vest"),
        ("thân cổ V sọc", "vneck"), ("than co v", "vneck"), ("v-neck stripe", "vneck"),
        ("thân cổ U sọc", "uneck"), ("than co u", "uneck"), ("u-neck stripe", "uneck"),
        ("thân trước bông tuyết", "front"), ("than truoc bong tuyet", "front"), ("front heart", "front"),
        ("thân sau sọc", "back"), ("than sau soc", "back"), ("back stripe", "back"),
        ("tay áo sọc", "sleeve"), ("tay ao soc", "sleeve"), ("sleeve stripe", "sleeve"),
        ("nẹp caro", "placket"), ("nep caro", "placket"), ("placket stripe", "placket"),
        ("bo gấu sọc", "hemband"), ("bo gau soc", "hemband"), ("hemband stripe", "hemband"),
        ("khăn quàng caro", "scarf"), ("khan quang caro", "scarf"), ("scarf stripe", "scarf"),
        ("tự đặt khổ bông tuyết", "free"), ("tu dat kho bong tuyet", "free"),
    ],
)
def test_piece_words_cover_every_piece(text, piece):
    r = rules.parse(text)
    assert r.piece == piece
    assert any(u.field == "piece" for u in r.understood)


@pytest.mark.parametrize(
    "text, piece",
    [
        ("thân trước áo len cổ tròn", "front"),  # not the generic body
        ("than truoc ao len co tron", "front"),
        ("thân sau áo len", "back"),
        ("tay áo len sọc", "sleeve"),
        ("bo gấu tay sọc", "cuff"),  # cuff, not hemband
        ("cổ tay áo", "cuff"),  # cuff, not sleeve
        ("bo gấu áo len", "hemband"),
        ("nẹp áo len", "placket"),
        ("khăn quàng len", "scarf"),
        ("áo len sát nách", "vest"),
        ("áo sleeveless", "vest"),  # "sleeve" must not match inside "sleeveless"
    ],
)
def test_piece_specific_beats_generic(text, piece):
    assert rules.parse(text).piece == piece


def test_piece_generic_words_unchanged():
    assert rules.parse("thân áo sọc").piece == "body"
    assert rules.parse("áo len sọc").piece == "body"
    assert rules.parse("sọc xanh").piece is None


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


def _ollama_says(monkeypatch, content):
    sent = {}

    def post(url, timeout, json):  # noqa: A002
        sent.update(url=url, timeout=timeout, **json)
        return httpx.Response(200, json={"message": {"content": content}}, request=httpx.Request("POST", url))

    monkeypatch.setattr(providers.httpx, "post", post)
    return sent


def test_ollama_call_does_not_think_and_stops(monkeypatch):
    """Qwen3.5 thinks thousands of tokens by default, which always ran past the timeout."""
    monkeypatch.delenv("KNITAI_AI_TIMEOUT", raising=False)
    sent = _ollama_says(monkeypatch, '{"motif": "heart"}')
    assert providers.call_json("ollama", "s", "u", service.LlmIntent) == {"motif": "heart"}
    assert sent["think"] is False and sent["keep_alive"] == "30m" and sent["timeout"] == 60 and sent["model"] == "qwen3.5:9b"
    assert sent["options"] == {"temperature": 0, "presence_penalty": 0, "num_ctx": 4096, "num_predict": 1024}


@pytest.mark.parametrize("content", ['{"motif": "heart"}\nuser> C:/x {"a": 1}', '```json\n{"motif": "heart"}\n```'])
def test_ollama_extra_text_around_json(monkeypatch, content):
    _ollama_says(monkeypatch, content)
    assert providers.call_json("ollama", "s", "u", service.LlmIntent) == {"motif": "heart"}


@pytest.mark.parametrize("content", ["", "không rõ", '{"motif": "hea'])
def test_ollama_broken_json_is_a_provider_error(monkeypatch, content):
    _ollama_says(monkeypatch, content)
    with pytest.raises(providers.ProviderError, match="JSON"):
        providers.call_json("ollama", "s", "u", service.LlmIntent)


@pytest.mark.parametrize("model", ["kimi-k2.6:cloud", "gemma4:31b-cloud"])
def test_ollama_cloud_model_is_never_called(monkeypatch, model):
    sent = _ollama_says(monkeypatch, "{}")
    providers.update_provider("ollama", {"model": model})
    with pytest.raises(providers.ProviderError, match="máy chủ của Ollama"):
        providers.call_json("ollama", "s", "u", service.LlmIntent)
    assert not sent and not providers.on_this_machine("ollama")


@pytest.mark.parametrize("pid,values,here", [
    ("rules", {}, True), ("ollama", {}, True), ("ollama", {"url": "http://localhost:11434"}, True),
    ("ollama", {"url": "http://192.168.1.9:11434"}, False), ("gemini", {"api_key": "k" * 12}, False),
    ("claude", {"api_key": "k" * 12}, False), ("openai", {"model": "m"}, True),
    ("openai", {"model": "m", "base_url": "https://openrouter.ai/api/v1"}, False)])
def test_which_modules_stay_on_this_machine(pid, values, here):
    if values:
        providers.update_provider(pid, values)
    assert providers.on_this_machine(pid) is here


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


def test_xanh_navy_keeps_named_colors():
    """AG-061: "navy" inside "xanh navy" must not pull white to cream or push cream onto the background."""
    r = rules.parse('Bo cổ polo 12G chữ "KNIT" nền xanh navy chữ trắng 40x8 cm, 2 màu')
    assert r.colors[0] == "#1f3a5f" and r.colors[1] == "#f6f5ef"
    assert r.color_names == ["Xanh navy", "Trắng"]
    r = rules.parse("đổi thành 2 màu trắng với xanh navy, nền trắng", base_motif="stripe")
    assert r.colors[0] == "#f6f5ef" and "#1f3a5f" in r.colors[:2]
    r = rules.parse("họa tiết thoi xanh navy")
    assert r.palette_id == "navy" and r.colors == rules.PALETTES["navy"][1]


def test_background_marked_on_repeated_color():
    """AG-061: a later "nền <màu>" marks an already-mentioned colour as the background."""
    assert rules.parse("sọc đỏ trắng, nền trắng").colors[0] == "#f6f5ef"


def test_mixed_accent_sentence_finds_unaccented_phrase():
    """AG-062: a phrase typed without accents inside an accented sentence is still recognised."""
    r = rules.parse("bo co 12g sọc ngang xanh navy trắng 38x7.5 cm")
    assert (r.piece, r.gauge, r.motif) == ("polo", "12G", "stripe")
    assert "#1f3a5f" in r.colors[:3] and "#f6f5ef" in r.colors[:3]
    assert rules.parse("than truoc bông tuyết").piece == "front"


def test_mixed_accent_single_words_stay_strict():
    """AG-062: the accent-free fallback is for multi-word phrases only; "tím" is never heart."""
    r = rules.parse("sọc tím trắng")
    assert r.motif == "stripe" and "Tím" in r.color_names


def test_mixed_accent_nen_and_mau_without_accents():
    """AG-064: "nen" and "N mau" typed without accents are recognised inside an accented sentence."""
    r = rules.parse("bo co 12g sọc ngang nen xanh navy 2 mau")
    assert r.n_colors == 2 and r.colors[0] == rules.PALETTES["navy"][1][0]
    assert rules.parse("thêm 3 mau cho áo").n_colors == 3
    assert rules.parse("sọc đỏ, nền trắng").colors[0] == "#f6f5ef"
    assert rules.parse("sọc đỏ, nen trắng").colors[0] == "#f6f5ef"
    # "nên" (should) is not a background marker
    assert rules.parse("sọc đỏ nên trắng").colors[0] != "#f6f5ef"


def test_two_named_colours_are_the_only_colours():
    from app.ai import service

    for text in ("trái tim đỏ nền kem", "trai tim do nen kem"):
        r = service.parse(text, provider="rules")
        assert r.colors == ["#efe6d2", "#b3362f"], text
