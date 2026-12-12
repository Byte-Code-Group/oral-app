/** @type {import('tailwindcss').Config} */
// Tokens visuais do Oraldents — espelham as variáveis de globals.css.
// Cor, raio, sombra e tamanho de texto fora daqui é divergência.
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: {
      primary: "#2563EB", primaryDark: "#1D4ED8", navy: "#0F172A",
      bgsoft: "#F4F7FC", lavender: "#EFF6FF", muted: "#64748B",
      brand: { 50: "#EFF6FF", 100: "#DBEAFE", 200: "#BFDBFE", 300: "#93C5FD", 400: "#60A5FA", 500: "#3B82F6", 600: "#2563EB", 700: "#1D4ED8", 800: "#1E40AF", 900: "#1E3A8A" },
    },
    fontFamily: { sans: ["Montserrat", "Poppins", "system-ui", "-apple-system", "Segoe UI", "sans-serif"] },
    fontSize: {
      micro: ["11px", "16px"],
      small: ["13px", "18px"],
    },
    borderRadius: { card: "16px", control: "12px", small: "10px" },
    boxShadow: {
      card: "0 1px 2px rgba(15,23,42,0.05), 0 1px 3px rgba(15,23,42,0.04)",
      lift: "0 8px 24px rgba(15,23,42,0.10), 0 2px 8px rgba(37,99,235,0.08)",
      pop: "0 20px 48px rgba(15,23,42,0.18)",
      brand: "0 4px 14px rgba(37,99,235,0.28)",
    },
  } },
  plugins: []
};
