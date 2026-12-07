/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: {
    colors: { primary: "#6A1B6E", primaryDark: "#660066", magenta: "#E91E63", magentagrad: "#E91E8C", navy: "#12203A", bgsoft: "#F8F8F8", muted: "#8A8A8A" },
    fontFamily: { sans: ["Montserrat", "Poppins", "system-ui", "sans-serif"] },
    borderRadius: { card: "10px" }
  } },
  plugins: []
};
