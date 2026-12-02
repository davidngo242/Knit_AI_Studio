import MachinePicker from "@/components/MachinePicker";

const sources = [
  { title: "Chụp/Tải ảnh có sẵn", desc: "Ảnh áo, mảnh vải, logo hoặc file 2D" },
  { title: "Biến tấu từ kho mẫu cũ", desc: "Chọn mẫu cũ và mô tả thay đổi" },
  { title: "Mô tả để AI vẽ mới", desc: "Gõ mô tả bằng tiếng Việt" },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">KnitAI Studio</h1>
      <p className="mt-2 text-neutral-600">Tạo mẫu dệt kim phẳng mới trong 3 bước.</p>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">1. Chọn cỡ kim</h2>
        <MachinePicker />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">2. Chọn nguồn mẫu</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {sources.map((s) => (
            <div
              key={s.title}
              className="rounded-xl border border-dashed border-neutral-300 p-5 text-neutral-400"
            >
              <p className="font-medium">{s.title}</p>
              <p className="mt-1 text-sm">{s.desc}</p>
              <p className="mt-3 text-xs">Sắp có</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
