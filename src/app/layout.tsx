import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import { AppProviders } from "@/providers/app-providers";
import "./globals.css";

const vazirmatn = Vazirmatn({
  subsets: ["arabic"],
  variable: "--font-vazirmatn",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "فروشگاه من | خرید آنلاین",
    template: "%s | فروشگاه من",
  },
  description:
    "فروشگاه اینترنتی مدرن با تجربه خرید سریع، محصولات متنوع و پشتیبانی حرفه‌ای.",
  openGraph: {
    title: "فروشگاه من",
    description: "خرید آنلاین آسان و مطمئن",
    locale: "fa_IR",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
