"use client";

import { useEffect, useState } from "react";
import { fetchMachines, type MachinePreset } from "@/lib/api";

export default function MachinePicker() {
  const [machines, setMachines] = useState<MachinePreset[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    fetchMachines()
      .then((m) => {
        setMachines(m);
        setSelected(m[0]?.id ?? null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) {
    return (
      <p className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700">
        Không kết nối được backend ({error}). Chạy <code>uvicorn app.main:app</code> trong thư mục
        backend.
      </p>
    );
  }
  if (!machines) return <p className="text-sm text-neutral-500">Đang tải hồ sơ máy…</p>;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {machines.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => setSelected(m.id)}
          className={`rounded-xl border p-5 text-left transition ${
            selected === m.id
              ? "border-indigo-600 ring-2 ring-indigo-600"
              : "border-neutral-300 hover:border-neutral-500"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-2xl font-semibold">{m.id}</span>
            {m.pending && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                ○ Chờ thông số xưởng
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-neutral-600">{m.label}</p>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-neutral-500">Khe kim</dt>
            <dd>{m.needle_pitch_mm} mm</dd>
            <dt className="text-neutral-500">Màu/hàng</dt>
            <dd>{m.max_colors_per_row.value}</dd>
            <dt className="text-neutral-500">Float tối đa</dt>
            <dd>{m.float_max_stitches.value} mũi</dd>
          </dl>
        </button>
      ))}
    </div>
  );
}
