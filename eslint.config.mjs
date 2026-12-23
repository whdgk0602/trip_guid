import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // 그림은 모두 public/의 SVG(최적화 대상 아님)이거나 사용자 사진 data: URL이고,
    // 공유 카드는 html-to-image로 캡처해야 해서 일반 <img>가 맞다.
    rules: { "@next/next/no-img-element": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Design handoff reference bundle, not shipped product code.
    "MVP_DESIGN/**",
    "dailyroute-handoff/**",
    "dailyroute-handoff-final/**",
  ]),
]);

export default eslintConfig;
