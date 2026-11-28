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
        ivory: "#FAF7F2",
        "ivory-dark": "#F1ECE3",
        navy: {
          DEFAULT: "#1E2E3E",
          deep: "#16222E",
          light: "#2B4054",
        },
        gold: {
          DEFAULT: "#C5A059",
          light: "#D8BA7D",
          dark: "#A4813C",
        },
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", "'Noto Serif Thai'", "serif"],
        sans: ["'Inter'", "'Noto Sans Thai'", "sans-serif"],
        serif: ["'Noto Serif Thai'", "'Cormorant Garamond'", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
