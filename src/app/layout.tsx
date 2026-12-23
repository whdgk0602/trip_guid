import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "데일리루트",
  description: "매일 지나는 길로 만드는 동네 여행",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`h-full antialiased ${fontVariables}`}>
      <body className="flex min-h-full flex-col bg-white">{children}</body>
    </html>
  );
}
