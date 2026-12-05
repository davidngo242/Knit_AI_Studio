"""Image AI: 3 module (mock), xác nhận gửi đám mây, giới hạn lượt, lỗi mạng/sai khóa, ảnh luôn qua engine."""

import base64
import io
import json

import httpx
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.ai import image
from app.main import app

client = TestClient(app)
SECRET = "sk-test-SECRET-1234567890"


def png_bytes(size=(64, 64)) -> bytes:
    im = Image.new("RGB", size, (255, 255, 255))
    for x in range(size[0]):
        for y in range(size[1]):
            if (x // 8 + y // 8) % 2 == 0:
                im.putpixel((x, y), (200, 16, 46))
            elif x < 10:
                im.putpixel((x, y), (10, 30, 90))
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


@pytest.fixture(autouse=True)
def _iso(tmp_path, monkeypatch):
    monkeypatch.setenv("KNITAI_AI_CONFIG_PATH", str(tmp_path / "ai.json"))
    monkeypatch.delenv("KNITAI_IMAGE_AI_CONFIG_PATH", raising=False)
    monkeypatch.delenv("RECRAFT_API_KEY", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setattr(image, "MIN_SECONDS_BETWEEN_CALLS", 0)
    monkeypatch.setattr(image, "_last_call", 0.0)


def use_transport(monkeypatch, handler, seen=None):
    def wrapped(req: httpx.Request):
        if seen is not None:
            seen.append(req)
        return handler(req)
    monkeypatch.setattr(image, "_client", lambda timeout: httpx.Client(transport=httpx.MockTransport(wrapped)))


def connect(pid, values):
    assert client.put(f"/api/ai/image/providers/{pid}", json={"values": values}).status_code == 200
    r = client.put("/api/ai/image/active", json={"id": pid})
    assert r.status_code == 200, r.text
    return r.json()


def gen(**kw):
    body = {"prompt": "bông tuyết đỏ trắng", "palette": ["#c8102e", "#ffffff"], "preset_id": "12G",
            "needles": 40, "n_colors": 3}
    body.update(kw)
    return client.post("/api/ai/image/generate", json=body)


def test_default_is_none_and_generate_asks_to_connect():
    v = client.get("/api/ai/image").json()
    assert v["active"] == "none" and {m["id"] for m in v["modules"]} == {"comfyui_local", "recraft", "gemini_image"}
    paid = {m["id"]: (m["paid"], m["cost"]) for m in v["modules"]}
    assert paid["recraft"] == (True, "TRẢ PHÍ") and paid["gemini_image"] == (True, "TRẢ PHÍ")
    assert paid["comfyui_local"][0] is False
    r = gen()
    assert r.status_code == 409 and "Cần kết nối Image AI" in r.json()["detail"]
    assert client.post("/api/ai/image/test", json={}).json()["ok"] is False


def test_cannot_activate_unconfigured_cloud_module():
    r = client.put("/api/ai/image/active", json={"id": "recraft"})
    assert r.status_code == 400
    assert client.put("/api/ai/image/active", json={"id": "khongco"}).status_code == 404


def comfy_handler(req: httpx.Request):
    if req.url.path == "/prompt":
        wf = json.loads(req.content)["prompt"]
        assert "bông tuyết" in wf["6"]["inputs"]["text"] and wf["4"]["inputs"]["ckpt_name"] == "model.safetensors"
        return httpx.Response(200, json={"prompt_id": "p1"})
    if req.url.path == "/history/p1":
        return httpx.Response(200, json={"p1": {"outputs": {"9": {"images": [
            {"filename": "knitai_0001.png", "subfolder": "", "type": "output"}]}}}})
    if req.url.path == "/view":
        assert req.url.params["filename"] == "knitai_0001.png"
        return httpx.Response(200, content=png_bytes())
    if req.url.path == "/system_stats":
        return httpx.Response(200, json={"system": {}})
    return httpx.Response(404)


def test_comfyui_local_generates_and_image_goes_through_engine(monkeypatch):
    use_transport(monkeypatch, comfy_handler)
    connect("comfyui_local", {"url": "http://127.0.0.1:8188", "checkpoint": "model.safetensors"})
    r = gen()  # chạy trên máy: không cần xác nhận gửi đám mây
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["image"].startswith("data:image/png;base64,") and j["source"]["id"] == "comfyui_local"
    eng = j["engine"]
    assert eng["needles"] == 40 and len(eng["grid"]) == eng["rows"] and len(eng["palette"]) <= 3
    assert "issue_summary" in eng and "thresholds_pending" in eng
    assert j["used_today"] == 1
    assert client.post("/api/ai/image/test", json={"provider": "comfyui_local"}).json()["ok"] is True


def test_recraft_needs_cloud_confirm_and_sends_palette(monkeypatch):
    seen: list[httpx.Request] = []

    def handler(req):
        if req.url.path == "/v1/images/generations":
            return httpx.Response(200, json={"data": [{"b64_json": base64.b64encode(png_bytes()).decode()}]})
        return httpx.Response(200, json={"id": "u"})

    use_transport(monkeypatch, handler, seen)
    view = connect("recraft", {"api_key": SECRET})
    assert SECRET not in json.dumps(view)
    r = gen()
    assert r.status_code == 428 and "Recraft" in r.json()["detail"] and "tính phí" in r.json()["detail"]
    assert seen == []  # chưa gửi gì ra ngoài khi chưa xác nhận
    r = gen(confirm_cloud=True)
    assert r.status_code == 200, r.text
    body = json.loads(seen[0].content)
    assert seen[0].headers["authorization"] == f"Bearer {SECRET}"
    assert body["controls"]["colors"] == [{"rgb": [200, 16, 46]}, {"rgb": [255, 255, 255]}]
    assert SECRET not in r.text and SECRET not in client.get("/api/ai/image").text


def test_gemini_image_reads_inline_data(monkeypatch):
    seen = []

    def handler(req):
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [
            {"text": "đây"}, {"inlineData": {"mimeType": "image/png", "data": base64.b64encode(png_bytes()).decode()}}]}}]})

    use_transport(monkeypatch, handler, seen)
    connect("gemini_image", {"api_key": SECRET})
    r = gen(confirm_cloud=True)
    assert r.status_code == 200, r.text
    assert seen[0].headers["x-goog-api-key"] == SECRET and "gemini-2.5-flash-image" in str(seen[0].url)
    assert json.loads(seen[0].content)["generationConfig"]["responseModalities"] == ["IMAGE"]


