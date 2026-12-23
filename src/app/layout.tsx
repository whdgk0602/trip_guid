import type { Metadata } from "next";
import { VisitAnalytics } from "@/components/VisitAnalytics";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://trip-guid.vercel.app"),
  title: "데일리루트",
  description: "매일 지나는 길로 만드는 동네 여행",
  openGraph: {
    type: "website",
    siteName: "데일리루트",
    locale: "ko_KR",
    title: "데일리루트",
    description: "매일 지나는 길로 만드는 동네 여행",
    images: ["/images/spot-fallback.png"],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`h-full antialiased ${fontVariables}`}>
      <body className="flex min-h-full flex-col bg-white">
        {children}
        <VisitAnalytics />
      </body>
    </html>
  );
}
