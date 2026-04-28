import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlipScope",
  description: "Local-first house flip deal analysis.",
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
