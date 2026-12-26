import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        heading: ["Cairo", "IBM Plex Sans Arabic", "system-ui", "sans-serif"],
        body: ["IBM Plex Sans Arabic", "Cairo", "system-ui", "sans-serif"],
      },
      colors: {
        ink: {
          DEFAULT: "#0f1115",
          soft: "#1c1f27",
          muted: "#5b6070",
        },
        paper: {
          DEFAULT: "#faf8f3",
          soft: "#f2efe7",
          line: "#e6e1d6",
        },
        brand: {
          50: "#f0f0ff",
          100: "#e4e3ff",
          200: "#cdccff",
          300: "#aaa6ff",
          400: "#8378ff",
          500: "#6a52ff",
          600: "#5a33f7",
          700: "#4c22e0",
          800: "#3f1db6",
          900: "#351b92",
        },
        glow: {
          DEFAULT: "#ffb547",
          soft: "#ffd798",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,17,21,.04), 0 8px 24px -12px rgba(15,17,21,.18)",
        lift: "0 24px 48px -24px rgba(90,51,247,.45)",
        hard: "6px 6px 0 0 #0f1115",
      },
      borderRadius: { xl2: "1.25rem", xl3: "1.75rem" },
      keyframes: {
        rise: { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        shimmer: { "0%": { backgroundPosition: "200% 0" }, "100%": { backgroundPosition: "-200% 0" } },
        pulseDot: { "0%,100%": { opacity: "1" }, "50%": { opacity: ".35" } },
        progress: { "0%": { width: "0%" }, "100%": { width: "100%" } },
        wave: { "0%,100%": { transform: "scaleY(.35)" }, "50%": { transform: "scaleY(1)" } },
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(50%)" } },
      },
      animation: {
        rise: "rise .7s cubic-bezier(.2,.8,.2,1) both",
        float: "float 5s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
        pulseDot: "pulseDot 1.6s ease-in-out infinite",
        progress: "progress 6s ease-in-out infinite",
        wave: "wave 1.1s ease-in-out infinite",
        marquee: "marquee 40s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
