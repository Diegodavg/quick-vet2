import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#10211f",
        field: "#f4f8f7",
        panel: "#ffffff",
        graphite: "#1d2935",
        moss: "#1f7a5f",
        mint: "#dff4eb",
        river: "#0f6d7a",
        aqua: "#e2f7f8",
        amber: "#b87514",
        rose: "#b4233c",
        night: "#0b1716",
      },
      boxShadow: {
        soft: "0 18px 45px rgba(16, 33, 31, 0.10)",
        lift: "0 22px 80px rgba(15, 109, 122, 0.16)",
      },
    },
  },
  plugins: [],
};

export default config;
