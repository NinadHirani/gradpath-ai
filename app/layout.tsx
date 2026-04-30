import type { Metadata } from "next";
import { EB_Garamond, Inter } from "next/font/google";
import Header from "./components/Header";
import "./globals.css";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["300", "400"],
  variable: "--font-serif",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "AI Academic Strategist",
  description: "Study smarter. Explore deeper. Your AI-powered academic companion for effective learning and research.",
  keywords: ["AI", "Academic", "Study", "Education", "Learning", "Research"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${ebGaramond.variable} ${inter.variable}`}>
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css"
        />
        <script
          defer
          src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js"
        />
        <script
          defer
          src="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/contrib/auto-render.min.js"
        />
      </head>
      <body>
        <div className="app-container">
          <Header />
          {children}
        </div>
      </body>
    </html>
  );
}
