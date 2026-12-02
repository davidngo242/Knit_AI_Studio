export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type RangedValue = {
  value: number;
  range: [number, number];
  pending_workshop: boolean;
  source: string;
};

export type MachinePreset = {
  id: string;
  label: string;
  gauge: number;
  needle_pitch_mm: number;
  products: string[];
  density_per_10cm: { wales: number; courses: number; pending_workshop: boolean };
  max_colors_per_row: RangedValue;
  float_max_stitches: RangedValue;
  min_cluster_stitches: RangedValue;
  pending: boolean;
  aspect_ratio: number;
};

export async function fetchMachines(): Promise<MachinePreset[]> {
  const res = await fetch(`${API_URL}/api/machines`);
  if (!res.ok) throw new Error(`API lỗi ${res.status}`);
  return res.json();
}
