/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: {
      primary: "#2563EB", primaryDark: "#1D4ED8", magenta: "#2563EB", navy: "#0F172A",
      bgsoft: "#F3F6FB", lavender: "#EFF6FF", muted: "#64748B",
      brand: { 50: "#EFF6FF", 100: "#DBEAFE", 500: "#2563EB", 600: "#2563EB", 700: "#1D4ED8", 800: "#1E40AF" },
    },
    fontFamily: { sans: ["Montserrat", "Poppins", "system-ui", "sans-serif"] },
    borderRadius: { card: "16px" },
    boxShadow: {
      card: "0 1px 2px rgba(15,23,42,0.05), 0 1px 3px rgba(15,23,42,0.04)",
      lift: "0 8px 24px rgba(15,23,42,0.10), 0 2px 8px rgba(37,99,235,0.08)",
      pop: "0 20px 48px rgba(15,23,42,0.18)",
    },
  } },
  plugins: []
};
