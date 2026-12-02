from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_list_machines():
    r = client.get("/api/machines")
    assert r.status_code == 200
    data = r.json()
    assert [m["id"] for m in data] == ["7G", "12G"]
    assert all(m["pending"] for m in data)
    assert all(m["aspect_ratio"] > 0 for m in data)


def test_get_machine_404():
    assert client.get("/api/machines/5G").status_code == 404
