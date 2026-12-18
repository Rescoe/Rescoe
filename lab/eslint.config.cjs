// Local cross-repository check. Uses the toolchain already installed in Néo.
module.exports = [
  {
    files: ["**/*.ts", "**/*.tsx", "**/*.cjs"],
    languageOptions: {
      parser: require("../../Neo-Rescoe/node_modules/@typescript-eslint/parser/dist/index.js"),
    },
    rules: Object.fromEntries(
      [
        "no-dupe-keys",
        "no-dupe-else-if",
        "no-unreachable",
        "no-fallthrough",
        "no-unsafe-finally",
        "valid-typeof",
        "no-constant-binary-expression",
        "no-self-assign",
        "no-promise-executor-return",
        "no-async-promise-executor",
        "no-unsafe-optional-chaining",
        "no-loss-of-precision",
        "no-duplicate-case",
        "no-cond-assign",
        "no-compare-neg-zero",
        "use-isnan",
      ].map((rule) => [rule, "error"]),
    ),
  },
];
