"""scripts/graphify/link_api.py: link frontend API calls to FastAPI handlers in graph.json."""
import importlib.util
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
_spec = importlib.util.spec_from_file_location("link_api", ROOT / "scripts" / "graphify" / "link_api.py")
link_api = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(link_api)

ROUTER = '''from fastapi import APIRouter
router = APIRouter(prefix="/api/library", tags=["library"])

@router.get("")
def list_patterns() -> list: ...

@router.get("/tags")
def list_tags() -> list: ...

@router.get("/{pid}")
def get_pattern(pid: str) -> dict: ...

@router.delete("/{pid}", status_code=204)
def delete_pattern(pid: str): ...
'''

API_TS = '''export async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init);
  return res.json();
}
export const listPatterns = () => req<P[]>("/api/library");
export const listTags = () => req<T[]>(`/api/library/tags?gauge=${g}`);
export const getPattern = (id: string) => req<P>(`/api/library/${encodeURIComponent(id)}`);
export async function removePattern(id: string): Promise<void> {
  const init: RequestInit = { method: "DELETE" };
  await fetch(`${API_URL}/api/library/${id}`, init);
}
export const missing = () => req<X>("/api/nowhere", { method: "POST" });
'''


def _repo(tmp_path):
    (tmp_path / "backend" / "app" / "api").mkdir(parents=True)
    (tmp_path / "backend" / "app" / "api" / "library.py").write_text(ROUTER, encoding="utf-8")
    (tmp_path / "frontend" / "src" / "lib").mkdir(parents=True)
    (tmp_path / "frontend" / "src" / "lib" / "api.ts").write_text(API_TS, encoding="utf-8")
    nodes = [
        {"id": f"py_{n}", "label": f"{n}()", "source_file": "backend/app/api/library.py", "community": 1}
        for n in ("list_patterns", "list_tags", "get_pattern", "delete_pattern")
    ] + [
        {"id": f"ts_{n}", "label": f"{n}()", "source_file": "frontend/src/lib/api.ts", "community": 2}
        for n in ("req", "listPatterns", "listTags", "getPattern", "removePattern", "missing")
    ]
    out = tmp_path / "graphify-out"
    out.mkdir()
    (out / "graph.json").write_text(json.dumps({"directed": False, "nodes": nodes, "links": []}), encoding="utf-8")
    return out / "graph.json"


def _calls(g):
    return {(e["source"], e["target"]) for e in g["links"] if e["relation"] == "calls"}


def test_routes_read_prefix_and_methods(tmp_path):
    _repo(tmp_path)
    routes = {(r["method"], r["path"]): r["handler"] for r in link_api.backend_routes(tmp_path)}
    assert routes == {
        ("GET", "/api/library"): "list_patterns",
        ("GET", "/api/library/tags"): "list_tags",
        ("GET", "/api/library/{pid}"): "get_pattern",
        ("DELETE", "/api/library/{pid}"): "delete_pattern",
    }


def test_frontend_calls_link_to_the_right_handler(tmp_path):
    gpath = _repo(tmp_path)
    assert link_api.main([str(tmp_path), "--quiet"]) == 0
    g = json.loads(gpath.read_text(encoding="utf-8"))
    assert _calls(g) == {
        ("ts_listPatterns", "py_list_patterns"),
        ("ts_listTags", "py_list_tags"),            # literal segment beats {pid}, query string ignored
        ("ts_getPattern", "py_get_pattern"),
        ("ts_removePattern", "py_delete_pattern"),  # method written before the fetch
    }
    labels = {n["label"] for n in g["nodes"] if n.get("_origin") == link_api.ORIGIN}
    assert "DELETE /api/library/{pid}" in labels and len(labels) == 4


def test_running_twice_does_not_duplicate(tmp_path):
    gpath = _repo(tmp_path)
    link_api.main([str(tmp_path), "--quiet"])
    first = json.loads(gpath.read_text(encoding="utf-8"))
    link_api.main([str(tmp_path), "--quiet"])
    second = json.loads(gpath.read_text(encoding="utf-8"))
    assert len(first["nodes"]) == len(second["nodes"]) and len(first["links"]) == len(second["links"])


def test_no_graph_is_a_no_op(tmp_path):
    assert link_api.main([str(tmp_path)]) == 0
    assert not (tmp_path / "graphify-out").exists()


def test_every_real_frontend_api_call_matches_a_backend_route():
    routes = link_api.backend_routes(ROOT)
    calls = link_api.frontend_calls(ROOT)
    assert len(routes) >= 40
    unmatched = [c for c in calls if link_api.match_route(c, routes) is None]
    assert unmatched == [], unmatched
