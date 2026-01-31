import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "@/components/auth/SessionProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Header } from "@/components/layout/Header";
import { FloatingChatBot } from "@/components/chat";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CV Reviewer",
  description: "AI-powered CV review and analysis",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <Header />
            {children}
            <FloatingChatBot />
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
