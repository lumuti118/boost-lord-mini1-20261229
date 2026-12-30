// Copy the entry's POSTS.json into the directory the harness asks for.
// Only Node built-ins are used, so `node main.ts` runs without a build step.
import { copyFileSync, existsSync, mkdirSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";

const botDir = resolve(process.env.MAKEFUN_BOT_DIR || ".");
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");
const source = join(botDir, "POSTS.json");
const destination = join(outputDir, "POSTS.json");

if (!existsSync(source)) {
  throw new Error(`POSTS.json not found in MAKEFUN_BOT_DIR: ${botDir}`);
}

// Create the output directory (and any missing parents) before copying.
mkdirSync(outputDir, { recursive: true });

// Resolve symlinks so we do not try to copy a file onto itself.
if (realpathSync(botDir) === realpathSync(outputDir)) {
  console.log("POSTS.json already in output directory");
} else {
  copyFileSync(source, destination);
  console.log("POSTS.json copied");
}
