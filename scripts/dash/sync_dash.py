"""Build Dash Knit data files from the repo and GitHub, without an LLM.

Dash Knit (claude.ai artifact) reads data/*.json. This script rebuilds them:
  - 9 snapshot files from main: issues, work, milestones, spec_status, uat,
    spec_history, agtasks (from docs/), prs, branches (from GitHub);
  - pm.json: takes the current copy from the page (--pm) and only moves task
    status forward where the repo shows evidence (merged PR, card "Xong",
    AG issue fixed). Every other field of pm.json is kept as is.

Usage (from the repo root):
  python scripts/dash/sync_dash.py --fetch --pm .dash/in/pm.json --prev .dash/in
  python scripts/dash/sync_dash.py --dry-run --prev .dash/in   # show changes, write nothing

Output goes to .dash/out/data/*.json plus .dash/out/publish.json, the file list
to hand to the artifact publish call. See scripts/dash/README.md.
"""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

SLUG = "davidngo242/knit_ai_studio"
SCRIPT = "scripts/dash/sync_dash.py"
SNAPSHOT_FILES = ("issues", "work", "milestones", "spec_status", "uat", "spec_history",
                  "agtasks", "prs", "branches")
ISSUES_PATH = "docs/test-log/ISSUES.md"
SPEC_PATH = "docs/spec-knit-ai-design.html"
CARD_INDEXES = ("docs/tasks/agent/README.md", "docs/tasks/ui/README.md")

# Task status order on the page (kd2.js TS). The script only moves a task forward.
SHOW_MERGED = 10  # merged PRs listed on the page; derive_pm looks back further
TASK_RANK = {"Cần làm": 0, "Đang làm": 1, "Chờ duyệt": 2, "Hoàn thành": 3, "Đã hủy": 3}


# ---------------------------------------------------------------- text helpers

def plain(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)
    return html.unescape(s).replace("`", "").strip()


def md_rows(text: str) -> list[list[str]]:
    """Cells of every markdown table row, header rows dropped per table."""
    rows, header_seen = [], False
    for line in text.splitlines():
        if not line.startswith("|"):
            header_seen = False
            continue
        if re.match(r"^\|\s*:?-", line):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if not header_seen:
            header_seen = True  # first row of each table is its header
            continue
        rows.append(cells)
    return rows


def trs(html_: str) -> list[list[str]]:
    out = []
    for tr in re.findall(r"<tr>(.*?)</tr>", html_, re.S):
        tds = [plain(t) for t in re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)]
        if tds:
            out.append(tds)
    return out


def ddmm(iso: str) -> str:
    try:
        t = datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(
            timezone.utc).timestamp() + 7 * 3600
        return datetime.fromtimestamp(t, timezone.utc).strftime("%d/%m")
    except ValueError:
        return ""


# ---------------------------------------------------------------- repo access

class Repo:
    def __init__(self, path: Path, ref: str):
        self.path, self.ref = path, ref

    def _git(self, *args: str) -> str:
        return subprocess.run(["git", "-C", str(self.path), *args], capture_output=True,
                              text=True, encoding="utf-8", check=True).stdout

    def show(self, rel: str) -> str:
        return self._git("show", f"{self.ref}:{rel}")

    def head(self) -> str:
        return self._git("rev-parse", "--short", self.ref).strip()

    def changed_at(self, rel: str) -> str:
        """ISO time of the last commit on ref that touched rel ('' if none)."""
        try:
            return self._git("log", "-1", "--format=%cI", self.ref, "--", rel).strip()
        except subprocess.CalledProcessError:
            return ""


class GitHubUnavailable(RuntimeError):
    pass


