// The VitePress build emits the same Markdown assets for Pages and Vercel.
export async function markdownResponse(
  request: Request,
  fetchAsset: (url: string) => Promise<Response>,
) {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  if (!request.headers.get("accept")?.includes("text/markdown")) return;

  const url = new URL(request.url);
  const path = url.pathname.replace(/\.html$/, "");
  const candidates = path.endsWith("/") ? [`${path}index.md`] : [`${path}.md`, `${path}/index.md`];

  for (const candidate of candidates) {
    const asset = await fetchAsset(new URL(`/_markdown${candidate}`, url).href);
    if (!asset.ok) continue;
    const content = await asset.text();
    return new Response(request.method === "HEAD" ? null : content, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        Vary: "Accept",
        "X-Markdown-Tokens": String(Math.ceil(content.length / 4)),
        "X-Content-Source": "vitepress-markdown",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }
}
