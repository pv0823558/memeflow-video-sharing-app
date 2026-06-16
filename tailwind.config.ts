/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        memeflow: {
          purple: "#7c3aed",
          pink: "#ec4899",
          yellow: "#facc15",
          black: "#020617",
          white: "#ffffff",
        },
      },
    },
  },
  darkMode: "class",
  plugins: [],
};
