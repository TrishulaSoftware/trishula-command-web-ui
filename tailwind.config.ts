import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#070b14",
        panel: "#0d1424",
        surface: "#121c33",
        border: "#1f2e4d",
        accent: "#38bdf8",
        emerald: "#10b981",
        amber: "#f59e0b",
        crimson: "#ef4444",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
