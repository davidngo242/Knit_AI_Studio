"""Baseline tests for knit stitch checks (float rules, stitch/option tables, and uncompressed BMP export vs samples/bmp)."""

from __future__ import annotations

import io
import json
import zipfile
from pathlib import Path

import numpy as np
import pytest
from app.config import load_machines
from app.main import app
from engine import commands
from engine.bmp_export import BI_RGB, EXPORT_PROFILES, encode_bmp, read_bmp_info
from engine.float_check import FloatRun, find_floats
from engine.locate import CheckLimits, check_grid, summarize
from fastapi.testclient import TestClient
from PIL import Image
from scripts.make_bmp_samples import SAMPLES, VARIANTS, jacquard_7g, polo_collar_12g

REPO_ROOT = Path(__file__).resolve().parents[2]
KNIT_DIR = REPO_ROOT / "frontend" / "src" / "lib" / "knit"
SAMPLES_BMP_DIR = REPO_ROOT / "samples" / "bmp"

client = TestClient(app)


# ---------------------------------------------------------------------------
# 1. Float check & Locate boundary rules (7G, 12G, back styles, empty/1-stitch)
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("shape", [(0, 0), (0, 5), (3, 0)])
def test_empty_grids_engine_and_api(shape):
    grid = np.empty(shape, dtype=int)
    assert find_floats(grid, max_float=4) == []
    lim = CheckLimits.from_preset(load_machines().get("7G"))
    assert check_grid(grid, lim) == []


def test_api_check_rejects_empty_and_zero_width_grids():
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": []}).status_code == 422
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[]]}).status_code == 422


@pytest.mark.parametrize("gauge,expected_min_cluster", [("7G", 3), ("12G", 2)])
def test_single_stitch_grid_7g_and_12g(gauge, expected_min_cluster):
    preset = load_machines().get(gauge)
    lim = CheckLimits.from_preset(preset)
    assert lim.min_cluster == expected_min_cluster
    grid = np.array([[0]])
    assert find_floats(grid, lim.max_float) == []
    issues = check_grid(grid, lim)
    assert [i.code for i in issues] == ["SMALL_CLUSTER"]
    assert issues[0].severity == "info"
    assert (issues[0].row, issues[0].needle, issues[0].length) == (0, 0, 1)


@pytest.mark.parametrize(
    "gauge,gap,expected_severities",
    [
        ("7G", 4, []),
        ("7G", 5, ["warning"]),
        ("7G", 6, ["warning"]),
        ("7G", 20, ["warning"]),
        ("12G", 6, []),
        ("12G", 7, ["warning"]),
        ("12G", 8, ["warning"]),
        ("12G", 20, ["warning"]),
    ],
)
def test_float_thresholds_7g_and_12g(gauge, gap, expected_severities):
    preset = load_machines().get(gauge)
    lim = CheckLimits.from_preset(preset)
    # Use colour 1 block >= min_cluster when gap >= 3, or check FLOAT issues specifically
    grid = np.array([[0] + [1] * gap + [0]])
    float_issues = [i for i in check_grid(grid, lim) if i.code == "FLOAT"]
    assert [i.severity for i in float_issues] == expected_severities
    if expected_severities:
        assert float_issues[0].row == 0
        assert float_issues[0].needle == 1
        assert float_issues[0].length == gap


def test_float_thresholds_non_pending_emit_warning():
    firm = CheckLimits(max_float=4, max_float_hard=5, max_colors=3, max_colors_hard=4, min_cluster=2, pending=False)
    grid = np.array([[0, 1, 1, 1, 1, 1, 0]])  # gap=5
    float_issues = [i for i in check_grid(grid, firm) if i.code == "FLOAT"]
    assert [i.severity for i in float_issues] == ["warning"]


def test_leading_trailing_and_adjacent_not_floats():
    # Single stitch of colour 0 in the middle; colour 1 spans 1 stitch across col 6
    grid = np.array([[1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1]])
    assert find_floats(grid, 4) == []
    # Contiguous blocks
    assert find_floats(np.array([[0, 0, 0, 1, 1, 1]]), 0) == []


def test_multiple_and_overlapping_floats_sorted():
    grid = np.array([
        [1, 2, 2, 2, 2, 2, 1, 0, 2, 2, 2, 2, 2, 0],  # color 1 float at start=1, color 0 float at start=8
        [0, 1, 2, 2, 2, 2, 2, 0, 1, 1, 1, 1, 1, 1],  # color 0 start=1 len=6, color 1 start=2 len=6
    ])
    floats = find_floats(grid, max_float=4)
    assert floats == [
        FloatRun(row=0, start=1, length=5, color=1),
        FloatRun(row=0, start=8, length=5, color=0),
        FloatRun(row=1, start=1, length=6, color=0),
        FloatRun(row=1, start=2, length=6, color=1),
    ]


