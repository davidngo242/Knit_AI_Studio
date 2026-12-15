import os

import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


@pytest.mark.skipif("KNITAI_CORS_ORIGINS" in os.environ, reason="default CORS origins overridden by env")
@pytest.mark.parametrize("origin", ["http://localhost:3000", "http://127.0.0.1:3000"])
def test_default_cors_allows_local_frontend(origin):
    r = client.get("/api/health", headers={"Origin": origin})
    assert r.status_code == 200
    assert r.headers.get("access-control-allow-origin") == origin

    pre = client.options("/api/machines", headers={"Origin": origin, "Access-Control-Request-Method": "GET"})
    assert pre.status_code == 200
    assert pre.headers.get("access-control-allow-origin") == origin


@pytest.mark.skipif("KNITAI_CORS_ORIGINS" in os.environ, reason="default CORS origins overridden by env")
def test_default_cors_rejects_other_origin():
    r = client.get("/api/health", headers={"Origin": "http://evil.example"})
    assert r.headers.get("access-control-allow-origin") is None
