import "./globals.css";
import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
export const metadata: Metadata = { title: "Oraldents | ERP", description: "ERP de gestão odontológica Oraldents" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="pt-BR" className={sans.variable}><body>{children}</body></html>);
}
