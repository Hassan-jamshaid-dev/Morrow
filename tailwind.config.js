/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ivory: "#F8F5EF",
        sand: "#EAE3D8",
        lavender: "#B8A6D9",
        mist: "#8C9FC5",
        sage: "#A9B99A",
        terracotta: "#D9A77E",
        plum: "#494454",
      },
      fontFamily: {
        brand: ["Fraunces_600SemiBold"],
        heading: ["Fraunces_500Medium"],
        body: ["Nunito_400Regular"],
        "body-medium": ["Nunito_500Medium"],
        "body-semibold": ["Nunito_600SemiBold"],
        "body-bold": ["Nunito_700Bold"],
      },
    },
  },
  plugins: [],
};