def test_gemini_without_image_is_friendly_error(monkeypatch):
    use_transport(monkeypatch, lambda req: httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "không"}]}}]}))
    connect("gemini_image", {"api_key": SECRET})
    r = gen(confirm_cloud=True)
    assert r.status_code == 502 and "không trả về ảnh" in r.json()["detail"]


@pytest.mark.parametrize("pid,values", [("recraft", {"api_key": SECRET}), ("gemini_image", {"api_key": SECRET}),
                                        ("comfyui_local", {"url": "http://127.0.0.1:8188"})])
def test_wrong_key_and_network_errors(monkeypatch, pid, values):
    connect(pid, values)
    use_transport(monkeypatch, lambda req: httpx.Response(401, json={"error": "bad key"}))
    r = gen(confirm_cloud=True)
    assert r.status_code == 502 and "sai hoặc hết hạn API key" in r.json()["detail"] and SECRET not in r.text
    t = client.post("/api/ai/image/test", json={"provider": pid}).json()
    assert t["ok"] is False and "API key" in t["error"]

    def boom(req):
        raise httpx.ConnectError("refused", request=req)

    use_transport(monkeypatch, boom)
    r = gen(confirm_cloud=True)
    assert r.status_code == 502 and "Không kết nối được" in r.json()["detail"]

    def slow(req):
        raise httpx.ReadTimeout("slow", request=req)

    use_transport(monkeypatch, slow)
    r = gen(confirm_cloud=True)
    assert r.status_code == 504 and "quá giờ" in r.json()["detail"]


def test_daily_limit_and_cooldown(monkeypatch):
    use_transport(monkeypatch, comfy_handler)
    connect("comfyui_local", {"url": "http://127.0.0.1:8188", "checkpoint": "model.safetensors"})
    assert client.put("/api/ai/image/limit", json={"daily_limit": 1}).status_code == 200
    assert gen().status_code == 200
    r = gen()
    assert r.status_code == 429 and "hết 1 lượt" in r.json()["detail"]
    client.put("/api/ai/image/limit", json={"daily_limit": 5})
    monkeypatch.setattr(image, "MIN_SECONDS_BETWEEN_CALLS", 60)
    r = gen()
    assert r.status_code == 429 and "chờ vài giây" in r.json()["detail"]


def test_bad_image_from_provider_is_rejected_by_engine(monkeypatch):
    use_transport(monkeypatch, lambda req: httpx.Response(200, json={"data": [{"b64_json": base64.b64encode(b"khong phai anh").decode()}]}))
    connect("recraft", {"api_key": SECRET})
    r = gen(confirm_cloud=True)
    assert r.status_code == 400


def test_disconnect_resets_active_to_none(monkeypatch):
    connect("recraft", {"api_key": SECRET})
    v = client.delete("/api/ai/image/providers/recraft").json()
    assert v["active"] == "none" and not any(m["configured"] for m in v["modules"] if m["id"] == "recraft")


def test_image_ai_independent_of_text_ai():
    before = client.get("/api/ai/providers").json()["tasks"]
    connect("recraft", {"api_key": SECRET})
    assert client.get("/api/ai/providers").json()["tasks"] == before
