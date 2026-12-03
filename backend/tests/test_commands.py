import numpy as np
import pytest

from engine.bmp_export import encode_bmp, read_bmp_info
from engine.commands import (
    Canvas,
    CommandError,
    Limits,
    Mask,
    change_colors,
    delete_lines,
    draw_line,
    insert_lines,
    repeat_pattern,
    run_step,
    run_steps,
)

LIM = Limits(color=4, stitch=256)
NOMASK = Mask()


def canvas(h=8, w=10, m=0, s=1, hole=None):
    valid = np.ones((h, w), dtype=bool)
    mm = np.full((h, w), m)
    if hole:
        r0, c0, r1, c1 = hole
        valid[r0 : r1 + 1, c0 : c1 + 1] = False
        mm[~valid] = -1
    return Canvas(mm, np.full((h, w), s), valid)


# ---- repeat

def test_repeat_force_fills_area_with_tile_regardless_of_existing():
    c = canvas()
    c.S[2:4, 2:6] = 7
    out, rep = repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, tile=[[2, 3]], area=(2, 2, 3, 5), mode="force")
    assert out.S[2, 2:6].tolist() == [2, 3, 2, 3]
    assert out.S[3, 2:6].tolist() == [2, 3, 2, 3]
    assert (out.S[0:2] == 1).all() and (out.S[4:] == 1).all()
    assert rep.changed == 8 and rep.blocked == 0


def test_repeat_clipper_only_touches_target_codes():
    c = canvas()
    c.S[2:4, 2:6] = 7
    c.S[2, 3] = 1  # ô không thuộc danh sách đích
    out, _ = repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, tile=[[2, 3]], area=(2, 2, 3, 5),
                            mode="clipper", target_codes=[7])
    assert out.S[2, 3] == 1  # giữ nguyên
    assert out.S[2, 2] == 2 and out.S[2, 4] == 2 and out.S[2, 5] == 3


def test_repeat_clipper_except_list_inverts():
    c = canvas()
    c.S[0, 0] = 9
    out, _ = repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, tile=[[5]], area=(0, 0, 0, 3),
                            mode="clipper", target_codes=[9], except_list=True)
    assert out.S[0, 0] == 9 and (out.S[0, 1:4] == 5).all()


def test_repeat_from_base_area_uses_cells_as_tile():
    c = canvas()
    c.S[0, 0:2] = [20, 21]
    out, _ = repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, base=(0, 0, 0, 1), area=(3, 0, 3, 5), mode="force")
    assert out.S[3, :6].tolist() == [20, 21, 20, 21, 20, 21]


def test_repeat_never_writes_outside_shape():
    c = canvas(hole=(2, 2, 4, 4))
    out, _ = repeat_pattern(c, layer="color", mask=NOMASK, limits=LIM, tile=[[3]], mode="force")
    assert (out.m[~out.valid] == -1).all() and (out.m[out.valid] == 3).all()


def test_repeat_rejects_bad_input():
    c = canvas()
    with pytest.raises(CommandError):
        repeat_pattern(c, layer="color", mask=NOMASK, limits=LIM, tile=[[9]], mode="force")  # mã 9 >= 4 màu
    with pytest.raises(CommandError):
        repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, tile=[[1]], mode="clipper")  # thiếu mã đích
    with pytest.raises(CommandError):
        repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, tile=[[1]], base=(0, 0, 1, 1), mode="force")
    with pytest.raises(CommandError):
        repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, tile=[[300]], mode="force")


def test_stitch_codes_up_to_255():
    c = canvas()
    out, _ = repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, tile=[[255]], area=(0, 0, 0, 0), mode="force")
    assert out.S[0, 0] == 255


# ---- insert / delete

def test_insert_rows_repeat_duplicates_previous_row():
    c = canvas(h=6, w=8)
    c.m[2] = np.arange(8) % 4
    out, rep = insert_lines(c, axis="row", at=3, count=2, repeat=True, limits=LIM)
    assert out.H == 8 and out.W == 8 and rep.changed == 2
    assert (out.m[3] == c.m[2]).all() and (out.m[4] == c.m[2]).all() and (out.m[5] == c.m[3]).all()


def test_insert_cols_fill_and_valid_follow_neighbour():
    c = canvas(h=6, w=8, hole=(0, 0, 1, 1))
    out, _ = insert_lines(c, axis="col", at=1, count=1, repeat=False, fill_color=2, fill_stitch=3, limits=LIM)
    assert out.W == 9 and out.m.shape == out.valid.shape == out.S.shape
    assert out.valid[0, 1] == c.valid[0, 0] == False  # noqa: E712 - cột chèn kế thừa hình mảnh của cột sát bên
    assert out.m[3, 1] == 2 and out.S[3, 1] == 3
    assert (out.m[~out.valid] == -1).all()


