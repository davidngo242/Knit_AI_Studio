"""engine.dat_split and /api/dat/split: one .DAT file per piece. Drawings are built here, no customer data."""
import io
import zipfile

import numpy as np
import pytest
from app.main import app
from engine import dat_check, dat_io, dat_split, workshop_pack
from engine.dat_split import DatSplitError, plan_split, single_piece, split_files
from engine.dat_text import find_pieces, write_text
from fastapi.testclient import TestClient

from tests.test_dat_text import RGB, bed, drawing, frame, rib

LIMITS = dat_check.load_limits("12G")
client = TestClient(app)


def sheet(package=False, blocks=True):
    """Two pieces side by side, each with a width row and a side mark, and a base pattern block."""
    cells = np.zeros((140, 520), dtype=np.int64)
    one, two = bed(), rib()
    if package:
        two[10:20, 10:40] = 201
    for x, b in ((60, one), (330, two)):
        frame(cells, x, 20, b)
        cells[18, x - 1:x + b.shape[1]] = 1       # width row, two rows above the frame
        cells[30, x + b.shape[1] + 41] = 1        # mark right of R20
    if blocks:
        cells[110:116, 100:110] = 201 if package else 5
    return dat_io.write_dat(dat_io.new_dat(cells, RGB))


def dats(data, **kw):
    return {n: dat_io.read_dat(b) for n, b in split_files(data, "BO", LIMITS, **kw) if n.endswith(".DAT")}


def test_every_file_holds_one_piece_with_its_option_line_and_marks():
    data = sheet()
    src = dat_io.read_dat(data)
    out = dats(data)
    assert len(out) == 2
    for img, piece in zip(out.values(), find_pieces(src)):
        assert (img.header, img.palette, img.compressed) == (src.header, src.palette, src.compressed)
        (got,) = find_pieces(img)
        assert (got.x, got.y, got.width, got.height) == (piece.x, piece.y, piece.width, piece.height)
        box = np.s_[piece.y - 2:piece.y + piece.height, piece.x - 40:piece.x + piece.width + 42]
        assert np.array_equal(img.cells[box], src.cells[box])
        rest = img.cells.copy()
        rest[box] = 0
        assert not rest.any()


def test_base_patterns_stay_with_undeveloped_pieces_only():
    files = dats(sheet(package=True))
    dev = [n for n in files if n.startswith("chua-Dev/")]
    assert len(dev) == 1 and "-M02-" in dev[0]
    for name, img in files.items():
        assert bool(img.cells[110:116, 100:110].any()) == (name in dev)
        assert len(find_pieces(img)) == 1
    part = plan_split(dat_io.read_dat(sheet(package=True, blocks=False))).part(2)
    assert part.package_codes == part.missing_patterns == [201]


def test_cells_left_out_of_every_file_are_reported():
    text = dict(split_files(sheet(), "BO", LIMITS))["TONG-KET.md"].decode()
    assert "60 ô ngoài mọi mảnh" in text


def test_drawing_with_one_piece_is_not_changed():
    data = drawing(bed())
    assert [b for n, b in split_files(data, "BO", LIMITS) if n.endswith(".DAT")] == [data]
    one = single_piece(data, data, 1, "BO")
    assert (one.source, one.stem, one.dropped) == (data, "BO", 0)


def test_damaged_option_line_is_refused():
    img = dat_io.read_dat(sheet())
    img.cells[50, 60 - 30] = 99  # a broken label in the middle of piece 1 would cut it in two
    with pytest.raises(DatSplitError, match="Option Line hỏng"):
        plan_split(img)


def test_text_goes_out_with_its_own_piece_only(tmp_path):
    data = sheet()
    res = write_text(data, "KIM", piece=2, panel=True)
    one = single_piece(data, res.data, 2, "BO")
    a, b = dat_io.read_dat(one.source), dat_io.read_dat(one.edited)
    assert one.dropped == 1 and "-M02-" in one.stem
    assert int((a.cells != b.cells).sum()) == res.report["diff"]["changed"]
    assert len(find_pieces(b)) == 1

    src = tmp_path / "BO.DAT"
    src.write_bytes(data)
    (r,) = workshop_pack.build([src], "KIM", tmp_path / "out", piece=2, panel=True)
    assert r.ready and r.dropped == 1
    written = sorted((tmp_path / "out" / r.folder).glob("*.DAT"))
    assert [len(find_pieces(dat_io.read_dat(p.read_bytes()))) for p in written] == [1, 1]


def test_api_split():
    r = client.post("/api/dat/split", files={"file": ("Cổ áo.DAT", sheet())})
    assert r.status_code == 200 and r.headers["x-package-name"] == "Co_ao-tung-manh.zip"
    with zipfile.ZipFile(io.BytesIO(r.content)) as z:
        names = z.namelist()
    assert sum(n.endswith(".DAT") for n in names) == 2 and {"TONG-KET.md", "tong-quan.png"} <= set(names)
    assert client.post("/api/dat/split", files={"file": ("a.DAT", b"rac")}).status_code == 422


def test_cli_refuses_a_folder_with_files(tmp_path, capsys):
    src, out = tmp_path / "BO.DAT", tmp_path / "out"
    src.write_bytes(sheet())
    assert dat_split.main([str(src), "-o", str(out), "--piece", "1"]) == 0
    assert len(list(out.rglob("*.DAT"))) == 1
    assert dat_split.main([str(src), "-o", str(out)]) == 2
    assert "đã có file" in capsys.readouterr().err
