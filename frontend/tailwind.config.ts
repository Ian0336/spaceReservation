import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        chart: {
          1: "var(--chart-1)",
          2: "var(--chart-2)",
          3: "var(--chart-3)",
          4: "var(--chart-4)",
          5: "var(--chart-5)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        // 左右擺動 + 微傾斜（不旋轉）
        'search-sway': {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-6%)' },
          '75%': { transform: 'translateX(6%)' },
        },
        'search-tilt': {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-6deg)' },
          '75%': { transform: 'rotate(6deg)' },
        },
    
        // 地圖背景平移（輕微）
        'map-pan': {
          '0%':   { transform: 'translate3d(0,0,0)' },
          '80%':  { transform: 'translate3d(-6%, -6%, 0)' },
          '100%': { transform: 'translate3d(0,0,0)' },
        },
    
        // 鏡面掃描光帶
        'sweep-move': {
          '0%':   { transform: 'translateX(-60%)' },
          '100%': { transform: 'translateX(160%)' },
        },
    
        // 底下三個跳動點
        'search-blink': {
          '0%, 100%': { opacity: '0.2' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'search-sway': 'search-sway 1.8s ease-in-out infinite',
        'search-tilt': 'search-tilt 1.8s ease-in-out infinite',
        'map-pan': 'map-pan 6s ease-in-out infinite',
        'sweep-move': 'sweep-move 1.8s ease-in-out infinite',
        'search-blink': 'search-blink 1.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;
