import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    // 形狀語言：全站直角、無陰影，用線條和色塊分層（不用圓角卡片）
    borderRadius: {
      none: "0",
      sm: "1px",
      DEFAULT: "2px",
      md: "2px",
      lg: "2px",
      xl: "2px",
      "2xl": "2px",
      "3xl": "2px",
      full: "2px",
    },
    boxShadow: {
      sm: "none",
      DEFAULT: "none",
      md: "none",
      lg: "none",
      xl: "none",
      "2xl": "none",
      inner: "none",
      none: "none",
    },
    extend: {
      colors: {
        purple: {
          50: "#F3F1F7",
          100: "#E7E2F1",
          400: "#6B4FB8",
          600: "#4A2D8F",
          900: "#2E1B5C",
        },
        gold: {
          50: "#FBF7E9",
          100: "#F1E6BF",
          400: "#E6C157",
          600: "#D4AF37",
          900: "#7A5C10",
        },
        // 印章紅：只用在「超級夥伴」的章
        seal: "#B4321F",
      },
      fontFamily: {
        sans: ['"PingFang TC"', '"Noto Sans TC"', '"Microsoft JhengHei"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
