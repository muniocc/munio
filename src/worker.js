import { SERVER, LIVE } from "./config.js";
import { handleMcpPost } from "./mcp.js";
import { sitePage, notFoundPage } from "./site/pages.js";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      if (!LIVE) {
        return Response.json(
          { error: "not_live", message: "Munio is not live yet. Follow https://x.com/muniocc for the day it opens." },
          { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "86400" } },
        );
      }
      if (request.method === "POST") return handleMcpPost(request);
      // Stateless server: no server-to-client stream and no sessions to delete.
      return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
    }
    if (url.pathname === "/health") {
      return Response.json({ ok: true, name: SERVER.name, version: SERVER.version });
    }
    if (url.hostname === "www.munio.cc") {
      return Response.redirect(`https://munio.cc${url.pathname}${url.search}`, 301);
    }
    return sitePage(url, request.method) || notFoundPage(url);
  },
};
