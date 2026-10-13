import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import remotion from "@remotion/eslint-plugin";
import tseslint from "typescript-eslint";

// Build Next.js recommended rules and an "off" map for overrides
const nextRecommended = nextPlugin.configs.recommended ?? { rules: {} };
const nextRecommendedRules = nextRecommended.rules ?? {};
const offNextRules = Object.fromEntries(
  Object.keys(nextRecommendedRules).map((k) => [k, "off"]),
);

export default [
  // Global ignores
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      // Hors du logiciel : projet séparé, outils, médias, fichiers de travail locaux et exemples
      // des skills tiers (.agents). Mesuré avec l'ancienne config : workspace/cache (118 Mo de
      // bundles Remotion générés) > 150 s à lui seul, cause du lint de plus de 15 min ;
      // dotendi-web : 6 s (ESLint ignore déjà tous les node_modules).
      ".agents/**",
      "dotendi-web/**",
      "whisper.cpp/**",
      "models/**",
      "workspace/**",
      ".superpowers/**",
      "public/assets/.cache/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "next.config.js",
      "deploy.mjs",
    ],
  },
  // Base JS recommended
  js.configs.recommended,
  // TypeScript recommended (non type-checked for speed/simplicity)
  ...tseslint.configs.recommended,
  // Next.js recommended rules applied to app code
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    plugins: { "@next/next": nextPlugin },
    rules: {
      ...nextRecommendedRules,
    },
  },
  // Remotion rules applied only to remotion files
  {
    files: ["src/remotion/**"],
    ...remotion.flatPlugin,
    rules: {
      ...remotion.flatPlugin.rules,
    },
  },
  // Disable all Next.js rules within remotion files
  {
    files: ["src/remotion/**"],
    rules: {
      ...offNextRules,
    },
  },
];
