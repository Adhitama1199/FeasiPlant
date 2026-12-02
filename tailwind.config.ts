import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        fp: {
          bg: "#f3f4f2",
          surface: "#ffffff",
          border: "#dee1df",
          ink: "#1b1f1e",
          muted: "#5f6462",
          mint: "#6acca4",
          mintSoft: "#e3f5ec",
          mintDeep: "#1e7a57",
          mintLight: "#8fdcbc",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
