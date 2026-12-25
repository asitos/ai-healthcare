import type { Metadata } from "next";
import { Fraunces, Hanken_Grotesk } from "next/font/google";
import Script from "next/script";
import { FloatingAssistant } from "@/components/floating-assistant";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["300", "400"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-grotesque",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MediBot | Your healthcare, made clearer",
  description:
    "Find trusted care, understand treatment costs, and plan your next steps with MediBot.",
};

const themeInitScript = `(function(){try{var s=localStorage.getItem("medibot-theme");var t=s==="dark"||s==="light"?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fraunces.variable} ${hankenGrotesk.variable}`}
    >
      <body suppressHydrationWarning className="font-body antialiased">
        <Script id="medibot-theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        {children}
        <FloatingAssistant />
      </body>
    </html>
  );
}