def github_get(path: str):
    """GET a GitHub REST path: gh CLI first, then plain HTTPS (GH_TOKEN/GITHUB_TOKEN optional)."""
    if shutil.which("gh"):
        r = subprocess.run(["gh", "api", path], capture_output=True, text=True, encoding="utf-8")
        if r.returncode == 0:
            return json.loads(r.stdout)
    req = urllib.request.Request(f"https://api.github.com/{path}",
                                 headers={"Accept": "application/vnd.github+json",
                                          "User-Agent": "knitai-sync-dash"})
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, ValueError) as e:
        raise GitHubUnavailable(f"{path}: {e}") from e


# ---------------------------------------------------------------- parsers (pure)

ISSUE_FIELDS = [("Ngày giờ", "when"), ("Loại", None), ("Mức độ", None), ("Vị trí", "where"),
                ("Cách tái hiện", "repro"), ("Thực tế / Mong đợi", "actual"),
                ("Bằng chứng", "evidence"), ("Gợi ý giải pháp", "fix"), ("Trạng thái", None)]


def parse_issues(text: str) -> list[dict]:
    issues = []
    for c in md_rows(text):
        if len(c) < 5 or not c[0].startswith("AG-"):
            continue
        st = plain(c[3])
        done = st.startswith("Đã sửa") or st.startswith("Không làm")
        group = ("Xong" if done else "Chờ G0/xưởng" if "Chờ G0" in st else
                 "Sửa một phần" if "một phần" in st else
                 "Cần David chọn" if "David" in st else "Còn mở")
        issues.append({"id": c[0], "type": plain(c[1]), "severity": plain(c[2]), "status": st,
                       "group": group, "open": not done, "title": plain(c[4])})
    detail = {}
    for blk in re.split(r"^### ", text, flags=re.M)[1:]:
        code = blk.split(" ", 1)[0].strip()
        d, key = {}, None
        for line in blk.splitlines()[1:]:
            m = re.match(r"^- ([^:]+?)(?: \([^)]*\))?(?:, máy \([^)]*\))?: ?(.*)$", line)
            hit = None
            if m:
                for label, k in ISSUE_FIELDS:
                    if m.group(1).startswith(label):
                        hit = (k, m.group(2))
                        break
            if hit:
                key = hit[0]
                if key:
                    d[key] = hit[1]
            elif key and line.strip():
                d[key] = (d.get(key, "") + "\n" + line.rstrip()).strip()
        detail[code] = {k: plain(v)[:1500] for k, v in d.items()}
    for r in issues:
        r.update({k: detail.get(r["id"], {}).get(k, "")
                  for k in ("when", "where", "repro", "actual", "evidence", "fix")})
    return issues


def _between(spec: str, start_id: str, end_id: str) -> str:
    a = spec.index(f'id="{start_id}"')
    return spec[a:spec.index(f'id="{end_id}"', a)]


def _tbody(spec: str, sec_id: str) -> str:
    a = spec.index(f'id="{sec_id}"')
    return spec[a:spec.index("</tbody>", a)]


