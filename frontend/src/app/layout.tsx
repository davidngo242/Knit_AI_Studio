import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KnitAI Studio",
  description: "Thiết kế mẫu dệt kim phẳng 7G/12G và xuất .bmp cho APEX3, HQ-PDS, Raynen KnitCAD",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <head>
        {/* Fira Sans/Code; mất mạng thì dùng phông hệ thống (đã khai báo dự phòng trong CSS) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- App Router: layout gốc áp cho mọi trang */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;500;600;700&family=Fira+Code:wght@400;500&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
