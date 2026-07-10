import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Huey Workspace",
  description: "A unified creative workspace for college student artists",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
