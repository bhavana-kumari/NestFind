
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1C1915",
        muted: "#5F584E",
        paper: "#F4F0E8",
        card: "#FBF8F3",
        line: "#E4DCD0",

        forest: {
          50: "#edf4ef",
          100: "#DCE8DF",
          200: "#c5d8ca",
          300: "#9dbda7",
          400: "#77a184",
          500: "#568366",
          600: "#37694c",
          700: "#1E5C3A",
          800: "#174A2F",
          900: "#123824",
        },
      },

      fontFamily: {
        // Preserve your existing font definitions here.
      },
    },
  },
};