def parse_spec(spec: str) -> dict:
    """Spec sections the dashboard shows: B1, B2, B3, B4, P3, P4."""
    ver = re.search(r"Bản <b>([\d.]+)</b> · cập nhật <b>([^<]+)</b>", spec)
    work = []  # trs() keeps only rows with <td>, so <th> header rows drop out
    for sec in ("b2", "b3"):
        for tds in trs(_tbody(spec, sec)):
            if sec == "b2" and len(tds) >= 5:
                work.append({"section": "Đang làm (B2)", "updated": tds[0], "kind": tds[1],
                             "item": tds[2], "who": tds[3], "status": tds[4]})
            elif sec == "b3" and len(tds) >= 4:
                work.append({"section": "Chờ xưởng (B3)", "updated": "", "kind": tds[1],
                             "item": tds[0], "who": tds[2], "status": tds[3]})
    miles = []
    for tds in trs(_tbody(spec, "b4")):
        if len(tds) >= 6:
            m = re.search(r"pytest -q (\d+) pass", tds[3])
            miles.append({"version": tds[0], "when": tds[2], "content": tds[3][:900],
                          "kind": tds[1], "evidence": tds[4], "status": tds[5],
                          "pytest_pass": int(m.group(1)) if m else None})
    b1, stat = _between(spec, "b1", "b2"), []
    for col, label in (("ok", "Đã xong"), ("wait", "Việc còn mở"), ("risk", "Rủi ro")):
        m = re.search(r'<div class="tricol ' + col + r'">(.*?)</div>', b1, re.S)
        for i, li in enumerate(re.findall(r"<li>(.*?)</li>", m.group(1) if m else "", re.S)):
            stat.append({"id": f"{col}{i + 1}", "col": label, "order": i + 1, "item": plain(li)})
    uat = [{"id": t[0], "scenario": t[1], "input": t[2], "criteria": t[3], "result": t[4]}
           for t in trs(_between(spec, "p3", "p4")) if len(t) >= 5]
    hist = []
    for t in trs(_between(spec, "p4", "p5")):
        if len(t) >= 3:
            hist.append({"version": re.sub(r"\s*Mới .*$", "", t[0]).strip(), "when": t[1],
                         "change": t[2][:900]})
    version = f"bản {ver.group(1)}, {ver.group(2)}" if ver else ""
    return {"version": version, "work": work, "milestones": miles, "spec_status": stat,
            "uat": uat, "spec_history": hist}


def parse_cards(index_path: str, text: str) -> list[dict]:
    """Rows of an Antigravity card index; 'file' is the card path relative to the repo."""
    cards, is_agent = [], "/agent/" in index_path
    base = PurePosixPath(index_path).parent
    for c in md_rows(text):
        if len(c) < 3 or not c[0].startswith("["):
            continue
        link = re.search(r"\]\(([^)]+)\)", c[0])
        file = ""
        if link:
            parts = []
            for p in (base / link.group(1)).parts:
                if p == "..":
                    parts.pop()
                elif p != ".":
                    parts.append(p)
            file = "/".join(parts)
        cards.append({"id": plain(c[0]), "what": plain(c[1] if is_agent else c[3]),
                      "status": plain(c[2]), "file": file})
    return cards


def card_done(status: str) -> bool:
    """Same rule as the page (kd2.js agDone)."""
    if re.match(r"^(Giao|Chờ|Đang|Nháp|Làm)", status, re.I):
        return False
    return bool(re.search(r"xong|không làm|^bỏ", status, re.I))


# ---------------------------------------------------------------- pm.json

def _advance(task: dict, status: str, when: str, result: str, why: str, changes: list) -> None:
    old = task.get("status", "Cần làm")
    if TASK_RANK.get(status, -1) <= TASK_RANK.get(old, 0):
        return
    task["status"] = status
    if when:
        task["updated"] = when
    if result and not task.get("result"):
        task["result"] = result
    changes.append(f"{task.get('id')}: {old} -> {status} ({why})")


