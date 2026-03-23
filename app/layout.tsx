import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Huddle Wealth — AI Tax Estimation",
  description: "AI-powered tax intake, extraction, and estimation for student-athletes",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background antialiased">
        <header className="border-b border-border bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <a href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-sm">
                H
              </div>
              <span className="text-lg font-semibold">Huddle Wealth</span>
            </a>
            <span className="text-xs text-muted-foreground">AI Tax Estimation Demo</span>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
        <footer className="border-t border-border mt-16">
          <div className="mx-auto max-w-5xl px-6 py-6 text-center text-xs text-muted-foreground">
            <p>This is an estimation tool for demonstration purposes only. Not a tax filing service.</p>
            <p className="mt-1">All estimates require review by a licensed CPA before filing.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
