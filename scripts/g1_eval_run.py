#!/usr/bin/env python3
"""Đo tự động bộ 20 câu hỏi G1-EVAL (offline, bộ luật mặc định `rules`).

Script đo độc lập cho phiếu G1-EVAL Bước 2:
- Đọc duy nhất nguồn `docs/test-log/g1-eval-cau-hoi.md` (mục 1 và mục 2, dừng trước mục 3/4).
- Cô lập hoàn toàn môi trường (KNITAI_APP_DIR tạm, KNITAI_AI_PROVIDER=rules, bỏ khóa API ngoài).
- Gọi FastAPI TestClient qua /api/ai/parse, /api/commands/plan, /api/ai/explain.
- Bắt buộc provider == "rules" cho mọi câu; kiểm tra lại qua >= 2 vòng để xác nhận tái hiện.
- KHÔNG import script này vào app và KHÔNG thêm vào CI.
"""

from __future__ import annotations

import argparse
import ast
import copy
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_QUESTIONS_PATH = REPO_ROOT / "docs" / "test-log" / "g1-eval-cau-hoi.md"

SAFE_BUILTINS: dict[str, Any] = {
    "len": len,
    "any": any,
    "all": all,
    "bool": bool,
    "int": int,
    "float": float,
    "str": str,
    "list": list,
    "dict": dict,
    "set": set,
    "tuple": tuple,
    "round": round,
    "min": min,
    "max": max,
    "sorted": sorted,
    "None": None,
    "True": True,
    "False": False,
}


def strip_backticks(s: str) -> str:
    s = s.strip()
    if len(s) >= 2 and s.startswith("`") and s.endswith("`"):
        return s[1:-1]
    return s


def build_fixture_canvas() -> dict[str, Any]:
    """Tạo lưới mẫu thử 20×16 đúng đặc tả mục 1 của g1-eval-cau-hoi.md."""
    h, w = 20, 16
    m = [[0] * w for _ in range(h)]
    for r in range(6, 10):
        for c in range(4, 10):
            m[r][c] = 1
    s = [[1] * w for _ in range(h)]
    valid = [[True] * w for _ in range(h)]
    return {"m": m, "S": s, "valid": valid}


