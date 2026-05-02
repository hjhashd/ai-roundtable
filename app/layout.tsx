import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ChatProvider } from "@/contexts/ChatContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "AI Roundtable",
  description: "A professional hub for multiple AI experts discussion.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="antialiased">
        <LanguageProvider>
          <ThemeProvider>
            <ChatProvider>
              {children}
            </ChatProvider>
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
