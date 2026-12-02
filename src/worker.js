import { SERVER, SIGN_OPEN } from "./config.js";
import { sitePage, notFoundPage } from "./site/pages.js";
import { signRoute } from "./sign.js";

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
    if (url.pathname === "/sign") {
      if (!SIGN_OPEN) return notFoundPage(url);
      try {
        return await signRoute(url);
      } catch {
        return new Response("Could not prepare this page right now. Try again in a minute.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      }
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
