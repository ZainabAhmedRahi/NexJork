import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Jade — primary brand color. Replaces the stock indigo/violet default.
        brand: {
          50: "#F0F9F7",
          100: "#DDF4EE",
          200: "#B8EADE",
          300: "#86DFC9",
          400: "#4BD2B0",
          500: "#28AF8D",
          600: "#1A7F66",
          700: "#146B55",
          800: "#0F5241",
          900: "#0A3D31",
          950: "#06281F",
        },
        // Coral — secondary accent for highlights, gradients, premium/CTA moments.
        accent: {
          50: "#FDF0EC",
          100: "#FBDED5",
          200: "#F6BEAC",
          300: "#F0957A",
          400: "#ED6C45",
          500: "#EC4613",
          600: "#BD380F",
          700: "#952E0F",
          800: "#70260F",
          900: "#4D1D0F",
          950: "#31150C",
        },
        // Sky — categorical color (e.g. people/users), distinct from generic blue.
        sky: {
          50: "#EEF7FC",
          100: "#D8EEF8",
          200: "#B3DCEF",
          300: "#82C4E3",
          400: "#49A8D4",
          500: "#2983AE",
          600: "#1E6485",
          700: "#174F69",
          800: "#113C50",
          900: "#0C2C3B",
          950: "#071D27",
        },
        // Plum — categorical color (e.g. companies/orgs), distinct from generic purple.
        plum: {
          50: "#FAEFFA",
          100: "#F4DCF4",
          200: "#E8BAE8",
          300: "#D78ED7",
          400: "#C45AC4",
          500: "#9C3A9C",
          600: "#782B78",
          700: "#5E215E",
          800: "#481948",
          900: "#361136",
          950: "#230B23",
        },
        // Neutral scale re-tinted with a whisper of jade instead of flat gray,
        // so light + dark surfaces feel intentional rather than default Tailwind gray.
        gray: {
          50: "#FAFCFC",
          100: "#F3F7F6",
          200: "#E2E9E8",
          300: "#CDD6D5",
          400: "#9CABA9",
          500: "#6C7F7D",
          600: "#4F5F5D",
          700: "#3C4948",
          800: "#27302F",
          900: "#191F1F",
          950: "#0E1312",
        },
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "system-ui", "sans-serif"],
      },
      animation: {
        "fade-in": "fadeIn 0.2s ease-in-out",
        "slide-up": "slideUp 0.3s ease-out",
      },
      keyframes: {
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
      },
    },
  },
  plugins: [],
};

export default config;
