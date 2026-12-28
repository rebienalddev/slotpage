import { FREE_SERVICE_LIMIT } from "./config.js";

export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const THEMES = ["clean", "resort", "clinical", "studio"];

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function uid(prefix = "svc") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function digitsOnly(value) {
  return String(value ?? "").replace(/\D+/g, "");
}

export function clampServices(services, isPro) {
  const list = Array.isArray(services) ? services : [];
  return isPro ? list : list.slice(0, FREE_SERVICE_LIMIT);
}

export function canAddService(services, isPro) {
  return isPro || (Array.isArray(services) ? services.length : 0) < FREE_SERVICE_LIMIT;
}

export function defaultService() {
  return {
    id: uid(),
    name: "New service",
    price: 0,
    duration: 60,
    note: "",
  };
}

export function defaultConfig() {
  return normalizeConfig({
    name: "Your Business",
    tagline: "Book a slot in under a minute.",
    location: "City, Philippines",
    mapsUrl: "",
    currency: "PHP",
    hours: "Mon–Sat, 9:00 AM – 6:00 PM",
    days: [1, 2, 3, 4, 5, 6],
    slots: ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"],
    services: [
      {
        name: "Signature Session",
        price: 1500,
        duration: 60,
        note: "Tell guests what this visit includes.",
      },
    ],
    destination: "whatsapp",
    destinationValue: "",
    depositNote: "",
    theme: "clean",
    accent: "#0f766e",
  });
}

export function normalizeConfig(raw = {}) {
  const days = Array.isArray(raw.days)
    ? [...new Set(raw.days.map(Number).filter((d) => d >= 0 && d <= 6))].sort()
    : [1, 2, 3, 4, 5, 6];
  const slots = parseSlots(raw.slots);
  const services = (Array.isArray(raw.services) ? raw.services : []).map((svc, index) => ({
    id: svc.id || uid(`svc${index}`),
    name: String(svc.name || `Service ${index + 1}`).trim(),
    price: Number.isFinite(Number(svc.price)) ? Number(svc.price) : 0,
    duration: Math.max(5, Number(svc.duration) || 60),
    note: String(svc.note || "").trim(),
  }));

  const theme = THEMES.includes(raw.theme) ? raw.theme : "clean";
  const destination = ["whatsapp", "messenger", "email", "form"].includes(raw.destination)
    ? raw.destination
    : "whatsapp";

  return {
    name: String(raw.name || "Your Business").trim() || "Your Business",
    tagline: String(raw.tagline || "").trim(),
    location: String(raw.location || "").trim(),
    mapsUrl: String(raw.mapsUrl || "").trim(),
    currency: raw.currency === "USD" ? "USD" : "PHP",
    hours: String(raw.hours || "").trim(),
    days: days.length ? days : [1, 2, 3, 4, 5, 6],
    slots: slots.length ? slots : ["09:00", "10:00", "11:00", "14:00", "15:00"],
    services: services.length ? services : [defaultService()],
    destination,
    destinationValue: String(raw.destinationValue || "").trim(),
    depositNote: String(raw.depositNote || "").trim(),
    qrDataUrl: String(raw.qrDataUrl || ""),
    logoDataUrl: String(raw.logoDataUrl || ""),
    theme,
    accent: /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw.accent || "")
      ? raw.accent
      : "#0f766e",
    hideBranding: Boolean(raw.hideBranding),
  };
}

export function parseSlots(value) {
  const source = Array.isArray(value) ? value : String(value || "").split(/[,|\n]/);
  const slots = [];
  for (const item of source) {
    const normalized = normalizeSlot(item);
    if (normalized && !slots.includes(normalized)) slots.push(normalized);
  }
  return slots.sort();
}