def test_insert_at_start_and_end_and_bounds():
    c = canvas(h=6, w=8)
    assert insert_lines(c, axis="row", at=0, count=1, limits=LIM)[0].H == 7
    assert insert_lines(c, axis="row", at=6, count=1, limits=LIM)[0].H == 7
    with pytest.raises(CommandError):
        insert_lines(c, axis="row", at=7, count=1, limits=LIM)
    with pytest.raises(CommandError):
        insert_lines(c, axis="row", at=1, count=0, limits=LIM)


def test_delete_lines_and_floor():
    c = canvas(h=10, w=12)
    out, rep = delete_lines(c, axis="row", at=2, count=3, mask=NOMASK)
    assert out.H == 7 and rep.changed == 3
    with pytest.raises(CommandError):
        delete_lines(c, axis="row", at=0, count=5, mask=NOMASK)  # còn 5 < 6 hàng
    with pytest.raises(CommandError):
        delete_lines(c, axis="col", at=10, count=3, mask=NOMASK)


def test_delete_blocked_when_locked_code_inside_strip():
    c = canvas(h=10, w=12)
    c.S[4, 5] = 20
    out, rep = delete_lines(c, axis="row", at=3, count=3, mask=Mask(stitch=frozenset({20})))
    assert out.H == 10 and rep.blocked == 1 and rep.changed == 0
    out2, _ = delete_lines(c, axis="row", at=0, count=2, mask=Mask(stitch=frozenset({20})))
    assert out2.H == 8


# ---- change / exchange / except

def test_change_pairs_simultaneous_no_chaining():
    c = canvas()
    c.m[0, :4] = [0, 1, 2, 1]
    out, _ = change_colors(c, layer="color", mask=NOMASK, limits=LIM, pairs=[(0, 1), (1, 2)])
    assert out.m[0, :4].tolist() == [1, 2, 2, 2]


def test_exchange_swaps():
    c = canvas()
    c.m[0, :4] = [0, 1, 2, 1]
    out, _ = change_colors(c, layer="color", mask=NOMASK, limits=LIM, mode="exchange", pairs=[(0, 1)])
    assert out.m[0, :4].tolist() == [1, 0, 2, 0]


def test_except_changes_everything_but_kept_codes():
    c = canvas()
    c.m[0, :4] = [0, 1, 2, 3]
    out, _ = change_colors(c, layer="color", mask=NOMASK, limits=LIM, mode="except", keep=[1, 3], to=2)
    assert out.m[0, :4].tolist() == [2, 1, 2, 3]
    assert (out.m[out.valid] != -1).all()


def test_change_by_line_and_area():
    c = canvas()
    out, _ = change_colors(c, layer="color", mask=NOMASK, limits=LIM, pairs=[(0, 3)], axis="row", lines=[1, 2])
    assert (out.m[1:3] == 3).all() and (out.m[0] == 0).all() and (out.m[3:] == 0).all()
    out2, _ = change_colors(c, layer="color", mask=NOMASK, limits=LIM, pairs=[(0, 3)], area=(0, 0, 1, 1), axis="col", lines=[1])
    assert out2.m[:2, 1].tolist() == [3, 3] and out2.m[:2, 0].tolist() == [0, 0]


def test_change_rejects_out_of_range():
    c = canvas()
    with pytest.raises(CommandError):
        change_colors(c, layer="color", mask=NOMASK, limits=LIM, pairs=[(0, 4)])
    with pytest.raises(CommandError):
        change_colors(c, layer="color", mask=NOMASK, limits=LIM, pairs=[(0, 1), (0, 2)])


# ---- mask

def test_mask_protects_locked_codes_in_every_command():
    c = canvas()
    c.m[2:4, 2:4] = 3  # logo = màu 3
    c.S[2:4, 2:4] = 40
    mask = Mask(color=frozenset({3}), stitch=frozenset({40}))
    before_m, before_S = c.m.copy(), c.S.copy()
    locked_m, locked_S = c.m == 3, c.S == 40

    steps = [
        {"op": "repeat", "layer": "color", "tile": [[1]], "mode": "force"},
        {"op": "repeat", "layer": "stitch", "tile": [[2, 3]], "mode": "force"},
        {"op": "change", "layer": "color", "pairs": [[3, 0], [0, 2]]},
        {"op": "change", "layer": "color", "mode": "except", "keep": [], "to": 1},
        {"op": "change", "layer": "stitch", "mode": "exchange", "pairs": [[40, 2]]},
        {"op": "line", "layer": "color", "p0": [0, 0], "p1": [7, 9], "code": 2},
        {"op": "line", "layer": "stitch", "p0": [2, 0], "p1": [2, 9], "code": 5},
    ]
    out, _, reps = run_steps(c, steps, mask, LIM)
    assert (out.m[locked_m] == before_m[locked_m]).all()
    assert (out.S[locked_S] == before_S[locked_S]).all()
    assert sum(r.blocked for r in reps) > 0
    # ô không bị khóa thì đã bị sửa
    assert (out.m[~locked_m & out.valid] != before_m[~locked_m & out.valid]).any()