@pytest.mark.parametrize("gauge", ["7G", "12G"])
@pytest.mark.parametrize("back_style,expect_float", [("float", True), ("birdseye", True), ("ladder", True), ("bag", False)])
def test_back_styles_in_engine_and_api(gauge, back_style, expect_float):
    preset = load_machines().get(gauge)
    lim = CheckLimits.from_preset(preset, back_style=back_style)
    gap = lim.max_float + 1
    grid = [[0] + [1] * gap + [0]]
    floats = [i for i in check_grid(np.array(grid), lim) if i.code == "FLOAT"]
    assert bool(floats) is expect_float
    resp = client.post("/api/grid/check", json={"preset_id": gauge, "grid": grid, "back_style": back_style})
    assert resp.status_code == 200
    api_floats = [i for i in resp.json()["issues"] if i["code"] == "FLOAT"]
    assert bool(api_floats) is expect_float


def test_invalid_back_style_rejected():
    preset = load_machines().get("7G")
    with pytest.raises(ValueError):
        CheckLimits.from_preset(preset, "unknown_style")
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[0, 1]], "back_style": "unknown"}).status_code == 422


@pytest.mark.parametrize("gauge", ["7G", "12G"])
@pytest.mark.parametrize(
    "n_colors,expected_sev",
    [
        (1, []),
        (3, []),
        (4, ["info"]),
        (5, ["error"]),
    ],
)
def test_row_colors_soft_and_hard_limits(gauge, n_colors, expected_sev):
    preset = load_machines().get(gauge)
    lim = CheckLimits.from_preset(preset)
    # Repeat each colour 3 times so no small-cluster noise interferes
    row = [c for c in range(n_colors) for _ in range(3)]
    issues = [i for i in check_grid(np.array([row]), lim) if i.code == "ROW_COLORS"]
    assert [i.severity for i in issues] == expected_sev


def test_small_cluster_boundary_and_disabled():
    lim = CheckLimits(max_float=4, max_float_hard=5, max_colors=3, max_colors_hard=4, min_cluster=3, pending=True)
    # 2-stitch cluster flagged (<3), 3-stitch cluster clean
    grid = np.array([[0, 0, 0, 1, 1, 0, 0, 0]])
    sc = [i for i in check_grid(grid, lim) if i.code == "SMALL_CLUSTER"]
    assert len(sc) == 1 and sc[0].length == 2 and sc[0].needle == 3

    grid_ok = np.array([[0, 0, 0, 1, 1, 1, 0, 0, 0]])
    assert [i for i in check_grid(grid_ok, lim) if i.code == "SMALL_CLUSTER"] == []

    lim_off = CheckLimits(max_float=4, max_float_hard=5, max_colors=3, max_colors_hard=4, min_cluster=1, pending=True)
    assert [i for i in check_grid(np.array([[0, 1, 0]]), lim_off) if i.code == "SMALL_CLUSTER"] == []


def test_negative_outside_mask_is_not_yarn():
    # AG-002 fixed: -1 is outside the piece, it neither counts as a colour nor lets a float run across it.
    grid = np.array([[-1, 0, 1, 1, -1, -1, 1, 1, 0, -1]])
    assert find_floats(grid, max_float=4) == []
    r = client.post("/api/grid/check", json={"preset_id": "7G", "grid": grid.tolist()})
    assert r.status_code == 200
    assert not [i for i in r.json()["issues"] if i["code"] in ("FLOAT", "ROW_COLORS")]


def test_api_check_overrides_and_summary():
    grid = [[0] + [1] * 8 + [0]]
    r = client.post("/api/grid/check", json={"preset_id": "7G", "grid": grid, "max_float": 8})
    assert r.status_code == 200
    assert not [i for i in r.json()["issues"] if i["code"] == "FLOAT"]
    r2 = client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[0, 1, 2, 3, 4]], "max_colors": 5})
    assert r2.status_code == 200
    assert not [i for i in r2.json()["issues"] if i["code"] == "ROW_COLORS"]
    assert summarize(check_grid(np.array(grid), CheckLimits.from_preset(load_machines().get("7G"))))["warning"] == 1


