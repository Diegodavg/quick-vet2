import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17201a",
        field: "#f7f8f5",
        moss: "#315f47",
        mint: "#dcefe4",
        river: "#2c6b72",
        amber: "#c27a28",
        rose: "#9f3b4a",
      },
      boxShadow: {
        soft: "0 16px 40px rgba(23, 32, 26, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