def derive_pm(pm: dict, prs: list[dict], issues: list[dict], cards: list[dict]) -> list[str]:
    """Move task status forward from repo evidence. Edits pm in place, returns change lines.

    Rules (never backwards, never touches Hoàn thành / Đã hủy):
      - ref is an Antigravity card id (or title starts with "<id>:"): card done -> Hoàn thành
        ("Không làm" -> Đã hủy); card "Đang làm"/"Review" -> Đang làm.
      - ref is an AG-xxx issue: issue fixed -> Hoàn thành ("Không làm" -> Đã hủy).
      - ref is a plan code P<n>: open PR titled "(P<n>)" -> Đang làm; merged PR -> Hoàn thành
        (a merged PR is done; shop-floor checks are separate tasks owned by David).
    """
    changes: list[str] = []
    by_card = {c["id"]: c for c in cards}
    by_issue = {i["id"]: i for i in issues}
    for t in pm.get("tasks", []):
        if t.get("status") in ("Hoàn thành", "Đã hủy"):
            continue
        ref = str(t.get("ref") or "").strip()
        title = str(t.get("title") or "")
        card = by_card.get(ref) or next((c for cid, c in by_card.items()
                                          if title.startswith(cid + ":")), None)
        if card:
            st = card["status"]
            if card_done(st):
                target = "Đã hủy" if re.match(r"không làm|bỏ", st, re.I) else "Hoàn thành"
                _advance(t, target, card.get("updated", ""), st, f"phiếu {card['id']}: {st}", changes)
            elif re.match(r"^(Đang làm|Review)", st, re.I):
                _advance(t, "Đang làm", card.get("updated", ""), "", f"phiếu {card['id']}: {st}", changes)
            continue
        issue = by_issue.get(ref)
        if issue:
            if not issue["open"]:
                target = "Đã hủy" if issue["status"].startswith("Không làm") else "Hoàn thành"
                _advance(t, target, issue.get("updated", ""), issue["status"][:200],
                         f"{ref}: {issue['status'][:60]}", changes)
            continue
        m = re.fullmatch(r"P(\d+)", ref)
        if m:
            tag = re.compile(r"\(P" + m.group(1) + r"\)")
            hits = [p for p in prs if tag.search(p["title"])]
            merged = [p for p in hits if p["state"] == "Đã merge"]
            if merged:
                p = max(merged, key=lambda x: x["updated"])
                _advance(t, "Hoàn thành", p["updated"],
                         f"PR #{p['number']} đã merge {ddmm(p['updated'])}",
                         f"PR #{p['number']} đã merge", changes)
            elif any(p["state"] in ("Đang mở", "Nháp") for p in hits):
                p = next(p for p in hits if p["state"] in ("Đang mở", "Nháp"))
                _advance(t, "Đang làm", p["updated"], "", f"PR #{p['number']} đang mở", changes)
    return changes


# ---------------------------------------------------------------- GitHub snapshot

def fetch_prs() -> list[dict]:
    prs = []
    for p in github_get(f"repos/{SLUG}/pulls?state=open&per_page=50"):
        prs.append({"number": p["number"], "title": p["title"], "branch": p["head"]["ref"],
                    "state": "Nháp" if p.get("draft") else "Đang mở",
                    "updated": p["updated_at"], "url": p["html_url"]})
    for p in github_get(f"repos/{SLUG}/pulls?state=closed&sort=updated&direction=desc&per_page=100"):
        if p.get("merged_at"):
            prs.append({"number": p["number"], "title": p["title"], "branch": p["head"]["ref"],
                        "state": "Đã merge", "updated": p["merged_at"], "url": p["html_url"]})
    return prs


def fetch_branches() -> list[dict]:
    out = []
    for b in github_get(f"repos/{SLUG}/branches?per_page=100"):
        c = github_get(f"repos/{SLUG}/commits/{b['commit']['sha']}")
        out.append({"name": b["name"], "last_commit": c["commit"]["committer"]["date"],
                    "message": c["commit"]["message"].splitlines()[0][:120]})
    return out


# ---------------------------------------------------------------- build / diff / write

