import type { Config } from "tailwindcss";
import designTokens from "./tailwind.design.json";

type FontSizeTuple = [
  string,
  { lineHeight?: string; letterSpacing?: string; fontWeight?: string | number },
];

const tokenVarColors = Object.fromEntries(
  Object.keys(designTokens.colors).map((name) => [
    name,
    `rgb(var(--rgb-${name}) / <alpha-value>)`,
  ]),
);

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      ...designTokens,
      fontSize: designTokens.fontSize as unknown as Record<string, FontSizeTuple>,
      colors: {
        ...tokenVarColors,
        muted: "rgb(var(--rgb-ash) / <alpha-value>)",
        line: "rgb(var(--rgb-hairline) / <alpha-value>)",
        mint: "rgb(var(--rgb-sage-pale) / <alpha-value>)",
        "forest-band": designTokens.colors.forest,
        "clay-band": designTokens.colors.clay,
        "espresso-fixed": designTokens.colors.espresso,
      },
      borderRadius: {
        ...designTokens.borderRadius,
        xl: "12px",
        "2xl": "24px",
        showcase: "40px",
      },
      boxShadow: {
        card: "0 4px 20px rgba(28, 27, 26, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
