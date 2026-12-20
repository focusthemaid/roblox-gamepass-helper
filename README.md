# Roblox Gamepass Helper × Vetal Shop

Run with Node.js 20 or later from the repository directory.

    node server.cjs

Open http://127.0.0.1:5173/ in a browser. Stop with Ctrl+C.
No npm install, Roblox cookies, or API keys are needed. The local server only listens on loopback.
On GitHub Pages, Finder and Checker use RoProxy for public names, IDs and pagination. Requests omit credentials. Share a card with #check/6028786. The official Roblox page may have separate visibility restrictions. Local Node mode uses Roblox APIs directly. Orders and private notes stay in the current browser origin.

Finder searches public user-owned experiences in groups of ten. It excludes group-owned experiences.
Checker shows public pricing where available. Actual regional prices may vary.
The shop uses a fixed 30% commission estimate, rounding net down and required gross up.
Gamepass and Plus rates are saved separately in RUB per 1,000 net Robux. The price list, orders and PNG exports support RUB, USD and EUR. Accessory floors are 1250, 1050 and 550 RUB. The local Node market hint samples FunPay listings with at least 1,000 Robux in stock every ten minutes. CBR Daily supplies exchange rates, with dated fallback rates when unavailable.
Order drafts are in memory. Saved orders and their line items stay in local browser storage. PNG summaries do not verify payment.