def test_ag002_find_floats_ignores_outside_mask_minus_one():
    grid = np.array([[-1, 0, 1, 1, -1, -1, 1, 1, 0, -1]])
    assert find_floats(grid, max_float=4) == []


def test_ag002_locate_check_grid_ignores_outside_mask_minus_one():
    lim = CheckLimits.from_preset(load_machines().get("7G"))
    grid = np.array([[-1, 0, 1, 1, -1, -1, 1, 1, 0, -1]])
    issues = [i for i in check_grid(grid, lim) if i.code in {"FLOAT", "ROW_COLORS"}]
    assert issues == []


def test_ag006_locate_row_numbering_is_bottom_up_1based():
    # AG-006 fixed: Issue.row stays the 0-based grid index (top screen row = 0); the row number
    # shown to users (Issue.knit_row and messages) is 1-based, counted bottom-up like checks.ts rowNo.
    lim = CheckLimits.from_preset(load_machines().get("7G"))
    grid = np.array([
        [0, 1, 1, 1, 1, 1, 0],  # top screen row = knitting row 3 (1-based bottom-up)
        [0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0],
    ])
    float_issues = [i for i in check_grid(grid, lim) if i.code == "FLOAT"]
    assert float_issues[0].knit_row == 3
    assert float_issues[0].row == 0
    assert float_issues[0].to_dict()["knit_row"] == 3


def test_ag006_row_colors_message_uses_bottom_up_row():
    lim = CheckLimits(max_float=4, max_float_hard=5, max_colors=3, max_colors_hard=4,
                      min_cluster=1, pending=True)
    grid = np.array([
        [0, 0, 1, 1, 2, 2, 3, 3],  # 4 colours on the top screen row = knitting row 3
        [0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0],
    ])
    rc = [i for i in check_grid(grid, lim) if i.code == "ROW_COLORS"]
    assert len(rc) == 1 and rc[0].knit_row == 3
    assert rc[0].message.startswith("Hàng 3 ")


# ---------------------------------------------------------------------------
# 2. Stitch code table & Option Line integrity
# ---------------------------------------------------------------------------


def test_stitch_codes_cover_frontend_and_stamp_codes():
    data = json.loads((KNIT_DIR / "stitch-codes.json").read_text(encoding="utf-8"))
    by_code = {entry["code"]: entry for entry in data["codes"]}

    # Basic codes used by engine.ts & StudioView stamps (0=empty, 1=front, 2=back, 11/12=tuck, 20/30=cable transfer)
    for code in (0, 1, 2, 3, 11, 12, 16, 20, 30):
        assert code in by_code
    assert by_code[11]["group"] == "tuck" and by_code[12]["group"] == "tuck"
    assert by_code[1]["group"] == "knit" and by_code[2]["group"] == "knit"
    assert by_code[0]["group"] == "miss" and by_code[16]["group"] == "miss"
    assert by_code[20]["group"] == "transfer" and by_code[30]["group"] == "transfer"

    assert max(by_code) <= commands.MAX_STITCH_CODE == 255
    assert min(by_code) >= 0


def test_option_lines_conflicts_and_fields_complete():
    opts = json.loads((KNIT_DIR / "option-lines.json").read_text(encoding="utf-8"))["lines"]
    for row in opts:
        assert row["side"] in {"L", "R"}
        assert isinstance(row["n"], int) and row["n"] >= 1
        assert row["vi"].strip() and row["en"].strip()
        if row["status"] == "conflict":
            assert row["doc"].strip() and row["ref"].strip(), row


# ---------------------------------------------------------------------------
# 3. Uncompressed BMP export (8-bit, 24-bit) vs committed samples/bmp/*.bmp
# ---------------------------------------------------------------------------


