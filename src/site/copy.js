// Everything on the site that describes the current product lives here, so a product change is one file.
// Public copy rules: English only, no location, no promises about prices or returns, numbers with a source.

export const BRAND = {
  name: "Munio",
  tagline: "Equip your Bot.",
  oneLiner:
    "Give your Grok Bot a spending wallet of its own. You set the daily limit. It pays a few cents per job, never sees your card, and can't withdraw.",
  disclaimer: "Munio is an independent project. Not affiliated with X or the makers of Grok Bot.",
  x: "https://x.com/muniocc",
  xHandle: "@muniocc",
  email: "hello@munio.cc",
};

export const HOW = [
  {
    title: "Fund a small wallet",
    text: "Open an agent wallet on Raeto, add a few dollars and set a daily limit. The limit lives on the account, not in your Bot.",
  },
  {
    title: "Add Munio in one message",
    text: "Send your Grok Bot the setup message. It asks for the wallet key through its secure secret card, so the key never shows in chat.",
  },
  {
    title: "Your Bot pays per job",
    text: "Searches, page reads, token lookups: a few cents each, paid from its own wallet. A wallet card in the chat shows what's left today.",
  },
];

// Raeto list prices, GET https://api.raeto.cc/v1/tools, 2 Dec 2026. Check again before changing.
export const PRICES = [
  { name: "Web search", note: "titles, links and snippets", price: "≈ $0.01" },
  { name: "Read a web page", note: "title and main text", price: "≈ $0.002" },
  { name: "Token price", note: "by symbol or contract, incl. stock tokens", price: "≈ $0.001" },
  { name: "Who builds this token", note: "HEY Research builder card", price: "free" },
];

export const SAFETY = [
  "The daily limit is enforced by the wallet's account, not by your Bot. Your Bot cannot raise it, unpause itself or move money out.",
  "Your Bot never sees your bank card. It only spends what you put in its wallet.",
  "Munio's server stores no keys, no money and no request logs. The key passes through to the wallet account and nowhere else.",
  "Small amounts by design. Put in only what you would be fine losing.",
];

export const FAQ = [
  {
    q: "Is Munio a wallet company?",
    a: "No. Munio connects your Grok Bot to an agent wallet on Raeto. Balances and limits live there. Munio adds the setup, the in-chat wallet card and the tools your Bot can pay for.",
  },
  {
    q: "Can my Bot drain my card?",
    a: "No. It never sees your card. It can only spend what is in its own wallet, and only up to the daily limit you set.",
  },
  {
    q: "What does Munio cost?",
    a: "Nothing. Your Bot pays the per-call price of what it uses, from its own wallet.",
  },
  {
    q: "Do you keep my wallet key?",
    a: "No. Grok Bot keeps it in its secure secret store and sends it with each request. Munio's server passes it to the wallet account and never stores or logs it.",
  },
  {
    q: "What if Munio goes away?",
    a: "Your money stays in your wallet account. Nothing of yours is stored on Munio.",
  },
];

// The setup message for Grok Bot. Kept under 1,000 characters (Grok Bot's limit for pre-filled messages).
export function setupMessage(origin) {
  return (
    "Set up your own spending wallet. First ask me for my Raeto agent key with a secure secret card and save it as " +
    "RAETO_AGENT_KEY. Then add a personal custom MCP connector named munio with server url " +
    `${origin}/mcp and the header Authorization: Bearer \${RAETO_AGENT_KEY}. ` +
    "Then call its wallet tool and show me the card."
  );
}
