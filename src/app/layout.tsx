import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@/app/globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "FaultLine — Prerequisite Fault-Graph Diagnostic",
  description: "ConstructEd 2026 — CS/Math misconception diagnostic engine with prerequisite fault graphs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} bg-slate-50 text-slate-900 overflow-x-hidden`}>
        {children}
      </body>
    </html>
  );
}
