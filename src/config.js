// Project name: Munio. Never put "Grok" or "Bot" in the public name.

// The public /mcp endpoint stays closed until v1 is live: the site says nothing asks for money or keys yet.
export const LIVE = false;
export const SERVER = { name: "munio", title: "Munio", version: "0.1.0" };

// Account rail: Raeto (raeto.cc). The Bot's key is an agent key whose daily limit
// is set by the owner and enforced by Raeto. This server never stores the key.
export const RAETO_BASE = "https://api.raeto.cc";

// MCP Apps (SEP-1865, spec 2026-01-26): the wallet card shown inside the chat.
export const UI_URI = "ui://munio/wallet.html";
export const UI_MIME = "text/html;profile=mcp-app";
export const UI_PROTOCOL = "2026-01-26";

// MCP protocol versions this server answers with. Newest first.
export const SUPPORTED_PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

// Raeto resets daily limits at midnight UTC.
export const LIMIT_RESET_NOTE = "Daily limits reset at 00:00 UTC.";