export function normalizeSlot(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const match = raw.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return "";
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const meridiem = (match[3] || "").toUpperCase();
  if (minute > 59) return "";
  if (meridiem) {
    if (hour < 1 || hour > 12) return "";
    if (meridiem === "AM") hour = hour === 12 ? 0 : hour;
    if (meridiem === "PM") hour = hour === 12 ? 12 : hour + 12;
  } else if (hour > 23) {
    return "";
  }
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function formatSlotLabel(slot) {
  const normalized = normalizeSlot(slot);
  if (!normalized) return String(slot || "");
  const [h, m] = normalized.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatMoney(amount, currency = "PHP") {
  const value = Number(amount) || 0;
  const formatted = value.toLocaleString("en-PH", {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return currency === "USD" ? `$${formatted}` : `₱${formatted}`;
}

export function formatDuration(minutes) {
  const total = Math.max(0, Number(minutes) || 0);
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (total >= 720) {
    const days = Math.round(total / 1440);
    if (days >= 1 && total % 60 === 0) return days === 1 ? "1 day" : `${days} days`;
  }
  if (!mins) return hours === 1 ? "1 hr" : `${hours} hrs`;
  return `${hours} hr ${mins} min`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return "";
  const date = parseLocalDate(dateStr);
  if (!date) return dateStr;
  return date.toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function parseLocalDate(dateStr) {
  const match = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function todayISO(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export function isBusinessDay(dateStr, days) {
  const date = parseLocalDate(dateStr);
  if (!date) return false;
  return (days || []).includes(date.getDay());
}

export function upcomingDates(days, count = 21, now = new Date()) {
  const dates = [];
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  while (dates.length < count) {
    const iso = todayISO(cursor);
    if ((days || []).includes(cursor.getDay())) dates.push(iso);
    cursor.setDate(cursor.getDate() + 1);
    if (dates.length === 0 && cursor - now > 1000 * 60 * 60 * 24 * 60) break;
  }
  return dates;
}

export function findService(config, serviceId) {
  return (config.services || []).find((svc) => svc.id === serviceId) || null;
}

export function formatBookingSummary({ config, booking }) {
  const service = findService(config, booking.serviceId) || booking.service || {};
  const lines = [
    `Booking request — ${config.name}`,
    `Service: ${service.name || "—"}`,
    `Price: ${formatMoney(service.price, config.currency)}`,
    `Duration: ${formatDuration(service.duration)}`,
    `Date: ${formatDisplayDate(booking.date) || booking.date || "—"}`,
    `Time: ${formatSlotLabel(booking.time) || "—"}`,
    `Name: ${booking.name || "—"}`,
    `Phone: ${booking.phone || "—"}`,
  ];
  if (booking.party) lines.push(`Guests: ${booking.party}`);
  if (booking.notes) lines.push(`Notes: ${booking.notes}`);
  if (config.location) lines.push(`Location: ${config.location}`);
  if (config.depositNote) lines.push(`Deposit: ${config.depositNote}`);
  return lines.join("\n");
}

export function validateBooking({ config, booking }) {
  const errors = [];
  if (!booking.serviceId || !findService(config, booking.serviceId)) {
    errors.push("Select a service.");
  }
  if (!booking.date) errors.push("Choose a preferred date.");
  else if (!isBusinessDay(booking.date, config.days)) {
    errors.push("That date is outside business days.");
  } else if (booking.date < todayISO()) {
    errors.push("Choose a date from today onward.");
  }
  if (!booking.time) errors.push("Choose a time slot.");
  else if (!config.slots.includes(normalizeSlot(booking.time))) {
    errors.push("Choose an available time slot.");
  }
  if (!String(booking.name || "").trim()) errors.push("Enter your full name.");
  if (digitsOnly(booking.phone).length < 7) errors.push("Enter a valid mobile number.");
  return errors;
}

export function buildWhatsAppUrl(phone, text) {
  const digits = digitsOnly(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildMessengerUrl(username) {
  const handle = String(username || "")
    .trim()
    .replace(/^@/, "")
    .replace(/^https?:\/\/(www\.)?(m\.me|facebook\.com)\//i, "")
    .replace(/\/+$/, "");
  return `https://m.me/${encodeURIComponent(handle)}`;
}

export function buildMailtoUrl(email, subject, body) {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function icsStamp(date = new Date()) {
  return (
    date.getUTCFullYear() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    "T" +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    "Z"
  );
}

function foldIcs(line) {
  const chunks = [];
  let remaining = line;
  chunks.push(remaining.slice(0, 75));
  remaining = remaining.slice(75);
  while (remaining.length) {
    chunks.push(` ${remaining.slice(0, 74)}`);
    remaining = remaining.slice(74);
  }
  return chunks.join("\r\n");
}

function escapeIcs(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function generateIcs({ config, booking, now = new Date() }) {
  const service = findService(config, booking.serviceId) || booking.service || {};
  const date = parseLocalDate(booking.date) || now;
  const slot = normalizeSlot(booking.time) || "09:00";
  const [hour, minute] = slot.split(":").map(Number);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute, 0);
  const end = new Date(start.getTime() + Math.max(5, Number(service.duration) || 60) * 60000);
  const dt = (d) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const uidValue = `${start.getTime()}-${digitsOnly(booking.phone) || "guest"}@slotpage`;
  const summary = `${service.name || "Booking"} — ${config.name}`;
  const description = formatBookingSummary({ config, booking });
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SlotPage//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uidValue}`,
    `DTSTAMP:${icsStamp(now)}`,
    `DTSTART:${dt(start)}`,
    `DTEND:${dt(end)}`,
    `SUMMARY:${escapeIcs(summary)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    `LOCATION:${escapeIcs(config.location || config.name)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(foldIcs).join("\r\n")}\r\n`;
}

export function icsFilename(config, booking) {
  const slug = String(config.name || "booking")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${slug || "booking"}-${booking.date || "slot"}.ics`;
}

function omitEmpty(object) {
  const next = {};
  for (const [key, value] of Object.entries(object)) {
    if (value === "" || value == null) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (value === false) continue;
    next[key] = value;
  }
  return next;
}

export function toCompact(config) {
  const normalized = normalizeConfig(config);
  return omitEmpty({
    n: normalized.name,
    t: normalized.tagline,
    l: normalized.location,
    m: normalized.mapsUrl,
    c: normalized.currency === "USD" ? "U" : "P",
    h: normalized.hours,
    d: normalized.days,
    s: normalized.slots,
    sv: normalized.services.map((svc) =>
      omitEmpty({
        n: svc.name,
        p: svc.price,
        d: svc.duration,
        o: svc.note,
      })
    ),
    k: normalized.destination,
    v: normalized.destinationValue,
    dep: normalized.depositNote,
    q: normalized.qrDataUrl,
    g: normalized.logoDataUrl,
    th: normalized.theme === "clean" ? "" : normalized.theme,
    a: normalized.accent === "#0f766e" ? "" : normalized.accent,
    hb: normalized.hideBranding ? 1 : 0,
  });
}

export function fromCompact(compact = {}) {
  if (compact.name || compact.services) return normalizeConfig(compact);
  return normalizeConfig({
    name: compact.n,
    tagline: compact.t,
    location: compact.l,
    mapsUrl: compact.m,
    currency: compact.c === "U" ? "USD" : "PHP",
    hours: compact.h,
    days: compact.d,
    slots: compact.s,
    services: (compact.sv || []).map((svc) => ({
      name: svc.n,
      price: svc.p,
      duration: svc.d,
      note: svc.o,
    })),
    destination: compact.k,
    destinationValue: compact.v,
    depositNote: compact.dep,
    qrDataUrl: compact.q,
    logoDataUrl: compact.g,
    theme: compact.th || "clean",
    accent: compact.a || "#0f766e",
    hideBranding: Boolean(compact.hb),
  });
}

function bytesToBase64Url(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  const binary = atob(padded + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function pipeBytes(bytes, stream) {
  const response = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await response.arrayBuffer());
}

async function deflateBytes(bytes) {
  if (typeof CompressionStream === "undefined") return null;
  try {
    return await pipeBytes(bytes, new CompressionStream("deflate"));
  } catch {
    return null;
  }
}

async function inflateBytes(bytes) {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Compression is not supported in this browser.");
  }
  return pipeBytes(bytes, new DecompressionStream("deflate"));
}

export async function encodeConfig(config) {
  const json = JSON.stringify(toCompact(config));
  const raw = encoder.encode(json);
  const compressed = await deflateBytes(raw);
  if (compressed && compressed.length + 1 < raw.length) {
    return `z${bytesToBase64Url(compressed)}`;
  }
  return `u${bytesToBase64Url(raw)}`;
}

export async function decodeConfig(encoded) {
  const value = String(encoded || "").trim();
  if (!value) throw new Error("Missing booking config.");
  const prefix = value[0];
  const payload = prefix === "z" || prefix === "u" ? value.slice(1) : value;
  let bytes = base64UrlToBytes(payload);
  if (prefix === "z") bytes = await inflateBytes(bytes);
  const json = decoder.decode(bytes);
  return fromCompact(JSON.parse(json));
}

export function parseShareHash(hash = "") {
  const raw = String(hash || "").replace(/^#/, "");
  if (!raw.startsWith("b=")) return "";
  return decodeURIComponent(raw.slice(2));
}

export function shareUrlFrom(base, encoded) {
  const url = new URL(base, "https://rebienalddev.github.io/slotpage/");
  url.hash = `b=${encoded}`;
  return url.toString();
}

export function publicConfig(config, isPro) {
  const normalized = normalizeConfig(config);
  return {
    ...normalized,
    services: clampServices(normalized.services, isPro),
    theme: isPro ? normalized.theme : "clean",
    logoDataUrl: isPro ? normalized.logoDataUrl : "",
    qrDataUrl: isPro ? normalized.qrDataUrl : "",
    hideBranding: isPro ? normalized.hideBranding : false,
    accent: isPro ? normalized.accent : "#0f766e",
  };
}

function initials(name) {
  return String(name || "SP")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function bookingPageMarkup(config) {
  const page = normalizeConfig(config);
  const logo = page.logoDataUrl
    ? `<img class="bp-logo" src="${escapeHtml(page.logoDataUrl)}" alt="${escapeHtml(page.name)} logo">`
    : `<div class="bp-mark" aria-hidden="true">${escapeHtml(initials(page.name))}</div>`;
  const maps = page.mapsUrl
    ? `<a class="bp-maps" href="${escapeHtml(page.mapsUrl)}" target="_blank" rel="noopener noreferrer">Open in Maps</a>`
    : "";
  const services = page.services
    .map(
      (svc) => `
      <button type="button" class="bp-service" data-service-id="${escapeHtml(svc.id)}">
        <span class="bp-service-top">
          <strong>${escapeHtml(svc.name)}</strong>
          <span>${escapeHtml(formatMoney(svc.price, page.currency))}</span>
        </span>
        <span class="bp-service-meta">${escapeHtml(formatDuration(svc.duration))}${
          svc.note ? ` · ${escapeHtml(svc.note)}` : ""
        }</span>
      </button>`
    )
    .join("");
  const slots = page.slots
    .map(
      (slot) =>
        `<button type="button" class="bp-slot" data-slot="${escapeHtml(slot)}">${escapeHtml(
          formatSlotLabel(slot)
        )}</button>`
    )
    .join("");
  const dates = upcomingDates(page.days, 14)
    .map((iso) => {
      const date = parseLocalDate(iso);
      const label = date.toLocaleDateString("en-PH", { weekday: "short", day: "numeric" });
      return `<button type="button" class="bp-date" data-date="${iso}">${escapeHtml(label)}</button>`;
    })
    .join("");
  const deposit =
    page.depositNote || page.qrDataUrl
      ? `<section class="bp-card bp-deposit">
          <h2>Deposit</h2>
          ${page.depositNote ? `<p>${escapeHtml(page.depositNote)}</p>` : ""}
          ${
            page.qrDataUrl
              ? `<img class="bp-qr" src="${escapeHtml(page.qrDataUrl)}" alt="Payment QR code">`
              : ""
          }
        </section>`
      : "";
  const footer = page.hideBranding
    ? ""
    : `<p class="bp-powered">Powered by SlotPage</p>`;

  return `
    <article class="booking-page theme-${escapeHtml(page.theme)}" style="--bp-accent:${escapeHtml(
      page.accent
    )}">
      <header class="bp-hero">
        ${logo}
        <p class="bp-kicker">Book a visit</p>
        <h1>${escapeHtml(page.name)}</h1>
        ${page.tagline ? `<p class="bp-tagline">${escapeHtml(page.tagline)}</p>` : ""}
        <div class="bp-meta">
          ${page.location ? `<span>${escapeHtml(page.location)}</span>` : ""}
          ${maps}
        </div>
        ${page.hours ? `<p class="bp-hours">${escapeHtml(page.hours)}</p>` : ""}
      </header>

      <section class="bp-card">
        <h2>Choose a service</h2>
        <div class="bp-services">${services}</div>
      </section>

      <section class="bp-card">
        <h2>Preferred date</h2>
        <div class="bp-dates">${dates}</div>
        <label class="bp-field">
          <span>Or pick a date</span>
          <input type="date" class="bp-date-input" min="${todayISO()}">
        </label>
        <h2>Time slot</h2>
        <div class="bp-slots">${slots}</div>
        <p class="bp-hint bp-day-hint" hidden>This business is closed on the selected day.</p>
      </section>

      <section class="bp-card">
        <h2>Your details</h2>
        <label class="bp-field"><span>Full name</span><input class="bp-name" autocomplete="name" placeholder="Juan Dela Cruz"></label>
        <label class="bp-field"><span>Phone / mobile</span><input class="bp-phone" type="tel" autocomplete="tel" placeholder="09XX XXX XXXX"></label>
        <label class="bp-field"><span>Guests / party size</span><input class="bp-party" inputmode="numeric" placeholder="1"></label>
        <label class="bp-field"><span>Notes (optional)</span><textarea class="bp-notes" rows="3" placeholder="Allergies, requests, or questions"></textarea></label>
      </section>

      ${deposit}

      <p class="bp-error" hidden></p>
      <button type="button" class="bp-send">Send Booking Request</button>
      ${footer}

      <section class="bp-confirm" hidden>
        <p class="bp-kicker">Request ready</p>
        <h2>Booking Request Ready</h2>
        <p>Copy the summary or add the visit to your calendar. If the chat app did not open, paste the summary into your message.</p>
        <textarea class="bp-summary" readonly rows="10"></textarea>
        <div class="bp-confirm-actions">
          <button type="button" class="bp-copy">Copy summary</button>
          <button type="button" class="bp-ics">Add to Calendar (.ics)</button>
          <button type="button" class="bp-again">Send again</button>
        </div>
      </section>
    </article>
  `;
}

function downloadText(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

export function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.hidden = true;
  }, 2800);
}

async function postInquiry(endpoint, payload) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Form endpoint rejected the request.");
  return response;
}

export async function launchDestination(config, summary) {
  const value = config.destinationValue;
  if (config.destination === "whatsapp") {
    if (!digitsOnly(value)) throw new Error("Add a WhatsApp number in the builder.");
    window.open(buildWhatsAppUrl(value, summary), "_blank", "noopener");
    return;
  }
  if (config.destination === "messenger") {
    if (!value) throw new Error("Add a Messenger username in the builder.");
    await copyText(summary);
    showToast("Booking summary copied. Paste it into Messenger.");
    window.open(buildMessengerUrl(value), "_blank", "noopener");
    return;
  }
  if (config.destination === "email") {
    if (!value) throw new Error("Add an email address in the builder.");
    window.location.href = buildMailtoUrl(
      value,
      `Booking request — ${config.name}`,
      summary
    );
    return;
  }
  if (config.destination === "form") {
    if (!value) throw new Error("Add a form endpoint URL in the builder.");
    try {
      await postInquiry(value, {
        business: config.name,
        summary,
        _subject: `Booking request — ${config.name}`,
      });
      showToast("Booking request sent.");
    } catch {
      await copyText(summary);
      showToast("Could not reach the form. Summary copied so you can paste it.");
    }
  }
}

export function mountBookingPage(root, config) {
  const page = normalizeConfig(config);
  root.innerHTML = bookingPageMarkup(page);
  const article = root.querySelector(".booking-page");
  const state = {
    serviceId: page.services[0]?.id || "",
    date: upcomingDates(page.days, 1)[0] || todayISO(),
    time: "",
  };

  const errorEl = article.querySelector(".bp-error");
  const confirmEl = article.querySelector(".bp-confirm");
  const summaryEl = article.querySelector(".bp-summary");
  const dateInput = article.querySelector(".bp-date-input");
  const dayHint = article.querySelector(".bp-day-hint");

  function setError(message) {
    errorEl.hidden = !message;
    errorEl.textContent = message || "";
  }

  function syncSelection() {
    article.querySelectorAll(".bp-service").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.serviceId === state.serviceId);
    });
    article.querySelectorAll(".bp-date").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.date === state.date);
    });
    article.querySelectorAll(".bp-slot").forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.slot === state.time);
      btn.disabled = !isBusinessDay(state.date, page.days);
    });
    dateInput.value = state.date;
    const open = isBusinessDay(state.date, page.days);
    dayHint.hidden = open;
  }

  article.querySelectorAll(".bp-service").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.serviceId = btn.dataset.serviceId;
      syncSelection();
    });
  });
  article.querySelectorAll(".bp-date").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.date = btn.dataset.date;
      syncSelection();
    });
  });
  article.querySelectorAll(".bp-slot").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!isBusinessDay(state.date, page.days)) return;
      state.time = btn.dataset.slot;
      syncSelection();
    });
  });
  dateInput.addEventListener("change", () => {
    state.date = dateInput.value;
    if (!isBusinessDay(state.date, page.days)) state.time = "";
    syncSelection();
  });

  function readBooking() {
    return {
      serviceId: state.serviceId,
      date: state.date,
      time: state.time,
      name: article.querySelector(".bp-name").value.trim(),
      phone: article.querySelector(".bp-phone").value.trim(),
      party: article.querySelector(".bp-party").value.trim(),
      notes: article.querySelector(".bp-notes").value.trim(),
    };
  }

  async function sendRequest() {
    const booking = readBooking();
    const errors = validateBooking({ config: page, booking });
    if (errors.length) {
      setError(errors[0]);
      return;
    }
    setError("");
    const summary = formatBookingSummary({ config: page, booking });
    try {
      await launchDestination(page, summary);
    } catch (error) {
      setError(error.message || "Could not open the inquiry destination.");
      return;
    }
    summaryEl.value = summary;
    confirmEl.hidden = false;
    confirmEl.dataset.booking = JSON.stringify(booking);
    confirmEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  article.querySelector(".bp-send").addEventListener("click", sendRequest);
  article.querySelector(".bp-again").addEventListener("click", sendRequest);
  article.querySelector(".bp-copy").addEventListener("click", async () => {
    await copyText(summaryEl.value);
    showToast("Booking summary copied.");
  });
  article.querySelector(".bp-ics").addEventListener("click", () => {
    const booking = JSON.parse(confirmEl.dataset.booking || "{}");
    const ics = generateIcs({ config: page, booking });
    downloadText(icsFilename(page, booking), ics, "text/calendar;charset=utf-8");
  });

  syncSelection();
  return state;
}
