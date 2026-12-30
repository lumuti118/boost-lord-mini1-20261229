// Copy the entry's POSTS.json into the directory the harness asks for.
// Only Node built-ins are used, so `node main.ts` runs without a build step.
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";

const botDir = resolve(process.env.MAKEFUN_BOT_DIR || ".");
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");
const source = join(botDir, "POSTS.json");
const destination = join(outputDir, "POSTS.json");

if (!existsSync(source)) {
  throw new Error(`POSTS.json not found in MAKEFUN_BOT_DIR: ${botDir}`);
}

// Validate the entry before touching the output directory. The file is read
// once and copied byte for byte afterwards, so validation never rewrites it.
const postUrlPattern = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;

function validatePostsJson(raw: string, file: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${file} is not valid JSON: ${reason}`);
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${file} must be a JSON object with a "posts" array`);
  }

  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    throw new Error(`${file} must contain a "posts" array`);
  }
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`${file} "posts" must contain 1 to 4 URLs, found ${posts.length}`);
  }

  let commonHandle: string | undefined;
  const seen = new Set<string>();

  for (let index = 0; index < posts.length; index++) {
    const post = posts[index];
    if (typeof post !== "string") {
      throw new Error(`${file} posts[${index}] must be a string`);
    }

    const match = postUrlPattern.exec(post);
    if (!match) {
      throw new Error(
        `${file} posts[${index}] is not an https://x.com/<handle>/status/<digits> URL: ${JSON.stringify(post)}`,
      );
    }

    const handle = match[1].toLowerCase();
    if (commonHandle === undefined) {
      commonHandle = handle;
    } else if (handle !== commonHandle) {
      throw new Error(
        `${file} posts must all come from the same handle; expected @${commonHandle}, found @${handle} in posts[${index}]`,
      );
    }

    if (seen.has(post)) {
      throw new Error(`${file} contains duplicate post URL: ${post}`);
    }
    seen.add(post);
  }
}

const rawSource = readFileSync(source, "utf8");
validatePostsJson(rawSource, source);

// Create the output directory (and any missing parents) before copying.
mkdirSync(outputDir, { recursive: true });

// Resolve symlinks so we do not try to copy a file onto itself.
if (realpathSync(botDir) === realpathSync(outputDir)) {
  console.log("POSTS.json already in output directory");
} else {
  copyFileSync(source, destination);
  console.log("POSTS.json copied");
}
