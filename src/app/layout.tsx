import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import { PosStoreProvider } from "@/context/PosStoreContext";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Dawai Coffee POS — Kelola Stok & Kelola Pelanggan",
  description:
    "Prototype Sistem Point of Sale (POS) Dawai Coffee — Modul Operasional Kelola Stok dan Kelola Pelanggan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#FAF6F0] font-sans text-[#2B180C]">
        <PosStoreProvider>{children}</PosStoreProvider>
      </body>
    </html>
  );
}
