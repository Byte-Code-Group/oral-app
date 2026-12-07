
import "./globals.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Oraldents | ERP Codefy", description: "ERP Codefy para Oraldents" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="pt-BR"><body>{children}</body></html>);
}
