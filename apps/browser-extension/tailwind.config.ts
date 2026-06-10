import type { Config } from "tailwindcss";

export default {
  content: [
    "./popup.html",
    "./options.html",
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {}
  },
  plugins: []
} satisfies Config;
