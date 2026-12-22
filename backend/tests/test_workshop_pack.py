"""engine.workshop_pack (P6): one command makes the workshop folder. No customer data."""
import json
from pathlib import Path

from engine import dat_io
from engine.dat_text import find_pieces
from engine.workshop_pack import build, main

from tests.test_dat_text import bed, drawing, rib

COLLAR = Path(__file__).parent / "fixtures" / "knitpaint_dat" / "g02_3_polo_collar_12g_8bit_idx1_kp.DAT"


def test_pack_for_one_file(tmp_path):
    src = tmp_path / "in" / "BO.DAT"
    src.parent.mkdir()
    src.write_bytes(drawing(bed(), rib()))
    out = tmp_path / "out"
    [r] = build([src], "AB", out, piece=2)
    assert r.ready and r.only_text_changed and r.check.ok
    d = out / r.folder
    names = {p.name for p in d.iterdir()}
    assert names == {f"BO-M02-PHU-{s}" for s in ("GOC.DAT", "KNITAI.DAT", "truoc.png", "sau.png", "bao-cao-so-o.md",
                                           "bao-cao-so-o.json", "bao-cao-kiem.txt", "bao-cao-kiem.json")}
    old = dat_io.read_dat((d / "BO-M02-PHU-GOC.DAT").read_bytes())
    assert len(find_pieces(old)) == 1  # one piece per file
    new = dat_io.read_dat((d / "BO-M02-PHU-KNITAI.DAT").read_bytes())
    assert (new.cells != dat_io.read_dat(src.read_bytes()).cells).any()
    rep = json.loads((d / "BO-M02-PHU-bao-cao-so-o.json").read_text(encoding="utf-8"))
    assert rep["diff"]["outside"] == 0 and "ĐẠT" in (d / "BO-M02-PHU-bao-cao-so-o.md").read_text(encoding="utf-8")
    assert json.loads((d / "BO-M02-PHU-bao-cao-kiem.json").read_text(encoding="utf-8"))["source"] == "BO.DAT"
    summary = (out / "TONG-KET.md").read_text(encoding="utf-8")
    assert "BO.DAT" in summary and "thử nghiệm, chưa dệt kiểm chứng" in summary
    assert not list(out.rglob("*.000"))


def test_folder_keeps_going_after_a_file_that_cannot_be_written(tmp_path):
    src = tmp_path / "in"
    src.mkdir()
    (src / "A.DAT").write_bytes(drawing(bed()))
    (src / "B.DAT").write_bytes(b"not a dat file")
    out = tmp_path / "out"
    results = build([src], "A", out)
    assert [bool(r.error) for r in results] == [False, True]
    assert results[0].ready and not results[1].ready
    assert "File không ghi được" in (out / "TONG-KET.md").read_text(encoding="utf-8")


def test_same_name_in_two_folders_does_not_overwrite(tmp_path):
    for sub in ("x", "y"):
        (tmp_path / sub).mkdir()
        (tmp_path / sub / "BO.DAT").write_bytes(drawing(bed()))
    results = build([tmp_path / "x", tmp_path / "y"], "A", tmp_path / "out")
    assert len({r.folder for r in results}) == 2


def test_cli_exit_codes(tmp_path, capsys):
    out = tmp_path / "out"
    assert main([str(COLLAR), "MẪU", "-o", str(out)]) in (0, 1)
    assert (out / "TONG-KET.md").exists()
    assert main([str(tmp_path / "none"), "A", "-o", str(out)]) in (1, 2)
    assert main([str(tmp_path), "A", "-o", str(out), "--gauge", "14G"]) == 2


def test_second_run_ignores_its_own_results_inside_the_input_folder(tmp_path):
    (tmp_path / "A.DAT").write_bytes(drawing(bed()))
    out = tmp_path / "_out"
    build([tmp_path], "AB", out)
    results = build([tmp_path], "AB", out)
    assert [Path(r.name).name for r in results] == ["A.DAT"]
    assert "A-KNITAI.DAT" in (out / "TONG-KET.md").read_text(encoding="utf-8")  # listed as skipped


def test_failed_run_does_not_leave_the_old_drawing_as_if_it_were_new(tmp_path):
    src = tmp_path / "A.DAT"
    src.write_bytes(drawing(bed()))
    out = tmp_path / "out"
    [first] = build([src], "AB", out)
    old = (out / first.folder / "A-KNITAI.DAT").read_bytes()
    [r] = build([src], "ABCDEFGHIJKLMN", out)
    assert "A-KNITAI.DAT.cu" in r.error and not (out / r.folder / "A-KNITAI.DAT").exists()
    assert (out / r.folder / "A-KNITAI.DAT.cu").read_bytes() == old


def test_forgotten_text_is_not_replaced_by_a_file_name(tmp_path, capsys):
    for name in ("A.DAT", "B.DAT"):
        (tmp_path / name).write_bytes(drawing(bed()))
    assert main([str(tmp_path / "A.DAT"), "B.DAT", "-o", str(tmp_path / "out")]) == 2
    assert "thiếu TEXT" in capsys.readouterr().err and not (tmp_path / "out").exists()


def test_summary_shows_the_warnings_of_the_text(tmp_path):
    src = tmp_path / "A.DAT"
    src.write_bytes(drawing(rib()))
    [r] = build([src], "AB", tmp_path / "out")
    summary = (tmp_path / "out" / "TONG-KET.md").read_text(encoding="utf-8")
    assert r.text.report["warnings"] and all(w in summary for w in r.text.report["warnings"])
