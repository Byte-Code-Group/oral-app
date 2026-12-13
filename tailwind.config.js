/** @type {import('tailwindcss').Config} */
// Tokens visuais do Oraldents — espelham as variáveis de globals.css.
// Cor, raio, sombra e tamanho de texto fora daqui é divergência.
// "blue" é sobrescrito pela escala cobalto da marca: todo blue-* do app segue a paleta.
const cobalt = { 50: "#EEF3FE", 100: "#DCE6FC", 200: "#BCCEF8", 300: "#8EAEF2", 400: "#5B86EA", 500: "#3466E0", 600: "#1E54D8", 700: "#1843B3", 800: "#173A91", 900: "#172F6E", 950: "#0C1F44" };
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: {
      primary: "#1E54D8", primaryDark: "#1843B3", navy: "#0D1B33",
      bgsoft: "#F2F5F9", lavender: "#EEF3FE", muted: "#5B6B82",
      brand: cobalt, blue: cobalt,
    },
    fontFamily: { sans: ["var(--font-sans)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"] },
    fontSize: {
      micro: ["11px", "16px"],
      small: ["13px", "18px"],
    },
    borderRadius: { card: "14px", control: "10px", small: "8px" },
    boxShadow: {
      card: "0 1px 0 rgba(13,27,51,0.04)",
      lift: "0 10px 28px -12px rgba(13,27,51,0.22)",
      pop: "0 24px 56px -16px rgba(13,27,51,0.30), 0 2px 6px rgba(13,27,51,0.06)",
      brand: "0 1px 0 rgba(12,31,68,0.18)",
    },
  } },
  plugins: []
};
