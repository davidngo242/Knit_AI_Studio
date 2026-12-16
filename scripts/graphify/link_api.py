#!/usr/bin/env python3
"""Link the frontend's API calls to the FastAPI handlers in graphify-out/graph.json.

Graphify reads each language on its own, so it sees no link between a frontend call such as
`req("/api/commands/plan", { method: "POST" })` and the Python handler behind that route. This
script adds them after every `graphify update` (scripts/graphify/gfy.sh runs it):

- one node per route, labelled like "POST /api/commands/plan", tied to its handler;
- a `calls` edge (context "http") from the frontend function that makes the request to the handler,
  so `graphify callers <handler>`, `graphify path` and `graphify query` cross from UI to engine.

Everything it adds carries `_origin: "knitai-api"` and is replaced on each run, so it is safe to
run any number of times. Standard library only; prints one summary line, or nothing with --quiet.
"""
from __future__ import annotations

import ast
import json
import os
import re
import sys
import tempfile
from pathlib import Path

ORIGIN = "knitai-api"
METHODS = ("get", "post", "put", "patch", "delete")
FRONT_EXT = (".ts", ".tsx")
# "/api/..." in a string or template literal, optionally after ${API_URL}.
LITERAL = re.compile(r"""(["'`])(?:\$\{API_URL\})?(/api(?:/[^"'`\s?#]*)?)[^"'`]*\1""")
TOP_DECL = re.compile(r"^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s*\*?\s*(\w+)|(?:const|let)\s+(\w+)\s*[=:])")
METHOD = re.compile(r"""method\s*:\s*["'](\w+)["']""")


# ---------------------------------------------------------------- backend
def _const_str(node: ast.AST | None) -> str | None:
    return node.value if isinstance(node, ast.Constant) and isinstance(node.value, str) else None


def backend_routes(root: Path) -> list[dict]:
    """Every @router.<verb>/@app.<verb> handler under backend/app, with its full path."""
    routes = []
    for py in sorted((root / "backend" / "app").rglob("*.py")):
        try:
            tree = ast.parse(py.read_text(encoding="utf-8"))
        except (SyntaxError, UnicodeDecodeError):
            continue
        prefixes: dict[str, str] = {}
        for node in tree.body:
            if isinstance(node, ast.Assign) and isinstance(node.value, ast.Call):
                fn = node.value.func
                name = fn.id if isinstance(fn, ast.Name) else getattr(fn, "attr", "")
                if name in ("APIRouter", "FastAPI"):
                    prefix = ""
                    for kw in node.value.keywords:
                        if kw.arg == "prefix":
                            prefix = _const_str(kw.value) or ""
                    for t in node.targets:
                        if isinstance(t, ast.Name):
                            prefixes[t.id] = prefix
        for node in ast.walk(tree):
            if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                continue
            for dec in node.decorator_list:
                if not (isinstance(dec, ast.Call) and isinstance(dec.func, ast.Attribute)):
                    continue
                owner = dec.func.value
                if not (isinstance(owner, ast.Name) and owner.id in prefixes and dec.func.attr in METHODS):
                    continue
                sub = _const_str(dec.args[0]) if dec.args else ""
                if sub is None:
                    continue
                routes.append({
                    "method": dec.func.attr.upper(),
                    "path": prefixes[owner.id] + sub,
                    "handler": node.name,
                    "file": py.relative_to(root).as_posix(),
                    "line": node.lineno,
                })
    return routes


# ---------------------------------------------------------------- frontend
def frontend_calls(root: Path) -> list[dict]:
    """Each "/api/..." literal in frontend/src, with its enclosing top-level function and method."""
    calls = []
    src = root / "frontend" / "src"
    if not src.is_dir():
        return calls
    for f in sorted(p for p in src.rglob("*") if p.suffix in FRONT_EXT and p.is_file()):
        lines = f.read_text(encoding="utf-8").splitlines()
        decl_at = []  # (line index, name) of top-level declarations
        for i, line in enumerate(lines):
            m = TOP_DECL.match(line)
            if m:
                decl_at.append((i, m.group(1) or m.group(2)))
        for i, line in enumerate(lines):
            for m in LITERAL.finditer(line):
                owner = [d for d in decl_at if d[0] <= i]
                if not owner:
                    continue
                start, name = owner[-1]
                nxt = [d[0] for d in decl_at if d[0] > i]
                end = nxt[0] if nxt else len(lines)
                # The method belongs to this request: look from the literal up to the next
                # "/api" literal or the next top-level declaration.
                chunk = "\n".join(lines[i:end])[m.end():]
                nxt_lit = LITERAL.search(chunk)
                mm = METHOD.search(chunk[: nxt_lit.start()] if nxt_lit else chunk)
                if mm is None:  # `const init = { method: "DELETE" }` written before the call
                    before = "\n".join(lines[start:i] + [line[: m.start()]])
                    found = [] if LITERAL.search(before) else METHOD.findall(before)
                    mm = re.match(r"(\w+)", found[-1]) if found else None
                calls.append({
                    "function": name,
                    "method": (mm.group(1).upper() if mm else "GET"),
                    "path": m.group(2),
                    "file": f.relative_to(root).as_posix(),
                    "line": i + 1,
                })
    return calls


