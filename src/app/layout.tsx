import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FeasiPlant — Screening Awal Pabrik Kimia",
  description:
    "Uji kelayakan awal ide pabrik kimia sebelum keluar uang besar: saringan keselamatan & legalitas, simulasi proses terkalibrasi, BFD, dan estimasi ekonomi Kelas 5.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen bg-[#f3f4f2] text-[#1b1f1e] antialiased">
        {children}
      </body>
    </html>
  );
}
