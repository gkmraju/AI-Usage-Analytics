import esbuild from "esbuild";

await esbuild.build({
  entryPoints: ["src/extension.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: "dist/extension.cjs",
  external: ["vscode", "better-sqlite3"],
  sourcemap: true,
  target: "node20"
});
