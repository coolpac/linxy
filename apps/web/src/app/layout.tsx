import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { ThemeProvider } from "../providers/ThemeProvider";
import { QueryProvider } from "../providers/QueryProvider";
import { TelegramCompat } from "@/components/TelegramCompat";
import { DebugConsole } from "@/components/DebugConsole";

export const metadata: Metadata = {
  title: "Linxy",
  description: "Telegram Mini App landing builder"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
        <QueryProvider>
          <ThemeProvider>
            <TelegramCompat />
            <DebugConsole />
            {children}
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}



