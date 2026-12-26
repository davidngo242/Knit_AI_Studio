"""Số đo thật của mảnh đã dệt: tính mật độ, nhớ trong thư viện, chặn số gõ nhầm, không đè file hỏng."""

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import app

ROW = {"name": "Bo cổ", "gauge": "12G", "knit": "rib", "state": "washed", "needles": 188, "rows": 54, "width_cm": 32, "height_cm": 8}
URL = "/api/settings/measured"


@pytest.fixture
def client():
    return TestClient(app)


def test_add_list_forget(client):
    assert client.get(URL).json() == []
    one = client.post(URL, json=ROW).json()[0]
    assert (one["wales"], one["courses"]) == (58.75, 67.5)
    rows = client.post(URL, json={**ROW, "width_cm": 40}).json()
    assert [r["width_cm"] for r in rows] == [40, 32]
    left = client.post(URL + "/forget", json={"id": rows[0]["id"]}).json()
    assert left == [one] == client.get(URL).json()


def test_bad_numbers_are_refused(client):
    for bad in ({"width_cm": 0}, {"width_cm": 320}, {"height_cm": "8"}, {"needles": None}, {"knit": "x"}, {"gauge": "14G"}, {"state": ""}):
        assert client.post(URL, json={**ROW, **bad}).status_code == 400, bad
    assert client.get(URL).json() == []


def test_unreadable_file_is_kept(client):
    path = db.library_dir() / "real-measures.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("{hỏng", encoding="utf-8")
    try:
        assert client.post(URL, json=ROW).status_code == 400
        assert path.read_text(encoding="utf-8") == "{hỏng"
    finally:
        path.unlink()