def test_mask_step_accumulates_and_clears():
    c = canvas()
    _, m1, _ = run_step(c, {"op": "mask", "layer": "color", "codes": [1, 2]}, NOMASK, LIM)
    assert m1.color == {1, 2}
    _, m2, _ = run_step(c, {"op": "mask", "layer": "stitch", "codes": [40]}, m1, LIM)
    assert m2.color == {1, 2} and m2.stitch == {40}
    _, m3, _ = run_step(c, {"op": "mask", "layer": "color", "clear": True}, m2, LIM)
    assert m3.color == frozenset() and m3.stitch == {40}
    with pytest.raises(CommandError):
        run_step(c, {"op": "mask", "layer": "color", "codes": [9]}, NOMASK, LIM)


def test_mask_property_random_commands_never_touch_locked_cells():
    rng = np.random.default_rng(7)
    for trial in range(40):
        h, w = int(rng.integers(8, 16)), int(rng.integers(8, 16))
        c = Canvas(rng.integers(0, 4, (h, w)), rng.integers(0, 60, (h, w)), np.ones((h, w), dtype=bool))
        mask = Mask(color=frozenset(rng.choice(4, 1).tolist()), stitch=frozenset(rng.choice(60, 6, replace=False).tolist()))
        lm, ls = np.isin(c.m, list(mask.color)), np.isin(c.S, list(mask.stitch))
        steps = [
            {"op": "repeat", "layer": "stitch", "tile": rng.integers(0, 60, (2, 3)).tolist(), "mode": "force"},
            {"op": "change", "layer": "color", "pairs": [[int(a), int(b)] for a, b in rng.integers(0, 4, (2, 2))][:1]},
            {"op": "change", "layer": "stitch", "mode": "except", "keep": [1], "to": int(rng.integers(0, 60))},
            {"op": "line", "layer": "stitch", "p0": [0, 0], "p1": [h - 1, w - 1], "code": 59},
        ]
        out, _, _ = run_steps(c, steps, mask, LIM)
        assert (out.m[lm] == c.m[lm]).all() and (out.S[ls] == c.S[ls]).all(), trial


# ---- line

def test_dashed_lines():
    c = canvas(h=6, w=12)
    out, _ = draw_line(c, layer="stitch", mask=NOMASK, limits=LIM, p0=(0, 0), p1=(0, 7), code=9, style="1x1")
    assert out.S[0, :8].tolist() == [9, 1, 9, 1, 9, 1, 9, 1]
    out2, _ = draw_line(c, layer="stitch", mask=NOMASK, limits=LIM, p0=(0, 0), p1=(0, 7), code=9, style="2x2")
    assert out2.S[0, :8].tolist() == [9, 9, 1, 1, 9, 9, 1, 1]
    out3, _ = draw_line(c, layer="stitch", mask=NOMASK, limits=LIM, p0=(0, 0), p1=(5, 5), code=9)
    assert [int(out3.S[i, i]) for i in range(6)] == [9] * 6
    with pytest.raises(CommandError):
        draw_line(c, layer="stitch", mask=NOMASK, limits=LIM, p0=(0, 0), p1=(9, 9), code=9)


# ---- BMP với mã tới 255

def test_bmp_8bit_keeps_indices_up_to_255():
    grid = np.arange(256).reshape(16, 16)
    palette = [(i, (i * 3) % 256, 255 - i) for i in range(256)]
    data = encode_bmp(grid, palette, bit_depth=8)
    info = read_bmp_info(data)
    assert info.bit_depth == 8 and info.width == 16 and info.height == 16
    px = np.frombuffer(data[info.pixel_offset :], dtype=np.uint8).reshape(16, 16)[::-1]  # bottom-up
    assert (px == grid).all()
    pal_start = 14 + 40
    for i in (0, 1, 127, 255):
        b, g, r = data[pal_start + 4 * i : pal_start + 4 * i + 3]
        assert (r, g, b) == palette[i]


def test_old_patterns_still_valid_under_new_limits():
    """Mẫu cũ chỉ dùng mã mũi 0–39: mọi lệnh vẫn chạy y nguyên."""
    c = canvas()
    c.S[:] = np.random.default_rng(1).integers(0, 40, c.S.shape)
    out, _ = repeat_pattern(c, layer="stitch", mask=NOMASK, limits=LIM, tile=[[1]], area=(0, 0, 0, 0), mode="force")
    assert out.S[0, 0] == 1 and (out.S[1:] == c.S[1:]).all()
