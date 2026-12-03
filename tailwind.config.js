/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      boxShadow: {
        soft_yellow: "0px 4px 8px rgba(191, 163, 64, 0.8)",
      },
      backgroundColor: {
        prime: {
          "yellow": "#FDB913",
          "blue": "#0B3270",
        },
        dirty: {
          "white": "F3F6FB",
        }
      },
      colors: {
        prime: {
          "yellow": "#FDB913",
          "blue": "#0B3270",
        },
      }
    },
  },
  plugins: [],
}