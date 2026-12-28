import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  canAddService,
  clampServices,
  decodeConfig,
  encodeConfig,
  formatBookingSummary,
  generateIcs,
  normalizeConfig,
  parseShareHash,
  publicConfig,
} from "../src/booking.js";
import { generateStandaloneHtml } from "../src/export.js";
import { SLOTPAGE_CONFIG, FREE_SERVICE_LIMIT } from "../src/config.js";
import { PRESETS } from "../src/presets.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];

function assert(condition, message) {
  if (!condition) failures.push(message);
}

function sampleConfig() {
  return normalizeConfig({
    name: "Lumina Aesthetic & Dental",
    tagline: "Gentle dentistry and skin care.",
    location: "BGC, Taguig",
    mapsUrl: "https://maps.google.com/?q=BGC",
    currency: "PHP",
    hours: "Mon–Sat, 9:00 AM – 6:00 PM",
    days: [1, 2, 3, 4, 5, 6],
    slots: ["09:00", "10:00", "14:00"],
    services: [
      { id: "svc_consult", name: "New Patient Consultation", price: 800, duration: 30, note: "Exam and plan." },
      { id: "svc_white", name: "Whitening", price: 8500, duration: 75, note: "Single session." },
      { id: "svc_facial", name: "Hydrafacial Glow", price: 3500, duration: 60, note: "Cleanse and hydrate." },
      { id: "svc_align", name: "Aligners Assessment", price: 1500, duration: 45, note: "Scan and timeline." },
    ],
    destination: "whatsapp",
    destinationValue: "639171234567",
    depositNote: "₱500 GCash reservation fee to lock your slot.",
    theme: "clinical",
    accent: "#1d4e89",
  });
}

async function walk(dir, files = []) {
  const entries = await readdir(dir);
  for (const entry of entries) {
    if (entry === ".git" || entry === "node_modules") continue;
    const full = path.join(dir, entry);
    const info = await stat(full);
    if (info.isDirectory()) await walk(full, files);
    else files.push(full);
  }
  return files;
}

async function testRoundtrip() {
  const original = sampleConfig();
  const encoded = await encodeConfig(original);
  assert(encoded.startsWith("z") || encoded.startsWith("u"), "Encoded hash should include a compression prefix");
  assert(!/[+/=]/.test(encoded.slice(1)), "Encoded hash should be URL-safe");
  const decoded = await decodeConfig(encoded);
  assert(decoded.name === original.name, "Roundtrip should keep business name");
  assert(decoded.services.length === original.services.length, "Roundtrip should keep services");
  assert(decoded.services[0].name === original.services[0].name, "Roundtrip should keep service names");
  assert(decoded.slots.join(",") === original.slots.join(","), "Roundtrip should keep slots");
  assert(decoded.depositNote === original.depositNote, "Roundtrip should keep deposit note");
  const hash = `#b=${encoded}`;
  const parsed = parseShareHash(hash);
  const fromHash = await decodeConfig(parsed);
  assert(fromHash.name === original.name, "Hash parse + decode should restore config");
}

function testSummary() {
  const config = sampleConfig();
  const summary = formatBookingSummary({
    config,
    booking: {
      serviceId: "svc_consult",
      date: "2026-12-29",
      time: "09:00",
      name: "Ana Reyes",
      phone: "09171234567",
      party: "1",
      notes: "First visit",
    },
  });
  for (const snippet of [
    "Lumina Aesthetic & Dental",
    "New Patient Consultation",
    "₱800",
    "30 min",
    "Ana Reyes",
    "09171234567",
    "First visit",
  ]) {
    assert(summary.includes(snippet), `Summary should include ${snippet}`);
  }
}