def parse_questions_file(path: Path) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Đọc fixture mục 1 và đúng 20 câu Q01..Q20 ở mục 2 (dừng trước mục 3/4)."""
    text = path.read_text(encoding="utf-8")

    # Trích phần mục 1 để lấy JSON context chuẩn
    sec1_match = re.search(r"^##\s*1\..*?(?=^##\s*2\.)", text, flags=re.DOTALL | re.MULTILINE)
    if not sec1_match:
        raise ValueError(f"Không tìm thấy mục 1 trong {path}")
    json_match = re.search(r"```json\s*(\{.*?\})\s*```", sec1_match.group(0), flags=re.DOTALL)
    if not json_match:
        raise ValueError(f"Không tìm thấy khối JSON context trong mục 1 của {path}")
    base_context = json.loads(json_match.group(1))

    # Chỉ đọc mục 2, dừng tuyệt đối trước mục 3 / mục 4 (không bao giờ chạy C01..C06)
    sec2_match = re.search(r"^##\s*2\..*?(?=^##\s*3\.|^##\s*4\.|\Z)", text, flags=re.DOTALL | re.MULTILINE)
    if not sec2_match:
        raise ValueError(f"Không tìm thấy mục 2 trong {path}")
    sec2 = sec2_match.group(0)

    questions: list[dict[str, Any]] = []
    for line in sec2.splitlines():
        s = line.strip()
        if not s.startswith("| **Q"):
            continue
        cells = [c.strip() for c in s.strip("|").split("|")]
        if len(cells) != 5:
            raise ValueError(f"Dòng bảng không đủ 5 cột: {line}")
        raw_id, raw_q, raw_input, raw_expected, raw_expr = cells
        qid_m = re.fullmatch(r"\*\*(Q\d{2})\*\*", raw_id)
        if not qid_m:
            raise ValueError(f"Mã câu không hợp lệ: {raw_id}")
        qid = qid_m.group(1)
        qnum = int(qid[1:])
        question_text = strip_backticks(raw_q)
        api_input_str = strip_backticks(raw_input)
        pass_expr = strip_backticks(raw_expr)

        if 1 <= qnum <= 8:
            group = "Nhóm 1: Tạo mẫu mới"
            endpoint = "/api/ai/parse"
        elif 9 <= qnum <= 12:
            group = "Nhóm 2: Sửa / biến tấu mẫu"
            endpoint = "/api/ai/parse"
        elif 13 <= qnum <= 18:
            group = "Nhóm 3: Lệnh chỉnh lưới"
            endpoint = "/api/commands/plan"
        elif 19 <= qnum <= 20:
            group = "Nhóm 4: Hỏi tư vấn lỗi"
            endpoint = "/api/ai/explain"
        else:
            raise ValueError(f"Mã câu ngoài Q01..Q20: {qid}")

        questions.append(
            {
                "id": qid,
                "num": qnum,
                "group": group,
                "endpoint": endpoint,
                "question": question_text,
                "api_input_str": api_input_str,
                "expected_desc": raw_expected,
                "pass_expr": pass_expr,
            }
        )

    expected_ids = [f"Q{i:02d}" for i in range(1, 21)]
    actual_ids = [q["id"] for q in questions]
    if actual_ids != expected_ids:
        raise ValueError(f"Bộ câu không khớp Q01..Q20: {actual_ids}")

    return base_context, questions


def build_payload(q: dict[str, Any], base_context: dict[str, Any], canvas: dict[str, Any]) -> dict[str, Any]:
    qnum = q["num"]
    if 1 <= qnum <= 12:
        payload = json.loads(q["api_input_str"])
        payload["text"] = q["question"]
        return payload
    if 13 <= qnum <= 18:
        ctx = copy.deepcopy(base_context)
        ctx["selection"] = [4, 2, 12, 14] if q["id"] == "Q18" else None
        return {
            "text": q["question"],
            "canvas": canvas,
            "context": ctx,
            "mask": {"color": [], "stitch": []},
        }
    return json.loads(q["api_input_str"])


def _flatten_and(node: ast.AST) -> list[ast.AST]:
    if isinstance(node, ast.BoolOp) and isinstance(node.op, ast.And):
        out: list[ast.AST] = []
        for v in node.values:
            out.extend(_flatten_and(v))
        return out
    return [node]


def evaluate_expr(expr: str, data: dict[str, Any]) -> tuple[bool, list[str]]:
    env = {"__builtins__": SAFE_BUILTINS}
    ns = dict(data)
    passed = bool(eval(expr, env, ns))  # noqa: S307 - đọc từ bộ câu nội bộ đã kiểm
    failed_clauses: list[str] = []
    if not passed:
        tree = ast.parse(expr, mode="eval")
        clauses = _flatten_and(tree.body)
        for node in clauses:
            clause_src = ast.unparse(node)
            try:
                ok = bool(eval(clause_src, env, ns))  # noqa: S307
            except Exception as exc:  # noqa: BLE001
                failed_clauses.append(f"{clause_src} [ERR: {exc}]")
            else:
                if not ok:
                    failed_clauses.append(clause_src)
        if not failed_clauses:
            failed_clauses.append(expr)
    return passed, failed_clauses


def concise_actual(q: dict[str, Any], data: dict[str, Any]) -> str:
    qnum = q["num"]
    if 1 <= qnum <= 12:
        parts = [
            f"piece={data.get('piece')!r}",
            f"gauge={data.get('gauge')!r}",
            f"motif={data.get('motif')!r}({data.get('motif_found')})",
            f"palette={data.get('palette_id')!r}",
            f"colors={data.get('colors', [])[:3]}",
        ]
        if data.get("text") is not None:
            parts.append(f"text={data.get('text')!r}")
        if data.get("width_cm") is not None or data.get("height_cm") is not None:
            parts.append(f"size={data.get('width_cm')}x{data.get('height_cm')}")
        if data.get("n_colors") is not None:
            parts.append(f"n_colors={data.get('n_colors')}")
        if data.get("unknown"):
            parts.append(f"unknown={data.get('unknown')}")
        parts.append(f"conf={data.get('confidence')!r}")
        return ", ".join(parts)
    if 13 <= qnum <= 18:
        steps = data.get("steps", [])
        return (
            f"steps={json.dumps(steps, ensure_ascii=False)}; "
            f"notes={data.get('notes', [])}; unknown={data.get('unknown', [])}; "
            f"error={data.get('error', '')!r}"
        )
    return (
        f"title={data.get('title')!r}; fix_len={len(data.get('fix', []))}; "
        f"machine_note={data.get('machine_note')!r}"
    )


def git_main_info() -> tuple[str, str]:
    try:
        short_sha = subprocess.check_output(
            ["git", "rev-parse", "--short", "HEAD"], cwd=REPO_ROOT, text=True
        ).strip()
        full_sha = subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=REPO_ROOT, text=True
        ).strip()
        return short_sha, full_sha
    except Exception:  # noqa: BLE001
        return "unknown", "unknown"


def run_eval(questions_path: Path, rounds: int) -> dict[str, Any]:
    if rounds < 1:
        raise ValueError("--rounds phải >= 1")

    base_context, questions = parse_questions_file(questions_path)
    canvas = build_fixture_canvas()

    with tempfile.TemporaryDirectory(prefix="knitai_g1_eval_") as tmpdir:
        os.environ["KNITAI_APP_DIR"] = tmpdir
        os.environ["KNITAI_AI_PROVIDER"] = "rules"
        for var in ("KNITAI_AI_CONFIG_PATH", "GEMINI_API_KEY", "ANTHROPIC_API_KEY", "OPENAI_API_KEY"):
            os.environ.pop(var, None)

        backend_dir = str(REPO_ROOT / "backend")
        if backend_dir not in sys.path:
            sys.path.insert(0, backend_dir)

        from fastapi.testclient import TestClient  # noqa: PLC0415
        from app.main import app  # noqa: PLC0415

        client = TestClient(app)

        round_results: list[list[dict[str, Any]]] = []
        for r_idx in range(1, rounds + 1):
            entries: list[dict[str, Any]] = []
            for q in questions:
                payload = build_payload(q, base_context, canvas)
                resp = client.post(q["endpoint"], json=payload)
                if resp.status_code != 200:
                    raise RuntimeError(
                        f"Vòng {r_idx} {q['id']} ({q['endpoint']}) trả HTTP {resp.status_code}: {resp.text}"
                    )
                data = resp.json()
                provider = data.get("provider")
                if provider != "rules":
                    raise SystemExit(
                        f"DỪNG: Vòng {r_idx} {q['id']} trả provider={provider!r} (khác 'rules'). "
                        "Không đạt điều kiện đo offline bộ luật."
                    )
                passed, failed_clauses = evaluate_expr(q["pass_expr"], data)
                entries.append(
                    {
                        "id": q["id"],
                        "group": q["group"],
                        "endpoint": q["endpoint"],
                        "question": q["question"],
                        "passed": passed,
                        "failed_clauses": failed_clauses,
                        "concise": concise_actual(q, data),
                        "response": data,
                    }
                )
            round_results.append(entries)

    reproducible = True
    diffs: list[str] = []
    if len(round_results) > 1:
        r1 = round_results[0]
        for idx in range(1, len(round_results)):
            rk = round_results[idx]
            for a, b in zip(r1, rk):
                if a["passed"] != b["passed"] or a["response"] != b["response"]:
                    reproducible = False
                    diffs.append(f"Vòng 1 vs Vòng {idx + 1} khác tại {a['id']}")

    first = round_results[0]
    total_pass = sum(1 for e in first if e["passed"])
    q01_18_pass = sum(1 for e in first[:18] if e["passed"])
    short_sha, full_sha = git_main_info()
    vn_now = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).strftime("%d/%m/%Y %H:%M")

    return {
        "vn_time": vn_now,
        "git_short": short_sha,
        "git_full": full_sha,
        "questions_file": str(questions_path.relative_to(REPO_ROOT)),
        "rounds_count": rounds,
        "reproducible": reproducible,
        "round_diffs": diffs,
        "provider_all_rules": True,
        "total_pass": total_pass,
        "total_questions": len(first),
        "q01_18_pass": q01_18_pass,
        "q01_18_total": 18,
        "rounds": round_results,
    }


def print_report(result: dict[str, Any]) -> None:
    print(f"G1-EVAL Bước 2 · Đo offline bộ luật mặc định (`rules`)")
    print(f"Ngày giờ VN : {result['vn_time']}")
    print(f"Commit HEAD : {result['git_short']} ({result['git_full']})")
    print(f"Nguồn câu   : {result['questions_file']} (Q01..Q20, bỏ qua C01..C06)")
    print(f"Provider    : rules (100% ở tất cả {result['rounds_count']} vòng)")
    print(
        f"Tái hiện    : {'Giống nhau 100% giữa ' + str(result['rounds_count']) + ' vòng' if result['reproducible'] else 'KHÁC NHAU: ' + '; '.join(result['round_diffs'])}"
    )
    print("-" * 88)
    for e in result["rounds"][0]:
        status = "Đạt" if e["passed"] else "Không"
        print(f"{e['id']} | {status:5s} | {e['question']}")
        print(f"    -> Thực tế: {e['concise']}")
        if not e["passed"]:
            print(f"    -> Tiêu chí lỗi: {' ; '.join(e['failed_clauses'])}")
    print("-" * 88)
    print(f"Tổng điểm (Q01..Q20): {result['total_pass']}/20 (ngưỡng G1 >= 17/20)")
    print(f"Điểm riêng Q01..Q18 : {result['q01_18_pass']}/18 (kiểm AI hiểu câu tiếng Việt)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Chạy đo bộ 20 câu G1-EVAL offline (rules).")
    parser.add_argument("--rounds", type=int, default=2, help="Số vòng chạy để kiểm tái hiện (mặc định 2)")
    parser.add_argument("--json", action="store_true", help="In JSON đầy đủ thay cho bảng tóm tắt")
    parser.add_argument("--file", type=Path, default=DEFAULT_QUESTIONS_PATH, help="Đường dẫn file bộ câu")
    args = parser.parse_args()

    result = run_eval(args.file, args.rounds)
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print_report(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
