import type { Metadata } from "next";
import { EB_Garamond, Inter } from "next/font/google";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import { Toaster } from "sonner";
import "./globals.css";
import "./layout-shell.css";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-serif",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "GradPath AI",
  description: "Your AI-powered academic strategist for GTU engineering students.",
  keywords: ["AI", "Academic", "Study", "Education", "Learning", "Research", "GTU"],
};

/* Inline script to set theme before paint — prevents FOUC */
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(!t){t=window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${ebGaramond.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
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
        <div className="gradpath-shell">
          <Sidebar />
          <main className="gradpath-main">
            <TopBar />
            {children}
          </main>
        </div>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
