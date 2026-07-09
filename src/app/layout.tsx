import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "School Platform",
  description: "A platform for our K-12 school community.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
