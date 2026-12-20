"""Nhãn tin cậy 5 bậc (docs/bo-nao/dac-ta-engine-boi-canh-va-fine-tune.html, mục 2.3).

Nhãn của một đoạn là nhãn THẤP NHẤT trong: nhãn gốc của nguồn, nhãn ghi trong các tiêu đề mục cha,
nhãn ghi trong chính đoạn. Nhãn trong tài liệu (docs/ky-thuat/README.md) đổi sang 5 bậc như sau:

| Trong tài liệu       | Nhãn 5 bậc            |
|----------------------|-----------------------|
| [Đã kiểm chứng]      | giữ nhãn gốc của nguồn (knitpaint_package với docs/ky-thuat) |
| [Nội bộ/giả định]    | pending_workshop      |
| [Nguồn ngoài]        | external_unverified   |
| [Nghi vấn]           | external_unverified (và đánh dấu nghi vấn, không dùng làm căn cứ) |
| [Chưa biết]          | external_unverified   |
"""

from __future__ import annotations

import re

# Thứ tự từ cao xuống thấp
LEVELS = ["verified_workshop", "knitpaint_package", "pending_workshop", "synthetic_draft", "external_unverified"]
RANK = {name: i for i, name in enumerate(LEVELS)}  # số lớn hơn = kém tin cậy hơn

LABEL_RE = re.compile(r"\[(Đã kiểm chứng|Nguồn ngoài|Nội bộ(?:/giả định)?|Nghi vấn|Chưa biết)[^\]\n]{0,120}\]")

DOC_LABEL_TO_TRUST = {
    "Đã kiểm chứng": None,  # không hạ nhãn gốc
    "Nội bộ": "pending_workshop",
    "Nội bộ/giả định": "pending_workshop",
    "Nguồn ngoài": "external_unverified",
    "Nghi vấn": "external_unverified",
    "Chưa biết": "external_unverified",
}

TRUST_NOTE = {
    "verified_workshop": "đã dệt đạt hoặc đo ở xưởng",
    "knitpaint_package": "tài liệu KnitPaint đã đối chiếu, khác dòng máy thì phải nhắc",
    "pending_workshop": "số tạm, chờ xưởng xác nhận; không trình bày như sự thật chắc chắn",
    "synthetic_draft": "biến thể sinh tự động",
    "external_unverified": "nguồn ngoài hoặc chưa kiểm; không dùng làm căn cứ để xuất .DAT",
}


def doc_labels(text: str) -> list[str]:
    """Các nhãn [..] trong văn bản, theo thứ tự xuất hiện, không lặp."""
    return list(dict.fromkeys(m.group(1) for m in LABEL_RE.finditer(text)))


def lowest(*names: str | None) -> str:
    vals = [n for n in names if n]
    return max(vals, key=lambda n: RANK[n]) if vals else LEVELS[0]


def chunk_trust(base: str, labels: list[str], extra_reasons: list[str] | None = None) -> tuple[str, list[str]]:
    trust = base
    reasons = list(extra_reasons or [])
    for lb in labels:
        t = DOC_LABEL_TO_TRUST.get(lb)
        if t and RANK[t] > RANK[trust]:
            reasons.append(f"đoạn có nhãn [{lb}]")
        trust = lowest(trust, t)
    return trust, reasons
