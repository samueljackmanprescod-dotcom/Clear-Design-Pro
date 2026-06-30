import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "brand-black": "#0a0a0a",
        "brand-charcoal": "#161616",
        "brand-gold": "#d4af37",
      },
    },
  },
  // The site is styled with hand-written CSS (globals.css). Disable Preflight
  // so Tailwind's reset can't alter that design. Utilities stay available for
  // future shadcn-style components.
  corePlugins: { preflight: false },
  plugins: [],
};

export default config;
