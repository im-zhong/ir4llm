import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ErrorBoundary } from "@/components/error/ErrorBoundary";
import { Toaster } from "@/components/ui/toaster";
import { AppSidebar } from "@/components/app-sidebar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "IR4LLM - Structured LLM Execution",
  description: "Convert natural language to structured IR for controlled LLM execution with verification and constraint satisfaction",
  keywords: ["LLM", "IR4LLM", "structured reasoning", "task execution", "information retrieval"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased overflow-hidden`}
    >
      <body className="h-full flex flex-col bg-background text-foreground overflow-hidden m-0">
        <ErrorBoundary>
          <AppSidebar>
            {children}
          </AppSidebar>
        </ErrorBoundary>
        <Toaster />
      </body>
    </html>
  );
}
