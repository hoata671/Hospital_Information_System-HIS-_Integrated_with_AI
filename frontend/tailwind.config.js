/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        admin: {
          dark: "#0B1739",
          darkSoft: "#12214D",
          light: "#F3F6FB",
          border: "#E2E8F0",
          primary: "#2563EB",
        },
      },
      borderRadius: {
        xl2: "14px",
      },
      boxShadow: {
        card: "0 8px 24px rgba(15, 23, 42, 0.06)",
      },
    },
  },
  plugins: [],
};
