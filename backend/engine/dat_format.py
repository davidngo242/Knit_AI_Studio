"""Khung đọc/ghi file .dat của Shima Seiki KnitPaint (container + nén run-length).

NGUỒN: mã nguồn công khai knitout_to_dat_python (bản Python của knitout-to-dat, CMU Textiles
Lab / MIT / Wesleyan). Đó là bản cài đặt của dự án đó, KHÔNG phải đặc tả chính thức của Shima
Seiki; mọi chi tiết dưới đây CHƯA KIỂM CHỨNG với file .dat thật của xưởng (xem docs/dat-format.md).

Bố cục (little-endian):
  0x000  header 512 byte:  <H x_min=0, <H y_min=0, <H x_max=width-1, <H y_max=height-1 (offset 0..7),
         <H 1000 tại 0x08, <H 1000 tại 0x10, còn lại 0.
  0x200  palette 768 byte (256×3, ý nghĩa từng byte chưa rõ) + 256 byte 0 đệm = 1024 byte.
  0x600  dữ liệu: từng hàng là chuỗi cặp byte [màu, độ dài run], run ≤ 255, run không vắt qua hàng,
         không có dấu hiệu kết thúc hàng (tách hàng nhờ biết width). Không có trailer.
Chưa biết: ý nghĩa 2 giá trị 1000, các byte header còn lại, thứ tự hàng vật lý (trên/dưới).
"""

from __future__ import annotations

import struct
from dataclasses import dataclass, field
from pathlib import Path

HEADER_SIZE = 0x200
PALETTE_SIZE = 0x400
PALETTE_USED = 768
DATA_OFFSET = HEADER_SIZE + PALETTE_SIZE  # 0x600
MAGIC_VALUE = 1000
MAX_RUN = 255
MAX_DIM = 0xFFFF  # x_max/y_max là uint16, lưu (kích thước - 1)


class DatFormatError(ValueError):
    pass


@dataclass
class DatImage:
    rows: list[list[int]]                     # rows[y][x] là giá trị byte 0..255
    palette: bytes = field(default=bytes(PALETTE_USED))  # 768 byte, giữ nguyên khi đọc/ghi

    @property
    def width(self) -> int:
        return len(self.rows[0]) if self.rows else 0

    @property
    def height(self) -> int:
        return len(self.rows)


def rle_encode_row(row: list[int]) -> bytes:
    out = bytearray()
    i, n = 0, len(row)
    while i < n:
        v = row[i]
        if not 0 <= v <= 255:
            raise DatFormatError(f"Giá trị ô {v} ngoài 0..255")
        j = i
        while j < n and row[j] == v and j - i < MAX_RUN:
            j += 1
        out += bytes((v, j - i))
        i = j
    return bytes(out)


def encode_dat(img: DatImage) -> bytes:
    if not img.rows or not img.rows[0]:
        raise DatFormatError("Ảnh rỗng")
    w = img.width
    if any(len(r) != w for r in img.rows):
        raise DatFormatError("Các hàng phải cùng độ dài")
    if w > MAX_DIM or img.height > MAX_DIM:
        raise DatFormatError("Kích thước vượt 65535")
    if len(img.palette) != PALETTE_USED:
        raise DatFormatError(f"Palette phải đúng {PALETTE_USED} byte")
    header = bytearray(HEADER_SIZE)
    struct.pack_into("<HHHH", header, 0, 0, 0, w - 1, img.height - 1)
    struct.pack_into("<H", header, 0x08, MAGIC_VALUE)
    struct.pack_into("<H", header, 0x10, MAGIC_VALUE)
    palette = bytes(img.palette) + bytes(PALETTE_SIZE - PALETTE_USED)
    data = b"".join(rle_encode_row(r) for r in img.rows)
    return bytes(header) + palette + data


def decode_dat(blob: bytes) -> DatImage:
    if len(blob) < DATA_OFFSET:
        raise DatFormatError("File quá ngắn so với header + palette")
    x_min, y_min, x_max, y_max = struct.unpack_from("<HHHH", blob, 0)
    if (x_min, y_min) != (0, 0):
        raise DatFormatError("x_min/y_min khác 0, chưa hỗ trợ")
    if struct.unpack_from("<H", blob, 0x08)[0] != MAGIC_VALUE or \
            struct.unpack_from("<H", blob, 0x10)[0] != MAGIC_VALUE:
        raise DatFormatError("Thiếu giá trị 1000 ở 0x08/0x10: có thể không phải .dat cùng biến thể")
    w, h = x_max + 1, y_max + 1
    palette = bytes(blob[HEADER_SIZE:HEADER_SIZE + PALETTE_USED])
    data = blob[DATA_OFFSET:]
    if len(data) % 2:
        raise DatFormatError("Dữ liệu run-length có số byte lẻ")
    rows: list[list[int]] = []
    cur: list[int] = []
    for k in range(0, len(data), 2):
        v, run = data[k], data[k + 1]
        if run == 0:
            raise DatFormatError("Run có độ dài 0")
        if len(cur) + run > w:
            raise DatFormatError("Run vắt qua hàng (width không khớp)")
        cur.extend([v] * run)
        if len(cur) == w:
            rows.append(cur)
            cur = []
            if len(rows) > h:
                raise DatFormatError("Nhiều hàng hơn header khai báo")
    if cur:
        raise DatFormatError("Hàng cuối chưa đủ độ rộng")
    if len(rows) != h:
        raise DatFormatError(f"Header khai báo {h} hàng nhưng đọc được {len(rows)}")
    return DatImage(rows=rows, palette=palette)


def write_dat(img: DatImage, path: Path) -> Path:
    path = Path(path)
    path.write_bytes(encode_dat(img))
    return path


def read_dat(path: Path) -> DatImage:
    return decode_dat(Path(path).read_bytes())
