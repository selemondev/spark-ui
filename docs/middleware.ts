import { next } from "@vercel/edge";
import { markdownResponse } from "./.vitepress/markdownResponse";

export const config = {
  matcher: ["/", "/index.html", "/content/:path*"],
};

export default async function middleware(request: Request) {
  const markdown = await markdownResponse(request, (url) =>
    fetch(url, { headers: { Accept: "*/*" } }),
  );
  if (markdown) return markdown;

  const response = next();
  response.headers.set("Vary", "Accept");
  return response;
}
