"""Thư viện lưới thô (/api/library): một góc nhìn trên cùng kho mẫu local-first của app.db.

Mỗi mẫu lưới là một thư mục mẫu như mẫu của app, với ``kind = "grid"`` và ``data = {grid, palette,
parent_id}``. Không có bảng hay file DB riêng: chỉ mục SQLite và thư mục thư viện dùng chung với
/api/projects. Lọc theo thẻ và tên chạy trên chỉ mục (thẻ nằm sẵn trong dòng chỉ mục, không truy vấn
thêm cho từng mẫu).
"""

from __future__ import annotations

from datetime import datetime, timezone

import numpy as np

from app import db
from engine.preview import render_png

KIND = "grid"
THUMB_MAX_SIDE = 160


def make_thumbnail(grid: np.ndarray, palette: list[str]) -> bytes:
    return render_png(grid, palette, THUMB_MAX_SIDE)


def _thumb_url(grid: np.ndarray, palette: list[str]) -> str:
    import base64

    return db.PNG_PREFIX + base64.b64encode(make_thumbnail(grid, palette)).decode("ascii")


def _norm_tags(tags: list[str]) -> list[str]:
    return sorted({t.strip().lower() for t in tags if t and t.strip()})


def _iso(ts: float) -> str:
    return datetime.fromtimestamp(ts, timezone.utc).isoformat(timespec="seconds")


def _view(rec: dict, with_grid: bool) -> dict:
    data = rec.get("data") or {}
    d = {
        "id": rec["id"], "name": rec["name"], "gauge": rec["gauge"],
        "rows": rec["rows"], "needles": rec["needles"],
        "palette": data.get("palette", rec.get("palette", [])),
        "tags": list(rec.get("tags") or []),
        "parent_id": data.get("parent_id", rec.get("parent_id")),
        "created_at": _iso(rec["created"]), "updated_at": _iso(rec["updated"]),
        "thumbnail_url": f"/api/library/{rec['id']}/thumbnail",
    }
    if with_grid:
        d["grid"] = data.get("grid", [])
    return d


def _get_full(pid: str) -> dict | None:
    rec = db.get_project(pid)
    return rec if rec and rec.get("kind") == KIND else None


def create(name: str, gauge: str, grid: list[list[int]], palette: list[str],
           tags: list[str], parent_id: str | None = None) -> dict:
    arr = np.array(grid, dtype=int)
    rec = db.create_project({
        "kind": KIND, "name": name, "customer": "", "gauge": gauge, "piece": "",
        "wcm": 0.0, "hcm": 0.0, "rows": int(arr.shape[0]), "needles": int(arr.shape[1]),
        "status": "Nháp", "tags": _norm_tags(tags), "origin": "",
        "thumb": _thumb_url(arr, palette),
        "data": {"grid": arr.tolist(), "palette": palette, "parent_id": parent_id},
    })
    return _view(rec, True)


def get(pid: str) -> dict | None:
    rec = _get_full(pid)
    return _view(rec, True) if rec else None


def get_thumbnail(pid: str) -> bytes | None:
    if _get_full(pid) is None:
        return None
    folder = db.project_folder(pid)
    p = folder / db.THUMB_FILE if folder else None
    if p is not None and p.exists():
        return p.read_bytes()
    rec = _get_full(pid)
    return make_thumbnail(np.array(rec["data"]["grid"]), rec["data"]["palette"]) if rec else None


def list_patterns(gauge: str | None = None, tags: list[str] | None = None,
                  q: str | None = None, limit: int = 100, offset: int = 0) -> list[dict]:
    """Lọc theo cỡ kim, thẻ (phải có đủ mọi thẻ) và chuỗi con của tên. Không trả lưới."""
    wanted = set(_norm_tags(tags or []))
    needle = (q or "").lower()
    out = []
    for r in db.index_rows(KIND):
        if gauge and r["gauge"] != gauge:
            continue
        if needle and needle not in r["name"].lower():
            continue
        if not wanted <= set(r["tags"]):
            continue
        out.append(r)
    page = out[offset:offset + limit]
    # palette và parent_id nằm trong file mẫu: chỉ đọc cho trang đang trả về
    result = []
    for r in page:
        rec = db.get_project(r["id"])
        if rec:
            result.append(_view(rec, False))
    return result


def update(pid: str, *, name: str | None = None, gauge: str | None = None,
           grid: list[list[int]] | None = None, palette: list[str] | None = None,
           tags: list[str] | None = None) -> dict | None:
    rec = _get_full(pid)
    if rec is None:
        return None
    data = dict(rec["data"])
    new_grid = grid if grid is not None else data["grid"]
    new_pal = palette if palette is not None else data["palette"]
    arr = np.array(new_grid, dtype=int)
    if arr.size == 0 or arr.min() < 0 or arr.max() >= len(new_pal):
        raise ValueError("Chỉ số màu trong lưới phải nằm trong bảng màu")
    data.update(grid=arr.tolist(), palette=new_pal)
    fields: dict = {"data": data, "rows": int(arr.shape[0]), "needles": int(arr.shape[1]),
                    "thumb": _thumb_url(arr, new_pal)}
    if name is not None:
        fields["name"] = name
    if gauge is not None:
        fields["gauge"] = gauge
    if tags is not None:
        fields["tags"] = _norm_tags(tags)
    out = db.update_project(pid, fields)
    return _view(out, True) if out else None


def delete(pid: str) -> bool:
    return _get_full(pid) is not None and db.delete_project(pid)


def duplicate(pid: str, name: str | None = None) -> dict | None:
    src = get(pid)
    if src is None:
        return None
    return create(name or f"{src['name']} (bản sao)", src["gauge"], src["grid"],
                  src["palette"], src["tags"], parent_id=pid)


def all_tags(gauge: str | None = None) -> list[dict]:
    counts: dict[str, int] = {}
    for r in db.index_rows(KIND):
        if gauge and r["gauge"] != gauge:
            continue
        for t in r["tags"]:
            counts[t] = counts.get(t, 0) + 1
    return [{"tag": t, "count": n} for t, n in sorted(counts.items(), key=lambda x: (-x[1], x[0]))]
