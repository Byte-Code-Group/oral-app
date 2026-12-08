/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: { primary: "#5E0070", primaryDark: "#4A0058", magenta: "#EF0077", magentagrad: "#C00485", navy: "#12203A", bgsoft: "#F8FAFF", lavender: "#F1F5FE", muted: "#8A8A8A" },
    fontFamily: { sans: ["Montserrat", "Poppins", "system-ui", "sans-serif"] },
    borderRadius: { card: "8px" }
  } },
  plugins: []
};
