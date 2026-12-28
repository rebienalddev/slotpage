# SlotPage

SlotPage is a simple booking and inquiry page builder for local businesses: clinics, private resorts, salons, and fitness studios.

Owners set up a branded booking page in about a minute, then share a link. Guests pick a service, date, and time, and send a structured request through WhatsApp, Messenger, email, or a form endpoint.

Live app: [https://rebienalddev.github.io/slotpage/](https://rebienalddev.github.io/slotpage/)

## What you get

- Split-screen builder with a live phone preview
- Four niche presets with sample services, PHP prices, hours, and deposit notes
- Shareable customer link using a compact `#b=` hash
- Booking confirmation card with copyable summary and `.ics` calendar download
- Free plan: 3 services, Clean Minimal theme, shareable link, “Powered by SlotPage” footer
- Pro plan: unlimited services, logo, themes, QR deposit block, standalone `index.html`, embed snippet, saved profiles, JSON import/export

Support: [rebienaldev@gmail.com](mailto:rebienaldev@gmail.com)

## Run locally

This is a static site. Serve the folder over HTTP so ES modules can load:

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173/`.

## GitHub Pages

The site is meant to be served from the `main` branch, `/` root:

1. Push this repository to GitHub.
2. In **Settings → Pages**, set the source to `main` and `/`.
3. Keep the `.nojekyll` file so Pages serves the files as-is.

All asset paths are relative, so the app works under `/slotpage/`.

## Configure Pro

Edit `src/config.js`:

```js
export const SLOTPAGE_CONFIG = {
  GUMROAD_PRODUCT_URL: "https://yourname.gumroad.com/l/slotpage",
  GUMROAD_PRODUCT_ID: "your-product-id",
  SUPPORT_EMAIL: "rebienaldev@gmail.com",
  PRICE_USD: "$19",
  PRICE_PHP: "₱999",
};
```

Pro unlock posts the license key to `https://api.gumroad.com/v2/licenses/verify`. If `GUMROAD_PRODUCT_ID` is empty, the app shows a clear setup message instead of unlocking.

## Tests

```bash
node tests/run.mjs
```

The suite checks hash encode/decode, booking summaries, calendar files, standalone export, the free service cap, and brand-safety rules.

## License

MIT
