import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // docs/DESIGN.md 2장 기준. 500이 기준색(CORE), 600은 호버, 700은 눌림 상태입니다.
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7fe',
          200: '#c7d5fd',
          300: '#9dbbfd',
          400: '#5b82fa',
          DEFAULT: '#1741f9',
          500: '#1741f9',
          600: '#0f34d4',
          700: '#0c28a8',
          800: '#091f7d',
          900: '#061557',
          950: '#030b2e',
        },
        urgent: {
          50: '#fff7ed',
          100: '#ffedd5',
          200: '#fed7aa',
          300: '#fdba74',
          400: '#fb7d3b',
          DEFAULT: '#f96017',
          500: '#f96017',
          600: '#d8470a',
          700: '#ab3509',
          800: '#7c2709',
          900: '#531a06',
          950: '#300e03',
        },
        surge: {
          50: '#fff1f3',
          100: '#ffe1e6',
          200: '#ffc7d1',
          300: '#ffa1b2',
          400: '#fb4d6e',
          DEFAULT: '#f91740',
          500: '#f91740',
          600: '#d4092f',
          700: '#aa0929',
          800: '#7a0c23',
          900: '#520817',
          950: '#30040d',
        },
        past: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#38cb89',
          DEFAULT: '#10b968',
          500: '#10b968',
          600: '#089a54',
          700: '#057a42',
          800: '#045e33',
          900: '#033f22',
          950: '#022413',
          neon: '#17f960',
        },
        // 진행률 끝단 도트의 발광색 (docs/DESIGN.md 2.1, 6.5)
        glow: {
          DEFAULT: '#06b6d4',
          soft: '#38bdf8',
        },
        // 배경·표면 이름 (docs/DESIGN.md 2.4)
        canvas: '#f8fafc',
        surface: '#ffffff',
        sub: '#f1f5f9',
        'surface-hover': '#f5f7fa',
        'surface-overlay': 'rgba(255, 255, 255, 0.9)',
        selection: 'rgb(238 242 255 / 70%)',
        // 막대 바탕·칩·오버레이·차트 이름 (docs/DESIGN.md 2.4). 배경·fill·stroke에도 쓰는 중립색입니다.
        track: { DEFAULT: '#e2e8f0', strong: '#cbd5e1' },
        overlay: '#0f172a',
        chart: { label: '#94a3b8', axis: '#64748b' },
      },
      // 글자·테두리 역할 이름 (docs/DESIGN.md 2.4). 값은 slate와 같지만 역할로 부릅니다.
      // 테두리의 default는 반드시 소문자입니다. 대문자 DEFAULT로 바꾸면 `border`만 쓴 모든 곳의 색이 바뀝니다.
      textColor: {
        heading: '#0f172a',
        body: '#334155',
        secondary: '#475569',
        muted: '#64748b',
        disabled: '#94a3b8',
      },
      borderColor: {
        default: '#e2e8f0',
        light: '#f1f5f9',
        hover: '#cbd5e1',
        strong: '#94a3b8',
        'action-hover': '#d8e0ea',
      },
      fontFamily: {
        jeju: ['JejuMyeongjo', 'serif'],
        sans: [
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      borderRadius: {
        DEFAULT: '4px',
        lg: '8px',
        xl: '12px',
        full: '9999px',
      },
      boxShadow: {
        '2xs': '0 1px 2px rgba(15, 23, 42, 0.04)',
        xs: '0 1px 3px rgba(15, 23, 42, 0.05)',
        'control-selected': '0 1px 2px #0f172a0d',
        primary: '0 1px 2px #1741f926',
        popover: '0 12px 36px rgb(15 23 42 / 12%)',
        floating: '0 8px 30px rgba(15, 23, 42, 0.08)',
        // 진행률 끝단 도트의 발광 (docs/DESIGN.md 6.5)
        'glow-tip': '0 0 12px #06b6d4, 0 0 4px #38bdf8',
      },
    },
  },
  plugins: [],
};
export default config;
