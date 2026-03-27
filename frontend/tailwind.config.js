/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        table: "0 30px 80px rgba(0, 0, 0, 0.55)",
      },
    },
  },
  plugins: [],
};

