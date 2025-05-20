import pluginVue from "eslint-plugin-vue";
import prettierConfig from "@vue/eslint-config-prettier";
import globals from "globals";
import unusedImports from "eslint-plugin-unused-imports";
import {
  defineConfigWithVueTs,
  vueTsConfigs,
} from "@vue/eslint-config-typescript";
import { globalIgnores } from "eslint/config";
import pluginImport from "eslint-plugin-import";
import pluginSecurity from "eslint-plugin-security";
import pluginUnicorn from "eslint-plugin-unicorn";
import pluginSonar from "eslint-plugin-sonarjs";
import pluginPrettier from "eslint-plugin-prettier/recommended";
export default defineConfigWithVueTs([
  pluginVue.configs["flat/recommended"],
  vueTsConfigs.recommended,
  prettierConfig,
  pluginPrettier,
  globalIgnores(["node_modules/", "dist/", ".idea/", "src/components/ui"]),

  {
    plugins: {
      import: pluginImport,
      security: pluginSecurity,
      unicorn: pluginUnicorn,
      sonarjs: pluginSonar,
      "unused-imports": unusedImports,
    },
    languageOptions: {
      sourceType: "module",
      globals: globals.browser,
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "prettier/prettier": "warn",

      "vue/multi-word-component-names": "off",
      "vue/no-mutating-props": "error",
      "vue/require-default-prop": "off",
      "vue/block-lang": "off",

      "import/order": [
        "warn",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            "parent",
            "sibling",
            "index",
          ],
          "newlines-between": "always",
        },
      ],
      "import/no-unresolved": "off",
      "import/no-extraneous-dependencies": "off",

      "security/detect-object-injection": "off",
      "security/detect-non-literal-fs-filename": "warn",

      "unicorn/filename-case": [
        "warn",
        {
          cases: {
            kebabCase: true,
            pascalCase: true,
          },
        },
      ],
      "unicorn/no-abusive-eslint-disable": "error",
      "unicorn/prefer-query-selector": "warn",

      "sonarjs/no-duplicate-string": "warn",
      "sonarjs/no-identical-functions": "warn",
      "sonarjs/no-collapsible-if": "warn",
    },
  },
]);
