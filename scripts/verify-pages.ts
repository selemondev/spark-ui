import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const dist = new URL("../docs/.vitepress/dist/", import.meta.url);
const guide = "/content/guide/getting-started/installation";
const catalog = "/.well-known/api-catalog";
const checks = [
  ["/", "text/html", "/index.html"],
  [`${guide}.html`, "text/html", `${guide}.html`],
  [`${guide}.html`, "text/markdown", `/_markdown${guide}.md`],
  [catalog, "application/linkset+json", catalog],
] as const;

for (const [path, accept, file] of checks) {
  const expected = readFileSync(new URL(`.${file}`, dist));
  const url = `https://ui.selemon.dev${path}`;

  // A new Pages deployment can take a few seconds to reach the custom domain.
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { Accept: accept },
        redirect: "manual",
        signal: AbortSignal.timeout(10_000),
      });
      const type = response.headers.get("content-type")?.split(";")[0];
      if (response.status !== 200 || type !== accept) {
        throw new Error(`Expected 200 ${accept} at ${url}, got ${response.status} ${type}`);
      }
      if (!expected.equals(new Uint8Array(await response.arrayBuffer()))) {
        throw new Error(`${url} differs from the build artifact ${file}`);
      }
      console.log(`Verified ${url} (${accept})`);
      break;
    } catch (error) {
      if (attempt === 6) throw error;
      console.warn(`Retrying ${url} (${accept})`, error);
      await delay(5000);
    }
  }
}
