/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    // Paleta moderna azul/branco. Os nomes antigos (primary/magenta/lavender)
    // foram mantidos como apelidos para não quebrar as classes existentes;
    // todos os valores agora são tons de azul/slate.
    colors: { primary: "#2563EB", primaryDark: "#1D4ED8", magenta: "#2563EB", navy: "#0F172A", bgsoft: "#F4F7FC", lavender: "#EFF6FF", muted: "#64748B" },
    fontFamily: { sans: ["Montserrat", "Poppins", "system-ui", "sans-serif"] },
    borderRadius: { card: "12px" }
  } },
  plugins: []
};