function testIcs() {
  const config = sampleConfig();
  const ics = generateIcs({
    config,
    booking: {
      serviceId: "svc_consult",
      date: "2026-12-29",
      time: "09:00",
      name: "Ana Reyes",
      phone: "09171234567",
    },
    now: new Date("2026-12-28T00:00:00Z"),
  });
  assert(ics.includes("BEGIN:VCALENDAR"), "ICS should start a calendar");
  assert(ics.includes("BEGIN:VEVENT"), "ICS should include a VEVENT");
  assert(ics.includes("DTSTART:20261229T090000"), "ICS should use the chosen start time");
  assert(ics.includes("DTEND:20261229T093000"), "ICS end time should follow service duration");
  assert(ics.includes("Lumina Aesthetic"), "ICS should include the business name");
  assert(ics.includes("BGC, Taguig") || ics.includes("BGC\\, Taguig"), "ICS should include location");
  assert(ics.includes("END:VEVENT"), "ICS should close the event");
}

async function testStandalone() {
  const html = await generateStandaloneHtml(sampleConfig(), { isPro: true });
  assert(html.includes("<!DOCTYPE html>"), "Standalone export should be a full HTML document");
  assert(html.includes("Lumina Aesthetic & Dental"), "Standalone export should include the business name");
  assert(html.includes("mountBookingPage"), "Standalone export should boot the booking page");
  assert(html.includes("BEGIN:VCALENDAR") || html.includes("generateIcs"), "Standalone export should include calendar generation");
  assert(!html.includes("Copy Shareable Link"), "Standalone export should omit builder chrome");
  assert(!html.includes("Unlock Pro"), "Standalone export should omit the Pro button");
  assert(html.includes("Powered by SlotPage") || html.includes("hideBranding"), "Standalone export should keep booking markup");
}

function testServiceCap() {
  const config = sampleConfig();
  assert(FREE_SERVICE_LIMIT === 3, "Free tier limit should be 3");
  assert(clampServices(config.services, false).length === 3, "Free tier should clamp to 3 services");
  assert(clampServices(config.services, true).length === 4, "Pro tier should keep unlimited services");
  assert(canAddService(config.services.slice(0, 3), false) === false, "Free tier should block a 4th service");
  assert(canAddService(config.services.slice(0, 3), true) === true, "Pro tier should allow a 4th service");
  const freePublic = publicConfig(config, false);
  assert(freePublic.services.length === 3, "Public free config should expose 3 services");
  assert(freePublic.theme === "clean", "Public free config should use the default theme");
  const proPublic = publicConfig(config, true);
  assert(proPublic.services.length === 4, "Public Pro config should keep every service");
}

function testConfigAndPresets() {
  assert(SLOTPAGE_CONFIG.SUPPORT_EMAIL === "rebienaldev@gmail.com", "Support email should match the brand rule");
  assert(SLOTPAGE_CONFIG.PRICE_USD === "$19", "USD price should be $19");
  assert(SLOTPAGE_CONFIG.PRICE_PHP === "₱999", "PHP price should be ₱999");
  assert(PRESETS.length === 4, "There should be four niche presets");
  for (const preset of PRESETS) {
    assert(preset.config.services.length >= 3, `${preset.id} should include sample services`);
    assert(preset.config.currency === "PHP", `${preset.id} should use PHP prices`);
  }
}

async function testForbiddenTerms() {
  const banned = [
    ["stu", "dent"].join(""),
    ["uni", "versity"].join(""),
    ["sch", "ool"].join(""),
    ["Cavite", " State"].join(""),
    ["Cv", "SU"].join(""),
    ["BS", "IT"].join(""),
    ["under", "grad"].join(""),
  ];
  const files = await walk(root);
  for (const file of files) {
    const text = await readFile(file, "utf8");
    const lower = text.toLowerCase();
    for (const term of banned) {
      assert(!lower.includes(term.toLowerCase()), `${path.relative(root, file)} contains a forbidden brand term`);
    }
  }
}

async function main() {
  await testRoundtrip();
  testSummary();
  testIcs();
  await testStandalone();
  testServiceCap();
  testConfigAndPresets();
  await testForbiddenTerms();

  if (failures.length) {
    console.error(`SlotPage tests failed (${failures.length}):`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  console.log("SlotPage tests passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
