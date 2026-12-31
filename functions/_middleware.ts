import { markdownResponse } from "../docs/.vitepress/markdownResponse";

interface PagesContext {
  request: Request;
  env: { ASSETS: { fetch: (input: string | Request) => Promise<Response> } };
  next: () => Promise<Response>;
}

export async function onRequest({ request, env, next }: PagesContext) {
  const markdown = await markdownResponse(request, (url) => env.ASSETS.fetch(url));
  if (markdown) return markdown;

  // Pages serves clean paths. Keep existing VitePress .html links on the original URL.
  const url = new URL(request.url);
  if (url.pathname.endsWith(".html")) {
    url.pathname = url.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, "");
    return env.ASSETS.fetch(new Request(url, request));
  }
  return next();
}