def _segments(path: str, backend: bool) -> list[str | None]:
    """Split a route into segments; None marks a parameter ({pid} or ${...})."""
    out: list[str | None] = []
    for seg in path.strip("/").split("/"):
        if not seg:
            continue
        if (backend and seg.startswith("{")) or (not backend and "${" in seg):
            out.append(None)
        else:
            out.append(seg)
    return out


def match_route(call: dict, routes: list[dict]) -> dict | None:
    """Best route for a call: same method, same segment count, most literal segments in common."""
    want = _segments(call["path"], backend=False)
    best, best_score = None, -1
    for r in routes:
        if r["method"] != call["method"]:
            continue
        have = _segments(r["path"], backend=True)
        if len(have) != len(want):
            continue
        score = 0
        for a, b in zip(want, have):
            if a is not None and b is not None:
                if a != b:
                    break
                score += 2
            elif b is None:
                score += 0
            else:
                break  # frontend parameter where the route has a fixed word
        else:
            if score > best_score:
                best, best_score = r, score
    return best


# ---------------------------------------------------------------- graph
def _find_node(nodes_by_file: dict, file: str, name: str) -> dict | None:
    for n in nodes_by_file.get(file, ()):
        if n.get("label") in (name + "()", name):
            return n
    return None


def link(graph: dict, routes: list[dict], calls: list[dict]) -> tuple[int, int, list[dict]]:
    """Add route nodes and UI -> handler edges to graph (in place). Returns (routes, edges, unmatched)."""
    graph["nodes"] = [n for n in graph["nodes"] if n.get("_origin") != ORIGIN]
    key = "links" if "links" in graph else "edges"
    graph[key] = [e for e in graph[key] if e.get("_origin") != ORIGIN]

    by_file: dict[str, list[dict]] = {}
    for n in graph["nodes"]:
        by_file.setdefault(n.get("source_file") or "", []).append(n)

    added_routes: dict[tuple, str] = {}
    n_edges = 0
    unmatched = []
    seen_edges = set()

    def edge(src, tgt, relation, file, line, context=None):
        e = {"source": src, "target": tgt, "relation": relation, "_origin": ORIGIN,
             "confidence": "EXTRACTED", "confidence_score": 1.0, "source_file": file,
             "source_location": f"L{line}", "weight": 1.0}
        if context:
            e["context"] = context
        graph[key].append(e)

    for r in routes:
        h = _find_node(by_file, r["file"], r["handler"])
        if h is None:
            continue
        rid = "api_route_" + re.sub(r"[^a-z0-9]+", "_", f"{r['method']} {r['path']}".lower()).strip("_")
        graph["nodes"].append({
            "id": rid, "label": f"{r['method']} {r['path']}", "norm_label": f"{r['method']} {r['path']}".lower(),
            "file_type": "code", "source_file": r["file"], "source_location": f"L{r['line']}",
            "community": h.get("community"), "community_name": h.get("community_name"),
            "_origin": ORIGIN, "metadata": {"kind": "http_route", "handler": r["handler"]},
        })
        edge(rid, h["id"], "references", r["file"], r["line"])
        added_routes[(r["method"], r["path"])] = rid

    for c in calls:
        r = match_route(c, routes)
        src = _find_node(by_file, c["file"], c["function"])
        if r is None or src is None:
            unmatched.append(c)
            continue
        h = _find_node(by_file, r["file"], r["handler"])
        if h is None:
            unmatched.append(c)
            continue
        k = (src["id"], h["id"])
        if k in seen_edges:
            continue
        seen_edges.add(k)
        edge(src["id"], h["id"], "calls", c["file"], c["line"], context="http")
        rid = added_routes.get((r["method"], r["path"]))
        if rid:
            edge(src["id"], rid, "references", c["file"], c["line"], context="http")
        n_edges += 1
    return len(added_routes), n_edges, unmatched


def main(argv: list[str]) -> int:
    quiet = "--quiet" in argv
    args = [a for a in argv if not a.startswith("--")]
    root = Path(args[0]).resolve() if args else Path.cwd()
    gpath = root / "graphify-out" / "graph.json"
    if not gpath.is_file():
        return 0
    graph = json.loads(gpath.read_text(encoding="utf-8"))
    n_routes, n_edges, unmatched = link(graph, backend_routes(root), frontend_calls(root))
    fd, tmp = tempfile.mkstemp(dir=gpath.parent, prefix=".graph.", suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        json.dump(graph, fh, ensure_ascii=False)
    os.replace(tmp, gpath)
    if not quiet:
        print(f"link_api: {n_routes} routes, {n_edges} UI->handler links, {len(unmatched)} calls unmatched")
        if "--verbose" in argv:
            for c in unmatched:
                print(f"  unmatched {c['method']} {c['path']}  ({c['file']}:{c['line']} {c['function']})")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
