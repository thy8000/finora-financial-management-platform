import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { cn } from "@/lib/utils";

import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: {
    default: "Finora — Gestão financeira para pequenos negócios",
    template: "%s | Finora",
  },
  description:
    "Centralize receitas, despesas, clientes e cobranças em um só lugar. Um SaaS de gestão financeira feito para pequenas empresas e prestadores de serviços.",
  applicationName: "Finora",
  keywords: [
    "gestão financeira",
    "SaaS financeiro",
    "controle de receitas e despesas",
    "cobranças",
    "pequenas empresas",
  ],
  authors: [{ name: "Finora" }],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Finora",
    title: "Finora — Gestão financeira para pequenos negócios",
    description:
      "Receitas, despesas, clientes e cobranças em uma plataforma simples e segura.",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={cn(geistSans.variable, geistMono.variable)}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
