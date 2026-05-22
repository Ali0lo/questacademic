/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./types/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-cinzel)", "Georgia", "serif"],
        body:    ["var(--font-crimson)", "Georgia", "serif"],
      },
      colors: {
        slate: {
          950: "#020817",
        },
      },
      animation: {
        "fade-up":      "fade-up 0.4s ease-out both",
        "pulse-glow":   "pulse-glow 2s ease-in-out infinite",
        "float":        "float 3s ease-in-out infinite",
        "spin-slow":    "spin-slow 8s linear infinite",
        "level-burst":  "level-up-burst 0.5s ease-out both",
        "shimmer":      "shimmer 3s linear infinite",
      },
    },
  },
  plugins: [],
};
