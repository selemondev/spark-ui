import { expect, it, vi } from "vite-plus/test";
import { onRequest } from "../functions/_middleware";

function serve(path: string, accept = "text/html", method = "GET") {
  const request = new Request(`https://ui.selemon.dev${path}`, { headers: { accept }, method });
  const fetch = vi.fn(async (input: string | Request) => {
    const url = new URL(typeof input === "string" ? input : input.url);
    if (url.pathname.includes("missing")) return new Response(null, { status: 404 });
    return new Response(url.pathname, { headers: { "X-Test-Asset": url.pathname } });
  });
  const next = vi.fn(async () => new Response("Static page"));
  return { response: onRequest({ request, env: { ASSETS: { fetch } }, next }), fetch, next };
}

it("serves existing VitePress links without sending browsers through extension redirects", async () => {
  const { response } = serve("/content/components/aurora.html?test=1");
  expect((await response).headers.get("X-Test-Asset")).toBe("/content/components/aurora");
  const index = await serve("/content/guide/getting-started/index.html").response;
  expect(index.headers.get("X-Test-Asset")).toBe("/content/guide/getting-started/");
  const page = serve("/content/components/aurora");
  expect(await (await page.response).text()).toBe("Static page");
  expect(page.fetch).not.toHaveBeenCalled();
});

it("returns Markdown from the same deployment for component pages and guide indexes", async () => {
  for (const [path, expected] of [
    ["/", "/_markdown/index.md"],
    ["/content/components/aurora.html", "/_markdown/content/components/aurora.md"],
    ["/content/guide/getting-started/", "/_markdown/content/guide/getting-started/index.md"],
  ] as const) {
    const { response, fetch } = serve(path, "text/markdown");
    const page = await response;
    expect(fetch).toHaveBeenCalledWith(`https://ui.selemon.dev${expected}`);
    expect(page.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(page.headers.get("Vary")).toBe("Accept");
    expect(page.headers.get("X-Markdown-Tokens")).toBe(String(Math.ceil(expected.length / 4)));
    expect(await page.text()).toBe(expected);
  }
});

it("preserves HEAD and missing page responses", async () => {
  const head = await serve("/", "text/markdown", "HEAD").response;
  expect(head.headers.get("X-Content-Source")).toBe("vitepress-markdown");
  expect(head.body).toBeNull();
  const missing = await serve("/content/components/missing.html", "text/markdown").response;
  expect(missing.status).toBe(404);
});