@pytest.mark.parametrize("sample_name", sorted(SAMPLES))
@pytest.mark.parametrize("variant_name", sorted(VARIANTS))
def test_committed_bmp_samples_match_generator_byte_for_byte(sample_name, variant_name):
    sample_path = SAMPLES_BMP_DIR / f"{sample_name}_{variant_name}.bmp"
    assert sample_path.is_file(), f"Missing sample BMP: {sample_path}"
    committed = sample_path.read_bytes()

    builder, gauge = SAMPLES[sample_name]
    grid, palette = builder()
    generated = encode_bmp(grid, palette, gauge=gauge, **VARIANTS[variant_name])
    assert committed == generated

    info = read_bmp_info(committed)
    h, w = grid.shape
    expected_depth = VARIANTS[variant_name]["bit_depth"]
    stride = ((w * expected_depth + 31) // 32) * 4
    table_bytes = 256 * 4 if expected_depth == 8 else 0
    assert info.width == w and info.height == h  # positive height = bottom-up
    assert info.bit_depth == expected_depth
    assert info.compression == BI_RGB
    assert info.pixel_offset == 14 + 40 + table_bytes
    assert info.file_size == len(committed) == 14 + 40 + table_bytes + stride * h
    assert info.colours_used == (256 if expected_depth == 8 else 0)
    expected_ppm = 2835 if gauge is None else round(gauge * 39.37007874)
    assert info.x_ppm == info.y_ppm == expected_ppm


def test_calibration_sample_orientation_border_and_variants():
    bmp8 = Image.open(SAMPLES_BMP_DIR / "calibration_8bit.bmp")
    bmp_idx1 = Image.open(SAMPLES_BMP_DIR / "calibration_8bit_idx1.bmp")
    bmp24 = Image.open(SAMPLES_BMP_DIR / "calibration_24bit.bmp")

    arr8 = np.asarray(bmp8)
    arr_idx1 = np.asarray(bmp_idx1)
    arr24 = np.asarray(bmp24)

    assert bmp8.mode == "P" and bmp8.size == (64, 32)
    assert bmp_idx1.mode == "P" and bmp_idx1.size == (64, 32)
    assert bmp24.mode == "RGB" and bmp24.size == (64, 32)

    # 1-stitch border = code 1
    assert (arr8[0, :] == 1).all() and (arr8[-1, :] == 1).all()
    assert (arr8[:, 0] == 1).all() and (arr8[:, -1] == 1).all()
    # Top-left L marker = code 2 (not flipped bottom-up or mirrored)
    assert (arr8[2:8, 2] == 2).all() and (arr8[2, 2:6] == 2).all()
    assert arr8[-3, 2] == 0  # bottom-left is background, proving no vertical flip

    # 8bit_idx1 shifts all codes by +1, reserving index 0 (= empty in KnitPaint)
    assert np.array_equal(arr_idx1, arr8 + 1)
    pal_idx1 = np.array(bmp_idx1.getpalette(), dtype=np.uint8).reshape(256, 3)
    assert len({tuple(c) for c in pal_idx1}) == 256  # G0: every code its own RGB, no merging in Paint

    # 24-bit pixels exactly match palette lookup of 8-bit indices
    pal_rgb = np.array(bmp8.getpalette(), dtype=np.uint8).reshape(256, 3)
    assert np.array_equal(arr24, pal_rgb[arr8])


@pytest.mark.parametrize("sample_name,size", [("polo_collar_12g", (190, 40)), ("jacquard_7g", (110, 80))])
def test_committed_8bit_and_24bit_samples_pixel_equivalent(sample_name, size):
    img8 = Image.open(SAMPLES_BMP_DIR / f"{sample_name}_8bit.bmp")
    img24 = Image.open(SAMPLES_BMP_DIR / f"{sample_name}_24bit.bmp")
    assert img8.size == size and img24.size == size
    pal = np.array(img8.getpalette(), dtype=np.uint8).reshape(256, 3)
    assert np.array_equal(np.asarray(img24), pal[np.asarray(img8)])


def test_sample_grids_float_audit():
    # Inspect the actual float counts of committed sample grids (documented in baseline report).
    polo_grid, _ = polo_collar_12g()
    jacq_grid, _ = jacquard_7g()
    assert len(find_floats(polo_grid, 6)) == 8
    # Note: samples/bmp/README.md states jacquard_7g has float <= 5, but the 10-stitch diamond repeat
    # + 7G text box actually produces floats > 5 (385 runs > 5; 551 runs > 4).
    assert len(find_floats(jacq_grid, 5)) == 385


@pytest.mark.xfail(strict=True, reason="AG-007: samples/bmp/README.md claims jacquard_7g has float <= 5, actual grid has 385 floats > 5")
def test_xfail_ag007_jacquard_7g_sample_keeps_floats_le_5():
    jacq_grid, _ = jacquard_7g()
    assert find_floats(jacq_grid, 5) == []


@pytest.mark.parametrize("width", [1, 2, 3, 4, 5])
def test_24bit_row_padding_bytes_are_zero(width):
    palette = [(10, 20, 30), (40, 50, 60)]
    grid = [[i % 2 for i in range(width)]]
    data = encode_bmp(grid, palette, bit_depth=24)
    info = read_bmp_info(data)
    stride = ((width * 24 + 31) // 32) * 4
    pad = stride - width * 3
    row_bytes = data[info.pixel_offset : info.pixel_offset + stride]
    assert len(row_bytes) == stride
    if pad:
        assert row_bytes[-pad:] == bytes(pad)


@pytest.mark.parametrize("bit_depth,offset", [(8, 0), (8, 1), (24, 0)])
def test_1x1_bmp_roundtrip(bit_depth, offset):
    palette = [(12, 34, 56)]
    data = encode_bmp([[0]], palette, bit_depth=bit_depth, index_offset=offset, gauge=12)
    info = read_bmp_info(data)
    assert (info.width, info.height, info.bit_depth, info.compression) == (1, 1, bit_depth, BI_RGB)
    img = Image.open(io.BytesIO(data))
    if bit_depth == 8:
        assert np.asarray(img).tolist() == [[offset]]
    else:
        assert np.asarray(img).tolist() == [[[12, 34, 56]]]


def test_export_pack_all_profiles_8bit():
    r = client.post(
        "/api/export/pack",
        json={
            "preset_id": "12G",
            "grid": [[0, 1, 0], [1, 0, 1]],
            "palette": ["#112233", "#eeddcc"],
            "title": "Pack Test",
            "profiles": ["apex3", "hq_pds", "raynen"],
            "include_pdf": False,
        },
    )
    assert r.status_code == 200
    z = zipfile.ZipFile(io.BytesIO(r.content))
    for key, prof in EXPORT_PROFILES.items():
        info = read_bmp_info(z.read(f"Pack_Test_{key}.bmp"))
        assert info.bit_depth == prof.bit_depth and info.compression == BI_RGB


def test_export_package_1x1_with_outside_cell():
    r = client.post(
        "/api/export/package",
        json={
            "name": "One Stitch",
            "gauge": "7G",
            "machine": "hq_pds",
            "grid": [[-1, 0]],
            "palette": ["#1f3a5f"],
        },
    )
    assert r.status_code == 200
    z = zipfile.ZipFile(io.BytesIO(r.content))
    bmp = z.read("7G-ONESTITCH.bmp")
    info = read_bmp_info(bmp)
    assert (info.width, info.height, info.bit_depth, info.compression) == (2, 1, 8, BI_RGB)
    img = Image.open(io.BytesIO(bmp))
    assert np.asarray(img).tolist() == [[2, 1]]  # ngoài mảnh = mã cuối (k+1), màu 0 = mã 1; mã 0 không dùng


@pytest.mark.parametrize("gauge,expected_ppm", [("7G", 276), ("12G", 472)])
def test_export_pack_and_package_7g_and_12g(gauge, expected_ppm):
    r_pack = client.post(
        "/api/export/pack",
        json={
            "preset_id": gauge,
            "grid": [[0, 1, 0], [1, 0, 1]],
            "palette": ["#112233", "#eeddcc"],
            "title": f"Pack_{gauge}",
            "profiles": ["apex3", "hq_pds", "raynen"],
            "include_pdf": False,
        },
    )
    assert r_pack.status_code == 200
    z_pack = zipfile.ZipFile(io.BytesIO(r_pack.content))
    for key, prof in EXPORT_PROFILES.items():
        info = read_bmp_info(z_pack.read(f"Pack_{gauge}_{key}.bmp"))
        assert info.bit_depth == prof.bit_depth and info.compression == BI_RGB

    r_pkg = client.post(
        "/api/export/package",
        json={
            "name": f"Shaped {gauge}",
            "gauge": gauge,
            "machine": "hq_pds",
            "grid": [[-1, 0, 1], [0, 1, 0]],
            "palette": ["#1f3a5f", "#efe6d2"],
        },
    )
    assert r_pkg.status_code == 200
    z_pkg = zipfile.ZipFile(io.BytesIO(r_pkg.content))
    bmp_name = [n for n in z_pkg.namelist() if n.endswith(".bmp")][0]
    info_pkg = read_bmp_info(z_pkg.read(bmp_name))
    assert (info_pkg.width, info_pkg.height, info_pkg.bit_depth, info_pkg.compression) == (3, 2, 8, BI_RGB)
    assert (info_pkg.x_ppm, info_pkg.y_ppm) == (expected_ppm, expected_ppm)
    img = Image.open(io.BytesIO(z_pkg.read(bmp_name)))
    assert np.asarray(img).tolist() == [[3, 1, 2], [1, 2, 1]]  # mã +1 (G0), ngoài mảnh = 3

