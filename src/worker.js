import { SERVER } from "./config.js";
import { sitePage, notFoundPage } from "./site/pages.js";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      // Closed until launch: nothing on munio.cc asks for money or keys yet.
      return Response.json(
        { error: "not_live", message: "Munio is not live yet. Follow https://x.com/muniocc for the day it opens." },
        { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "86400" } },
      );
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
