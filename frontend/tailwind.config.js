
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        river: {
          navy: "#071827",
          panel: "#10283A",
          cyan: "#35D5F2",
          green: "#31D6A0",
        },
      },
    },
  },
  plugins: [],
};