def _load(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def build(repo: Repo, prev: Path | None, offline: bool, now: str, log) -> dict[str, dict]:
    head = repo.head()

    def wrap(rows, source):
        return {"rows": rows, "meta": [{"label": "Nguồn", "value": source},
                                       {"label": "main", "value": head},
                                       {"label": "Chụp lúc", "value": now},
                                       {"label": "Script", "value": SCRIPT}]}

    files: dict[str, dict] = {}
    issues = parse_issues(repo.show(ISSUES_PATH))
    issues_at = repo.changed_at(ISSUES_PATH)
    for r in issues:
        r["updated"] = issues_at  # internal, stripped before write
    files["issues"] = wrap(issues, ISSUES_PATH)

    spec = parse_spec(repo.show(SPEC_PATH))
    files["work"] = wrap(spec["work"], f"{SPEC_PATH} {spec['version']}".strip())
    files["milestones"] = wrap(spec["milestones"], f"{SPEC_PATH} mục B4")
    files["spec_status"] = wrap(spec["spec_status"], f"{SPEC_PATH} mục B1, {spec['version']}".strip(", "))
    files["uat"] = wrap(spec["uat"], f"{SPEC_PATH} mục P3 (UAT cổng G1)")
    files["spec_history"] = wrap(spec["spec_history"], f"{SPEC_PATH} mục P4")

    cards, seen = [], set()
    for idx in CARD_INDEXES:
        for c in parse_cards(idx, repo.show(idx)):
            if c["id"] in seen:  # UI cards are listed in both indexes
                continue
            seen.add(c["id"])
            c["updated"] = repo.changed_at(c["file"]) if c["file"] else ""
            cards.append(c)
    files["agtasks"] = wrap([{k: c[k] for k in ("id", "what", "status", "updated")} for c in cards],
                            ", ".join(CARD_INDEXES))

    for name, fetch, source in (("prs", fetch_prs, f"GitHub {SLUG} pulls"),
                                ("branches", fetch_branches, f"GitHub {SLUG} branches")):
        rows = None
        if not offline:
            try:
                rows = fetch()
            except GitHubUnavailable as e:
                log(f"[cảnh báo] không gọi được GitHub ({e}); giữ {name}.json cũ")
        if rows is None:
            old = _load(prev / f"{name}.json") if prev else None
            rows = (old or {}).get("rows", [])
            source += " (bản cũ, lần này không gọi GitHub)"
        if name == "prs":
            files["_prs_all"] = {"rows": rows}  # full lookback for derive_pm
            merged = [r for r in rows if r["state"] == "Đã merge"][:SHOW_MERGED]
            rows = [r for r in rows if r["state"] != "Đã merge"] + merged
        files[name] = wrap(rows, source)
    files["_cards"] = {"rows": cards}
    return files


def _key(row: dict, i: int):
    for k in ("id", "number", "name", "version"):
        if k in row:
            return row[k]
    return i


def diff_rows(old: list[dict], new: list[dict]) -> str:
    a = {_key(r, i): r for i, r in enumerate(old)}
    b = {_key(r, i): r for i, r in enumerate(new)}
    added = [k for k in b if k not in a]
    removed = [k for k in a if k not in b]
    changed = [k for k in b if k in a and a[k] != b[k]]
    if not (added or removed or changed):
        return "không đổi"
    part = lambda tag, ks: f"{tag} {len(ks)} ({', '.join(map(str, ks[:6]))}{', …' if len(ks) > 6 else ''})"
    return "; ".join(part(t, ks) for t, ks in (("thêm", added), ("bớt", removed), ("đổi", changed)) if ks)


def derive_overlay(path: Path, prs: list[dict], issues: list[dict], cards: list[dict]) -> list[dict]:
    """Same forward-only rules as derive_pm, applied to the page's hand-edited task docs.

    The page's db overlay beats pm.json, so a task edited or re-sent on the page would
    otherwise stay "Cần làm" after its PR merged. Returns db_write ops (merge, ifVersion).
    """
    docs = _load(path) or []
    tasks = [{**d.get("data", {}), "id": d["id"]} for d in docs]
    old = {t["id"]: t.get("status") for t in tasks}
    derive_pm({"tasks": tasks}, prs, issues, cards)
    ver = {d["id"]: d.get("version") for d in docs}
    ops = []
    for t in tasks:
        if t.get("status") != old[t["id"]]:
            data = {k: t[k] for k in ("status", "updated", "result") if t.get(k)}
            ops.append({"op": "merge", "path": f"data/pm/tasks/{t['id']}", "ifVersion": ver[t["id"]], "data": data})
    return ops


def main(argv: list[str] | None = None) -> int:
    root = Path(__file__).resolve().parents[2]
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--repo", type=Path, default=root, help="repo root (default: this repo)")
    ap.add_argument("--ref", default="origin/main", help="git ref to read (default origin/main)")
    ap.add_argument("--fetch", action="store_true", help="git fetch origin main first")
    ap.add_argument("--pm", type=Path, help="current pm.json from the page (default: <prev>/pm.json)")
    ap.add_argument("--prev", type=Path, help="folder with the page's current data/*.json, for the diff")
    ap.add_argument("--out", type=Path, default=root / ".dash" / "out", help="output folder")
    ap.add_argument("--offline", action="store_true", help="do not call GitHub (keep prs/branches from --prev)")
    ap.add_argument("--overlay", type=Path, help="page db task docs as JSON list [{id, version, data}] "
                    "(db_list of data/pm/tasks); writes overlay_ops.json so hand-edited tasks also follow repo status")
    ap.add_argument("--dry-run", action="store_true", help="print what would change, write nothing")
    args = ap.parse_args(argv)
    log = lambda s: print(s, file=sys.stderr)

    if args.fetch:
        subprocess.run(["git", "-C", str(args.repo), "fetch", "-q", "origin", "main"], check=True)
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    files = build(Repo(args.repo, args.ref), args.prev, args.offline, now, log)
    cards = files.pop("_cards")["rows"]
    prs_all = files.pop("_prs_all")["rows"]

    pm_path = args.pm or (args.prev / "pm.json" if args.prev else None)
    pm = _load(pm_path) if pm_path else None
    pm_changes: list[str] = []
    if pm is not None:
        pm_changes = derive_pm(pm, prs_all, files["issues"]["rows"], cards)
    elif pm_path:
        log(f"[cảnh báo] không đọc được {pm_path}; bỏ qua pm.json")
    overlay_ops = derive_overlay(args.overlay, prs_all, files["issues"]["rows"], cards) if args.overlay else []
    for r in files["issues"]["rows"]:
        r.pop("updated", None)  # ISSUES.md rows already carry their own "when"

    print(f"main {files['issues']['meta'][1]['value']}, chụp lúc {now}")
    for name in SNAPSHOT_FILES:
        rows = files[name]["rows"]
        old = _load(args.prev / f"{name}.json") if args.prev else None
        note = diff_rows((old or {}).get("rows", []), rows) if old is not None else "chưa có bản cũ"
        print(f"  {name}.json: {len(rows)} dòng, {note}")
    if pm is not None:
        print(f"  pm.json: {len(pm_changes)} việc đổi trạng thái")
        for c in pm_changes:
            print(f"    {c}")

    if args.overlay:
        print(f"  overlay: {len(overlay_ops)} việc sửa tay cần đẩy trạng thái")
        for o in overlay_ops:
            print(f"    {o['path']}: {o['data']['status']}")
    if args.dry_run:
        print("--dry-run: không ghi file")
        return 0
    data = args.out / "data"
    data.mkdir(parents=True, exist_ok=True)
    publish = []
    for name in SNAPSHOT_FILES:
        p = data / f"{name}.json"
        p.write_text(json.dumps(files[name], ensure_ascii=False, indent=1), encoding="utf-8")
        publish.append({"as": f"data/{name}.json", "path": str(p.resolve())})
    if pm is not None:
        p = data / "pm.json"
        p.write_text(json.dumps(pm, ensure_ascii=False, indent=1), encoding="utf-8")
        publish.append({"as": "data/pm.json", "path": str(p.resolve())})
    (args.out / "publish.json").write_text(json.dumps(publish, indent=1), encoding="utf-8")
    print(f"Đã ghi {len(publish)} file vào {data}; danh sách đăng: {args.out / 'publish.json'}")
    if args.overlay:
        (args.out / "overlay_ops.json").write_text(json.dumps(overlay_ops, ensure_ascii=False, indent=1),
                                                   encoding="utf-8")
        print(f"Ghi {len(overlay_ops)} lệnh db_write vào {args.out / 'overlay_ops.json'} (db_write một lần)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
