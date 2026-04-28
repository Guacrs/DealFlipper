import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlipScope Underwriting",
  description: "Local-first real estate underwriting and lead discovery platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
