import { normalizeConfig, publicConfig } from "./booking.js";

const FONT_LINKS = `
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
`;

function stripModuleSyntax(source) {
  return source
    .replace(/import\s+\{[^}]+\}\s+from\s+["'][^"']+["'];?/g, "")
    .replace(/export\s+\{[^}]+\};?/g, "")
    .replace(/\bexport\s+/g, "");
}

async function readAsset(relativePath) {
  if (typeof process !== "undefined" && process.versions?.node) {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const { fileURLToPath } = await import("node:url");
    const dir = path.dirname(fileURLToPath(import.meta.url));
    return fs.readFile(path.join(dir, relativePath), "utf8");
  }
  const response = await fetch(new URL(relativePath, import.meta.url));
  if (!response.ok) throw new Error(`Could not load ${relativePath}`);
  return response.text();
}

export async function generateStandaloneHtml(config, options = {}) {
  const page = publicConfig(normalizeConfig(config), options.isPro !== false);
  const bookingSource = options.bookingSource || (await readAsset("./booking.js"));
  const css = options.css || (await readAsset("../styles.css"));
  const runtime = stripModuleSyntax(bookingSource);
  const safeConfig = JSON.stringify(page).replace(/</g, "\\u003c");
  const title = `${page.name} · Book a visit`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeAttr(page.tagline || `Book a visit at ${page.name}`)}">
  <title>${escapeAttr(title)}</title>
  ${FONT_LINKS}
  <style>
${css}
    body.live-mode { margin: 0; background: #ece7e1; }
    #builder-app, .builder-only { display: none !important; }
  </style>
</head>
<body class="live-mode">
  <div id="live-app">
    <div id="live-root"></div>
  </div>
  <div class="toast" hidden></div>
  <script>
const FREE_SERVICE_LIMIT = 3;
${runtime}
const STANDALONE_CONFIG = ${safeConfig};
mountBookingPage(document.getElementById("live-root"), STANDALONE_CONFIG);
  </script>
</body>
</html>
`;
}

function escapeAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

export function generateEmbedSnippet(shareUrl) {
  const src = String(shareUrl || "").replace(/"/g, "&quot;");
  return `<iframe src="${src}" title="Book a visit" width="100%" height="860" style="border:0;border-radius:24px;max-width:430px;" loading="lazy"></iframe>`;
}

export function exportConfigJson(config) {
  return `${JSON.stringify(normalizeConfig(config), null, 2)}\n`;
}

export function importConfigJson(text) {
  const parsed = JSON.parse(String(text || ""));
  return normalizeConfig(parsed);
}

export function downloadFile(filename, content, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}
