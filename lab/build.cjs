// Isolate Next from local .env files and generated app data.
const fs = require("node:fs"),
  path = require("node:path"),
  cp = require("node:child_process");
const before = process.argv.includes("--before");
const season = process.argv.includes("--sepolia");
if(before&&season)throw Error("Choose one build profile");
const root = path.resolve(__dirname, "..");
process.chdir(root);
const out = path.resolve("isolated-build", season ? (process.argv.includes("--editor")?"editor":process.argv.includes("--workshop")?"workshop":process.argv.includes("--paper")?"paper":process.argv.includes("--origin")?"origin":process.argv.includes("--candidate")?"candidate":process.argv.includes("--preview")?"preview":"sepolia") : before ? "before" : "after");
fs.mkdirSync(out, { recursive: true });
const targets = [
  "pages",
  "src",
  "next.config.js",
  "tsconfig.json",
  "package.json",
  "public/faq",
  "public/CGU_Rescoe_17032026.pdf",
  "public/config",
  "public/visuels/origine",
];
if (season) targets.push("public/gifs/chenille_noire.gif","public/editions-2027","public/visuels","public/RESCOELight.svg","public/RescoleoptereBlanc.svg","public/favicon.ico","public/fallback-image.png");
if (before) {
  const archive = cp.execFileSync("git", ["archive", "cee6f6a", ...targets], {
    maxBuffer: 128 * 1024 * 1024,
  });
  cp.execFileSync("tar", ["-xf", "-", "-C", out], { input: archive });
} else {
  for (const file of targets) fs.cpSync(file, path.join(out, file), { recursive: true });
}
if (fs.readdirSync(out).some((f) => f.startsWith(".env"))) throw Error("Configuration réelle interdite");
const env = { NEXT_TELEMETRY_DISABLED: "1", NODE_ENV: "production" };
for (const key of [
  "SYSTEMROOT",
  "PATH",
  "TEMP",
  "TMP",
  "USERPROFILE",
  "ComSpec",
  "PATHEXT",
  "LOCALAPPDATA",
  "APPDATA",
  "WINDIR",
])
  env[key] = process.env[key];
if(season)Object.assign(env,require('./profile-season.cjs'));
const start = Date.now();
const result = cp.spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), "build"], {
  cwd: out,
  env,
  encoding: "utf8",
  maxBuffer: 16 * 1024 * 1024,
});
fs.writeFileSync(path.join(out, "build.log"), (result.stdout || "") + (result.stderr || ""));
console.log("Next build", before ? "before" : "after", result.status, Date.now() - start);
process.exitCode = result.status ?? 1;
