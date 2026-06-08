// @ts-check
const eslint = require("@eslint/js");
const { defineConfig } = require("eslint/config");
const tseslint = require("typescript-eslint");
const angular = require("angular-eslint");

module.exports = defineConfig([
  // Suppress "unused eslint-disable directive" warnings — we use proactive
  // template-level disables that cover all a11y rules in one comment.
  {
    linterOptions: {
      reportUnusedDisableDirectives: "off",
    },
  },

  // Ignore macOS duplicate files/directories (" 2" copies)
  {
    ignores: [
      "**/* 2/**",
      "**/* 2.ts",
      "**/* 2.html",
    ],
  },

  {
    files: ["**/*.ts"],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      // ── Angular selector rules ────────────────────────────────────────────
      "@angular-eslint/directive-selector": [
        "warn",
        { type: "attribute", prefix: "nk", style: "camelCase" },
      ],
      "@angular-eslint/component-selector": [
        "warn",
        { type: "element", prefix: "nk", style: "kebab-case" },
      ],

      // ── Migration suggestions: off until team schedules migration sprint ──
      // prefer-inject:      constructor DI → inject()  (ng generate @angular/core:inject)
      // prefer-standalone:  NgModule components → standalone  (ng generate @angular/core:standalone)
      "@angular-eslint/prefer-inject": "off",
      "@angular-eslint/prefer-standalone": "off",

      // ── Boilerplate lifecycle methods — keep empty ngOnInit for interface ─
      "@angular-eslint/no-empty-lifecycle-method": "off",
      "@typescript-eslint/no-empty-function": "off",

      // ── Stylistic: off ────────────────────────────────────────────────────
      "@typescript-eslint/no-inferrable-types": "off",
      "@typescript-eslint/consistent-generic-constructors": "off",

      // ── Type safety: warn (track debt without blocking CI) ────────────────
      "@typescript-eslint/no-explicit-any": "warn",

      // ── Real bugs: keep as errors ─────────────────────────────────────────
      "@typescript-eslint/no-unused-vars": [
        "error",
        { "argsIgnorePattern": "^_", "caughtErrorsIgnorePattern": "^_", "varsIgnorePattern": "^_" }
      ],
      "@angular-eslint/no-output-native": "error",
    },
  },
  {
    files: ["**/*.html"],
    extends: [
      angular.configs.templateRecommended,
      // templateAccessibility excluded — ~300 label/click/focus issues tracked
      // as accessibility debt. Enable when accessibility sprint is scheduled.
    ],
    rules: {
      // Migration suggestion: *ngIf/*ngFor → @if/@for (ng generate @angular/core:control-flow)
      "@angular-eslint/template/prefer-control-flow": "off",

      // Accessibility debt — warn, not block CI
      "@angular-eslint/template/label-has-associated-control": "warn",
      "@angular-eslint/template/click-events-have-key-events": "warn",
      "@angular-eslint/template/interactive-supports-focus": "warn",
    },
  }
]);
