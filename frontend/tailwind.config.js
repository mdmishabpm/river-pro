/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        abyss: {
          950: "#04080f",
          900: "#060f1c",
          850: "#081524",
          800: "#0b1a2c",
          750: "#0e2135",
          700: "#122a43",
          600: "#1a3855",
        },
        aqua: {
          100: "#d6f8ff",
          200: "#a5eeff",
          300: "#6fe3ff",
          400: "#35d5f2",
          500: "#14b3d4",
          600: "#0d8ca8",
        },
        mint: {
          300: "#7df0c4",
          400: "#3ee0a8",
          500: "#1fbd8c",
        },
        signal: {
          amber: "#fbbf24",
          rose: "#fb7185",
        },
      },
      fontFamily: {
        display: ["Instrument Serif", "Georgia", "serif"],
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        panel:
          "0 28px 70px -40px rgba(0,0,0,.95), inset 0 1px 0 rgba(255,255,255,.045)",
        lift:
          "0 36px 80px -44px rgba(0,0,0,.98), 0 0 0 1px rgba(53,213,242,.16), inset 0 1px 0 rgba(255,255,255,.06)",
        glow: "0 0 28px -8px rgba(53,213,242,.5)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-in-left": {
          "0%": { opacity: "0", transform: "translateX(-18px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(.7)", opacity: ".65" },
          "70%": { transform: "scale(2.1)", opacity: "0" },
          "100%": { transform: "scale(2.1)", opacity: "0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-9px)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
        aurora: {
          "0%": { transform: "translate3d(-4%, -2%, 0) scale(1)" },
          "50%": { transform: "translate3d(3%, 4%, 0) scale(1.12)" },
          "100%": { transform: "translate3d(-2%, 1%, 0) scale(1.04)" },
        },
        "bar-grow": {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up .6s cubic-bezier(.22,1,.36,1) both",
        "fade-in": "fade-in .5s ease both",
        "slide-in-left": "slide-in-left .45s cubic-bezier(.22,1,.36,1) both",
        "pulse-ring": "pulse-ring 2.6s cubic-bezier(.22,1,.36,1) infinite",
        float: "float 8s ease-in-out infinite",
        shimmer: "shimmer 1.9s infinite",
        "spin-slow": "spin-slow 12s linear infinite",
        aurora: "aurora 22s ease-in-out infinite alternate",
        "bar-grow": "bar-grow .9s cubic-bezier(.22,1,.36,1) both",
      },
    },
  },
  plugins: [],
};
