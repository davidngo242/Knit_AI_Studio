"""Bộ mẫu chuẩn (tests/shared/golden, đọc README ở đó): mẫu đã lưu xuất ra file giống hệt trước, từng byte.

frontend/tests/golden_export.test.ts lo nửa đầu: từ mẫu đã lưu ra yêu cầu xuất. File này lo nửa sau: từ yêu cầu ra file.
"""

from __future__ import annotations

import gzip
import hashlib
import io
import json
import zipfile
from pathlib import Path

import pytest
from app.api import export
from app.config import load_machines
from app.main import app
from engine.dat_check import load_limits
from fastapi.testclient import TestClient

GOLDEN = Path(__file__).resolve().parents[2] / "tests" / "shared" / "golden"
FILES: dict[str, dict[str, str]] = json.loads((GOLDEN / "files.json").read_text(encoding="utf-8"))
# Số của preset lúc các mẫu được lưu; frontend gửi kèm (OLD_PINS trong frontend/src/lib/knit/pins.ts)
OWN = {"7G": {"wales": 28, "courses": 40, "pending": True}, "12G": {"wales": 47, "courses": 67, "pending": True}}
MEASURED = {"7G": (40, 57), "12G": (80, 114)}  # số David nêu 22/12 (4 và 8 kim/cm), để thử

client = TestClient(app)


@pytest.fixture(autouse=True)
def _no_pdf(monkeypatch):
    """Phiếu PDF in giờ xuất nên không so được, bỏ luôn cho nhanh."""
    monkeypatch.setattr(export, "render_package_pdf", lambda sheet, created: b"")


@pytest.fixture
def new_preset(tmp_path, monkeypatch):
    """Hồ sơ máy lúc các mẫu được lưu, nhưng mật độ đã đổi và mọi số đã đo ở xưởng."""
    data = json.loads((GOLDEN / "presets.json").read_text(encoding="utf-8"))
    for p in data["presets"]:
        p["density_per_10cm"].update(zip(("wales", "courses"), MEASURED[p["id"]], strict=True))
        for k in ("density_per_10cm", "max_colors_per_row", "float_max_stitches", "min_cluster_stitches"):
            p[k]["pending_workshop"] = False
    path = tmp_path / "machines.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    monkeypatch.setenv("KNITAI_PRESETS_PATH", str(path))
    monkeypatch.setattr(export, "load_limits", lambda gauge: load_limits(gauge, path))
    load_machines.cache_clear()
    yield
    load_machines.cache_clear()


def _export(name: str, own_density: bool = True) -> dict[str, bytes]:
    sample = json.loads(gzip.decompress((GOLDEN / f"{name}.json.gz").read_bytes()))
    body = sample["request"]
    for piece in body.get("pieces", [body]):
        if own_density:
            piece["density"] = OWN[piece["gauge"]]
    pieces = body.get("pieces", [body])
    checked = client.post("/api/export/check", json={"pieces": pieces})
    assert checked.status_code == 200, checked.text[:300]
    for piece, res in zip(pieces, checked.json()["pieces"], strict=True):  # người thử ký mọi mục Vàng máy chủ báo
        assert not [f for f in res["findings"] if f["level"] == "error"], name
        keys = [f["key"] for f in res["findings"] if f["level"] == "warning"]
        if keys:
            piece["sign"] = {"name": "Mẫu chuẩn", "reason": "Kiểm bộ mẫu chuẩn", "keys": keys}
    r = client.post(f"/api/export/{sample['api']}", json=body)
    assert r.status_code == 200, r.text[:300]
    with zipfile.ZipFile(io.BytesIO(r.content)) as z:
        return {n: z.read(n) for n in z.namelist() if not n.endswith(".pdf")}


def _changed(name: str, got: dict[str, bytes]) -> list[str]:
    now = {k: hashlib.sha256(v).hexdigest() for k, v in got.items()}
    return sorted(k for k in now.keys() | FILES[name].keys() if now.get(k) != FILES[name].get(k))


@pytest.mark.parametrize("name", FILES)
def test_saved_sample_exports_the_same_bytes(name, new_preset):
    assert _changed(name, _export(name)) == []


@pytest.mark.parametrize("name", ["garment_12g_default", "studio_7g_body_snow"])
def test_without_own_density_only_the_sheet_follows_the_preset(name, new_preset):
    got = _export(name, own_density=False)
    assert _changed(name, got) == sorted(k for k in got if k.endswith("-luoi.json"))
    sheet = next(json.loads(v)["sheet"] for k, v in got.items() if k.endswith("-luoi.json"))
    wales, courses = MEASURED[sheet["gauge"]]
    assert sheet["density_per_10cm"] == {"wales": wales, "courses": courses, "pending": False}
    assert not any("(P1)" in w for w in sheet["warnings"])


@pytest.mark.parametrize("name", FILES)
def test_live_preset_keeps_the_drawing(name):
    """Hồ sơ máy đang dùng trong repo: file máy của mẫu cũ không đổi (phiếu có thể đổi khi ngưỡng kiểm đổi)."""
    assert [k for k in _changed(name, _export(name)) if k.endswith((".DAT", ".bmp"))] == []
