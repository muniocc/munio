// Everything on the site that describes the product lives here, so a product change is one file.
// Public copy rules: English only, no location, no promises about prices or returns,
// every number with a source, and nothing described as live until it is live.

export const BRAND = {
  name: "Munio",
  tagline: "Fortify your Bot.",
  meaning: 'munio · Latin · "I fortify"',
  oneLiner:
    "Give your Grok Bot money, not your keys. A vault you own on Robinhood Chain, rules the chain enforces, a check before every payment, and cards right in the chat.",
  status: "Phase I is being forged in public. Not live yet.",
  disclaimer: "Independent project. Not affiliated with X or the makers of Grok Bot.",
  safetyLine:
    "munio.cc is our only site and @muniocc our only account. We never DM first and never ask for keys or seed phrases. Munio has no token yet; any token using our name is not ours.",
  x: "https://x.com/muniocc",
  xHandle: "@muniocc",
  email: "hello@munio.cc",
  artCredit: "An Iron Forge · Joseph Wright of Derby, 1772",
};

const EXPLORER = "https://robinhoodchain.blockscout.com/address/";

// Audited contracts Munio builds on. Addresses checked on Robinhood Chain (chain id 4663) on 2 Dec 2026:
// the deployed code is byte-for-byte the same as on Ethereum mainnet.
export const BUILT_ON = [
  { name: "Safe 1.4.1", href: `${EXPLORER}0x29fcB43b46531BcA003ddC8FCB67FFE91900C762` },
  { name: "Zodiac Roles v2", href: `${EXPLORER}0x9646fDAD06d3e24444381f44362a3B0eB343D337` },
  { name: "USDG", href: `${EXPLORER}0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168` },
];

export const LAYERS = [
  {
    n: "I",
    title: "Vault.",
    kicker: "Your money, your safe",
    text: "Funds sit in a Safe vault on Robinhood Chain that you own. Munio never holds your money or your main key. Withdraw any time.",
  },
  {
    n: "II",
    title: "Rules.",
    kicker: "Enforced by the chain",
    text: "Your Bot gets a limited key: who it may pay, how much per payment, how much per day. It can't withdraw and can't change the rules.",
  },
  {
    n: "III",
    title: "Check.",
    kicker: "No self-approval",
    text: "Before a payment goes out through Munio, a separate check looks at the payee, the token and the price. Pass, ask you in the chat, or block.",
  },
  {
    n: "IV",
    title: "Proof.",
    kicker: "Verify, don't trust",
    text: "Open source code, numbers read from the chain, a ship log, and a small Open Vault with a public key.",
  },
];

// An example rule set, shown as a card. Values are illustrative.
export const RULES = [
  ["May pay", "addresses you approve"],
  ["Per payment", "≤ $0.50"],
  ["Per day", "≤ $5.00, refills 00:00 UTC"],
  ["Withdraw", "Never"],
  ["Change the rules", "Owner only"],
  ["Pause", "One tap, in the chat"],
];

export const PRINCIPLES = [
  ["No self-approval.", "The Bot that wants to spend never approves its own payment."],
  ["Rules live on-chain.", "Not on our server, not in the Bot's head."],
  ["We hold nothing.", "No money, no main keys. Leave any time with everything."],
  ["Every claim, a link.", "Contracts, code and numbers you can check yourself."],
];

export const ROADMAP = [
  {
    n: "I",
    title: "Forge",
    text: "Vault, rules, check and the Grok Bot cards, live with small amounts. Code public on GitHub.",
    status: "Building",
    now: true,
  },
  {
    n: "II",
    title: "Open Vault",
    text: "A small vault with a public Bot key. Weekly proof notes with numbers read from the chain.",
    status: "Next",
  },
  { n: "III", title: "Token", text: "Only after the Open Vault has held for 14 days. Proof first.", status: "After proof" },
  {
    n: "IV",
    title: "Arsenal",
    text: "Ready-made rule sets for common Bot jobs. Claude, Muse and any MCP agent.",
    status: "Month 2",
  },
  {
    n: "V",
    title: "Munio Check",
    text: 'Any agent on Robinhood Chain can ask "is this payment safe?" before it pays.',
    status: "Month 3",
  },
];

export const FAQ = [
  {
    q: "Is Munio live?",
    a: "Not yet. Phase I is being built in public. Every step is posted on X, with links you can check.",
  },
  {
    q: "Does Munio hold my money?",
    a: "No. Your money sits in a Safe vault you own. Munio never holds funds or your main key.",
  },
  {
    q: "What if my Bot gets tricked?",
    a: "It can only spend inside the rules you set, and the chain enforces them. Anything above your line asks you first in the chat.",
  },
  {
    q: "What if the Bot's key leaks?",
    a: "The most that could ever leave your vault is one day's limit. Pause the Bot in one tap and give it a new key.",
  },
  {
    q: "Why Robinhood Chain?",
    a: "It has USDG and a growing set of services that agents can pay per call, and the audited Safe and Zodiac Roles contracts are already deployed there.",
  },
  {
    q: "Is there a token?",
    a: "No. Proof first. Any token using our name today is not ours.",
  },
];
