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
      <body>{children}</body>
    </html>
  );
}
