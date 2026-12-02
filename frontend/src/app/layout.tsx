import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KnitAI Studio",
  description: "Thiết kế mẫu dệt kim phẳng 7G/12G và xuất .bmp cho APEX3, HQ-PDS, Raynen KnitCAD",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
