import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};
import { EB_Garamond, Inter } from "next/font/google";
import AppShell from "./components/AppShell";
import { Toaster } from "sonner";
import JsonLd from "./components/JsonLd";
import GoogleAnalytics from "./components/GoogleAnalytics";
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://ai-project-pearl-theta.vercel.app"),
  title: {
    default: "GradPath AI",
    template: "%s | GradPath AI",
  },
  description: "Your AI-powered academic strategist for GTU engineering students.",
  keywords: ["AI", "Academic", "Study", "Education", "Learning", "Research", "GTU"],
  openGraph: {
    title: "GradPath AI",
    description: "Your AI-powered academic strategist for GTU engineering students.",
    images: ["/api/og"],
  },
  twitter: {
    card: "summary_large_image",
    title: "GradPath AI",
    description: "Your AI-powered academic strategist for GTU engineering students.",
    images: ["/api/og"],
  },
};

const orgSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "GradPath AI",
  "url": "https://TODO(gradpath-domain).com",
  "logo": "https://TODO(gradpath-domain).com/logo.png",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "TODO(gradpath): confirm",
  },
};

/* Inline script to set theme before paint — default to light mode */
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(!t){t='light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" className={`${ebGaramond.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <JsonLd data={orgSchema} />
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
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? ""} />
        <AppShell>{children}</AppShell>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}

