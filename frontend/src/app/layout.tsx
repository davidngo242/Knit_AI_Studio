import type { Metadata, Viewport } from "next";
import "./globals.css";

/* Đặt giao diện đã chọn trước khi vẽ để không chớp màu (khóa trùng lib/theme.ts). */
const THEME_SCRIPT = `try{var t=localStorage.getItem("knitai.theme");if(t==="light"||t==="dark")document.documentElement.dataset.ui=t}catch(e){}`;

export const metadata: Metadata = {
  title: "KnitAI Studio",
  description: "Thiết kế mẫu dệt kim phẳng 7G/12G và xuất .bmp cho APEX3, HQ-PDS, Raynen KnitCAD",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>{children}</body>
    </html>
  );
}
