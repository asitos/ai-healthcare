import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#e6edef",
        muted: "#9eacb0",
        canvas: "#0b1114",
        forest: "#65d8b5",
        mint: "#1b302c",
        line: "#2b393d",
      },
      boxShadow: {
        card: "0 8px 26px rgba(0, 0, 0, 0.18)",
      },
      borderRadius: {
        md: "0.3rem",
        lg: "0.375rem",
        xl: "0.5rem",
        "2xl": "0.625rem",
      },
    },
  },
  plugins: [],
};

export default config;
