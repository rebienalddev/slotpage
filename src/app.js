import { SLOTPAGE_CONFIG, STORAGE_KEYS, FREE_SERVICE_LIMIT, PAGES_BASE } from "./config.js";
import { PRESETS, getPreset } from "./presets.js";
import {
  DAY_LABELS,
  canAddService,
  clampServices,
  decodeConfig,
  defaultConfig,
  defaultService,
  encodeConfig,
  formatSlotLabel,
  mountBookingPage,
  normalizeConfig,
  parseShareHash,
  parseSlots,
  publicConfig,
  shareUrlFrom,
  showToast,
} from "./booking.js";
import {
  downloadFile,
  exportConfigJson,
  generateEmbedSnippet,
  generateStandaloneHtml,
  importConfigJson,
} from "./export.js";

const state = {
  config: defaultConfig(),
  isPro: false,
  presetId: "",
};

const els = {};

function $(id) {
  return document.getElementById(id);
}

function cacheEls() {
  [
    "builder-app",
    "live-app",
    "live-root",
    "preview-root",
    "preset-grid",
    "field-name",
    "field-tagline",
    "field-location",
    "field-maps",
    "field-currency",
    "field-hours",
    "day-pills",
    "slot-chips",
    "field-slots",
    "service-list",
    "service-cap-note",
    "btn-add-service",
    "field-destination",
    "destination-label",
    "field-deposit",
    "field-qr",
    "qr-thumb",
    "field-logo",
    "logo-thumb",
    "theme-grid",
    "field-accent",
    "field-hide-branding",
    "profile-list",
    "field-profile-name",
    "pro-modal",
    "pro-copy",
    "pro-status",
    "pro-buy",
    "field-license",
    "btn-pro",
  ].forEach((id) => {
    els[id] = $(id);
  });
}

function loadLicense() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.license) || "null");
    state.isPro = Boolean(saved?.verified && saved?.key);
  } catch {
    state.isPro = false;
  }
}

function saveDraft() {
  localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(state.config));
}

function loadDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.draft) || "null");
    if (saved) state.config = normalizeConfig(saved);
    else state.config = getPreset("dental").config;
  } catch {
    state.config = getPreset("dental").config;
  }
  if (!state.isPro) {
    state.config.services = clampServices(state.config.services, false);
    state.config.theme = "clean";
    state.config.hideBranding = false;
  }
}

function liveConfig() {
  return publicConfig(state.config, state.isPro);
}

function currentBaseUrl() {
  const url = new URL(window.location.href);
  url.hash = "";
  url.search = "";
  if (url.pathname.endsWith("index.html")) {
    url.pathname = url.pathname.slice(0, -10);
  }
  return url.toString();
}

async function currentShareUrl() {
  const encoded = await encodeConfig(liveConfig());
  const base = currentBaseUrl() || PAGES_BASE;
  return shareUrlFrom(base, encoded);
}

function destinationCopy(kind) {
  if (kind === "messenger") return ["Messenger username", "atelierhairwellness"];
  if (kind === "email") return ["Inquiry email", "hello@yourbusiness.com"];
  if (kind === "form") return ["Form endpoint URL", "https://formsubmit.co/ajax/hello@yourbusiness.com"];
  return ["WhatsApp number with country code", "639171234567"];
}

function renderPresets() {
  els["preset-grid"].innerHTML = PRESETS.map(
    (preset) => `
      <button type="button" class="preset${preset.id === state.presetId ? " is-active" : ""}" data-preset="${preset.id}">
        <strong>${preset.label}</strong>
        <span>${preset.hint}</span>
      </button>`
  ).join("");
}

function renderDays() {
  els["day-pills"].innerHTML = DAY_LABELS.map((label, index) => {
    const on = state.config.days.includes(index);
    return `<button type="button" class="pill${on ? " is-on" : ""}" data-day="${index}">${label}</button>`;
  }).join("");
}

function renderSlots() {
  els["slot-chips"].innerHTML = state.config.slots
    .map(
      (slot) =>
        `<span class="chip">${formatSlotLabel(slot)}<button type="button" data-remove-slot="${slot}" aria-label="Remove ${slot}">×</button></span>`
    )
    .join("");
}

function renderServices() {
  const services = state.config.services;
  els["service-cap-note"].textContent = state.isPro
    ? "Pro plan: unlimited services."
    : `Free plan includes up to ${FREE_SERVICE_LIMIT} services.`;
  els["service-list"].innerHTML = services
    .map(
      (svc, index) => `
      <div class="service-item" data-index="${index}">
        <div class="service-toolbar">
          <strong>Service ${index + 1}</strong>
          <span>
            <button type="button" class="btn btn-small" data-move="-1">Up</button>
            <button type="button" class="btn btn-small" data-move="1">Down</button>
            <button type="button" class="btn btn-small btn-danger" data-remove-service>Remove</button>
          </span>
        </div>
        <label class="field"><span>Name</span><input data-svc="name" value="${escapeAttr(svc.name)}"></label>
        <div class="row-2">
          <label class="field"><span>Price</span><input data-svc="price" type="number" min="0" step="1" value="${svc.price}"></label>
          <label class="field"><span>Duration (minutes)</span><input data-svc="duration" type="number" min="5" step="5" value="${svc.duration}"></label>
        </div>
        <label class="field"><span>Short note</span><input data-svc="note" value="${escapeAttr(svc.note)}"></label>
      </div>`
    )
    .join("");
}

function escapeAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function renderThemes() {
  els["theme-grid"].querySelectorAll("[data-theme]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.theme === state.config.theme);
  });
}

function renderThumbs() {
  const qr = els["qr-thumb"];
  const logo = els["logo-thumb"];
  if (state.config.qrDataUrl) {
    qr.src = state.config.qrDataUrl;
    qr.hidden = false;
  } else {
    qr.hidden = true;
  }
  if (state.config.logoDataUrl) {
    logo.src = state.config.logoDataUrl;
    logo.hidden = false;
  } else {
    logo.hidden = true;
  }
}

function renderProfiles() {
  const profiles = readProfiles();
  if (!profiles.length) {
    els["profile-list"].innerHTML = `<p class="hint">No saved profiles yet.</p>`;
    return;
  }
  els["profile-list"].innerHTML = profiles
    .map(
      (profile) => `
      <div class="profile-item">
        <strong>${escapeAttr(profile.name)}</strong>
        <span>
          <button type="button" class="btn btn-small" data-load-profile="${profile.id}">Load</button>
          <button type="button" class="btn btn-small btn-danger" data-delete-profile="${profile.id}">Delete</button>
        </span>
      </div>`
    )
    .join("");
}

function fillForm() {
  const c = state.config;
  els["field-name"].value = c.name;
  els["field-tagline"].value = c.tagline;
  els["field-location"].value = c.location;
  els["field-maps"].value = c.mapsUrl;
  els["field-currency"].value = c.currency;
  els["field-hours"].value = c.hours;
  els["field-destination"].value = c.destinationValue;
  els["field-deposit"].value = c.depositNote;
  els["field-accent"].value = c.accent;
  els["field-hide-branding"].checked = c.hideBranding;
  document.querySelectorAll('input[name="destination"]').forEach((input) => {
    input.checked = input.value === c.destination;
  });
  const [label, placeholder] = destinationCopy(c.destination);
  els["destination-label"].textContent = label;
  els["field-destination"].placeholder = placeholder;
  renderDays();
  renderSlots();
  renderServices();
  renderThemes();
  renderThumbs();
  renderPresets();
  renderProfiles();
  els["btn-pro"].textContent = state.isPro ? "Pro unlocked" : "Unlock Pro";
}

function refreshPreview() {
  mountBookingPage(els["preview-root"], liveConfig());
}

function persistAndRender({ form = false, keepServices = false } = {}) {
  state.config = normalizeConfig(state.config);
  saveDraft();
  if (form) fillForm();
  else {
    renderDays();
    renderSlots();
    if (!keepServices) renderServices();
    renderThemes();
    renderThumbs();
    renderPresets();
  }
  refreshPreview();
}

function requirePro(feature) {
  if (state.isPro) return true;
  openProModal(`${feature} is included with SlotPage Pro.`);
  return false;
}

function openProModal(message) {
  const price = `${SLOTPAGE_CONFIG.PRICE_USD} / ${SLOTPAGE_CONFIG.PRICE_PHP}`;
  els["pro-copy"].textContent =
    message ||
    `One-time license for unlimited services, branding, QR deposits, standalone export, and saved profiles. ${price}.`;
  els["field-license"].value = "";
  if (!SLOTPAGE_CONFIG.GUMROAD_PRODUCT_ID) {
    els["pro-status"].textContent =
      "Pro unlock is not configured yet. Add GUMROAD_PRODUCT_ID in src/config.js. For help, email " +
      SLOTPAGE_CONFIG.SUPPORT_EMAIL +
      ".";
  } else {
    els["pro-status"].textContent = "";
  }
  if (SLOTPAGE_CONFIG.GUMROAD_PRODUCT_URL) {
    els["pro-buy"].hidden = false;
    els["pro-buy"].href = SLOTPAGE_CONFIG.GUMROAD_PRODUCT_URL;
  } else {
    els["pro-buy"].hidden = true;
  }
  els["pro-modal"].showModal();
}

async function verifyLicense() {
  const key = els["field-license"].value.trim();
  if (!SLOTPAGE_CONFIG.GUMROAD_PRODUCT_ID) {
    els["pro-status"].textContent =
      "Pro unlock is not configured yet. Add GUMROAD_PRODUCT_ID in src/config.js. For help, email " +
      SLOTPAGE_CONFIG.SUPPORT_EMAIL +
      ".";
    return;
  }
  if (!key) {
    els["pro-status"].textContent = "Enter the license key from your Gumroad receipt.";
    return;
  }
  els["pro-status"].textContent = "Checking license…";
  try {
    const body = new URLSearchParams({
      product_id: SLOTPAGE_CONFIG.GUMROAD_PRODUCT_ID,
      license_key: key,
      increment_uses_count: "false",
    });
    const response = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = await response.json();
    if (!data.success) {
      els["pro-status"].textContent = data.message || "That license key could not be verified.";
      return;
    }
    localStorage.setItem(
      STORAGE_KEYS.license,
      JSON.stringify({
        verified: true,
        key,
        email: data.purchase?.email || "",
        verifiedAt: Date.now(),
      })
    );
    state.isPro = true;
    els["pro-status"].textContent = "Pro is unlocked on this browser.";
    fillForm();
    refreshPreview();
    showToast("SlotPage Pro unlocked.");
  } catch {
    els["pro-status"].textContent =
      "Could not reach Gumroad. Check your connection or email " + SLOTPAGE_CONFIG.SUPPORT_EMAIL + ".";
  }
}

function readProfiles() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.profiles) || "[]");
  } catch {
    return [];
  }
}

function writeProfiles(profiles) {
  localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
}

async function fileToDataUrl(file, maxSize = 720) {
  const raw = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  if (!file.type.startsWith("image/")) return raw;
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = raw;
  });
  const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
  return canvas.toDataURL(mime, 0.86);
}

function bindEditor() {
  const map = {
    "field-name": "name",
    "field-tagline": "tagline",
    "field-location": "location",
    "field-maps": "mapsUrl",
    "field-hours": "hours",
    "field-deposit": "depositNote",
    "field-destination": "destinationValue",
  };
  Object.entries(map).forEach(([id, key]) => {
    els[id].addEventListener("input", () => {
      state.config[key] = els[id].value;
      persistAndRender();
    });
  });

  els["field-currency"].addEventListener("change", () => {
    state.config.currency = els["field-currency"].value;
    persistAndRender();
  });

  els["preset-grid"].addEventListener("click", (event) => {
    const btn = event.target.closest("[data-preset]");
    if (!btn) return;
    const preset = getPreset(btn.dataset.preset);
    state.presetId = preset.id;
    state.config = normalizeConfig(preset.config);
    if (!state.isPro) {
      state.config.services = clampServices(state.config.services, false);
      state.config.theme = "clean";
      state.config.accent = "#0f766e";
    }
    persistAndRender({ form: true });
    showToast(`${preset.config.name} loaded.`);
  });

  els["day-pills"].addEventListener("click", (event) => {
    const btn = event.target.closest("[data-day]");
    if (!btn) return;
    const day = Number(btn.dataset.day);
    const days = new Set(state.config.days);
    if (days.has(day)) days.delete(day);
    else days.add(day);
    state.config.days = [...days];
    persistAndRender();
  });

  function addSlotsFromField() {
    const extra = parseSlots(els["field-slots"].value);
    if (!extra.length) return;
    state.config.slots = parseSlots([...state.config.slots, ...extra]);
    els["field-slots"].value = "";
    persistAndRender();
  }
  els["field-slots"].addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addSlotsFromField();
    }
  });
  els["field-slots"].addEventListener("change", addSlotsFromField);
  els["slot-chips"].addEventListener("click", (event) => {
    const btn = event.target.closest("[data-remove-slot]");
    if (!btn) return;
    state.config.slots = state.config.slots.filter((slot) => slot !== btn.dataset.removeSlot);
    persistAndRender();
  });

  els["btn-add-service"].addEventListener("click", () => {
    if (!canAddService(state.config.services, state.isPro)) {
      openProModal("Free pages include 3 services. Unlock Pro to add more.");
      return;
    }
    state.config.services.push(defaultService());
    persistAndRender({ form: true });
  });

  els["service-list"].addEventListener("input", (event) => {
    const item = event.target.closest(".service-item");
    if (!item) return;
    const index = Number(item.dataset.index);
    const key = event.target.dataset.svc;
    if (!key) return;
    const value = event.target.value;
    state.config.services[index][key] = key === "price" || key === "duration" ? Number(value) : value;
    persistAndRender({ keepServices: true });
  });

  els["service-list"].addEventListener("click", (event) => {
    const item = event.target.closest(".service-item");
    if (!item) return;
    const index = Number(item.dataset.index);
    if (event.target.closest("[data-remove-service]")) {
      if (state.config.services.length === 1) {
        showToast("Keep at least one service.");
        return;
      }
      state.config.services.splice(index, 1);
      persistAndRender({ form: true });
      return;
    }
    const moveBtn = event.target.closest("[data-move]");
    if (!moveBtn) return;
    const next = index + Number(moveBtn.dataset.move);
    if (next < 0 || next >= state.config.services.length) return;
    const list = state.config.services;
    [list[index], list[next]] = [list[next], list[index]];
    persistAndRender({ form: true });
  });

  document.querySelectorAll('input[name="destination"]').forEach((input) => {
    input.addEventListener("change", () => {
      state.config.destination = input.value;
      persistAndRender({ form: true });
    });
  });

  els["field-qr"].addEventListener("change", async () => {
    if (!requirePro("QR deposit uploads")) {
      els["field-qr"].value = "";
      return;
    }
    const file = els["field-qr"].files?.[0];
    if (!file) return;
    state.config.qrDataUrl = await fileToDataUrl(file, 640);
    persistAndRender();
  });

  els["field-logo"].addEventListener("change", async () => {
    if (!requirePro("Custom logo upload")) {
      els["field-logo"].value = "";
      return;
    }
    const file = els["field-logo"].files?.[0];
    if (!file) return;
    state.config.logoDataUrl = await fileToDataUrl(file, 480);
    persistAndRender();
  });

  els["theme-grid"].addEventListener("click", (event) => {
    const btn = event.target.closest("[data-theme]");
    if (!btn) return;
    if (btn.dataset.theme !== "clean" && !requirePro("Curated visual themes")) return;
    state.config.theme = btn.dataset.theme;
    persistAndRender();
  });

  els["field-accent"].addEventListener("input", () => {
    if (!state.isPro) {
      els["field-accent"].value = state.config.accent;
      requirePro("Custom accent color");
      return;
    }
    state.config.accent = els["field-accent"].value;
    persistAndRender();
  });

  els["field-hide-branding"].addEventListener("change", () => {
    if (!requirePro("Removing SlotPage branding")) {
      els["field-hide-branding"].checked = false;
      return;
    }
    state.config.hideBranding = els["field-hide-branding"].checked;
    persistAndRender();
  });

  $("btn-copy-link").addEventListener("click", async () => {
    const url = await currentShareUrl();
    await navigator.clipboard.writeText(url);
    showToast("Shareable booking link copied.");
  });

  $("btn-open-live").addEventListener("click", async () => {
    const url = await currentShareUrl();
    window.open(url, "_blank", "noopener");
  });

  $("btn-pro").addEventListener("click", () => openProModal());
  document.querySelectorAll("[data-open-pro]").forEach((btn) => {
    btn.addEventListener("click", () => openProModal());
  });
  $("btn-close-pro").addEventListener("click", () => els["pro-modal"].close());
  $("btn-verify-license").addEventListener("click", verifyLicense);

  $("btn-download-html").addEventListener("click", async () => {
    if (!requirePro("Standalone HTML download")) return;
    const html = await generateStandaloneHtml(liveConfig(), { isPro: true });
    downloadFile("index.html", html, "text/html;charset=utf-8");
    showToast("Standalone booking page downloaded.");
  });

  $("btn-embed").addEventListener("click", async () => {
    if (!requirePro("Embed snippet")) return;
    const snippet = generateEmbedSnippet(await currentShareUrl());
    await navigator.clipboard.writeText(snippet);
    showToast("Embed snippet copied.");
  });

  $("btn-export-json").addEventListener("click", () => {
    if (!requirePro("JSON export")) return;
    downloadFile("slotpage-config.json", exportConfigJson(state.config), "application/json");
  });

  $("field-import").addEventListener("change", async () => {
    if (!requirePro("JSON import")) {
      $("field-import").value = "";
      return;
    }
    const file = $("field-import").files?.[0];
    if (!file) return;
    try {
      state.config = importConfigJson(await file.text());
      persistAndRender({ form: true });
      showToast("Config imported.");
    } catch {
      showToast("That JSON file could not be imported.");
    }
  });

  $("btn-save-profile").addEventListener("click", () => {
    if (!requirePro("Saved business profiles")) return;
    const name = els["field-profile-name"].value.trim() || state.config.name;
    const profiles = readProfiles();
    profiles.unshift({
      id: `p_${Date.now()}`,
      name,
      config: state.config,
    });
    writeProfiles(profiles.slice(0, 20));
    els["field-profile-name"].value = "";
    renderProfiles();
    showToast("Business profile saved.");
  });

  els["profile-list"].addEventListener("click", (event) => {
    const loadId = event.target.closest("[data-load-profile]")?.dataset.loadProfile;
    const deleteId = event.target.closest("[data-delete-profile]")?.dataset.deleteProfile;
    if (loadId) {
      if (!requirePro("Saved business profiles")) return;
      const profile = readProfiles().find((item) => item.id === loadId);
      if (!profile) return;
      state.config = normalizeConfig(profile.config);
      persistAndRender({ form: true });
      showToast("Profile loaded.");
    }
    if (deleteId) {
      writeProfiles(readProfiles().filter((item) => item.id !== deleteId));
      renderProfiles();
    }
  });

  $("tab-edit").addEventListener("click", () => {
    document.body.classList.add("builder-edit");
    document.body.classList.remove("builder-preview");
    $("tab-edit").classList.add("btn-primary");
    $("tab-preview").classList.remove("btn-primary");
  });
  $("tab-preview").addEventListener("click", () => {
    document.body.classList.add("builder-preview");
    document.body.classList.remove("builder-edit");
    $("tab-preview").classList.add("btn-primary");
    $("tab-edit").classList.remove("btn-primary");
  });
}

async function bootLive(encoded) {
  document.body.className = "live-mode";
  els["builder-app"].hidden = true;
  els["live-app"].hidden = false;
  try {
    const config = await decodeConfig(encoded);
    document.title = `${config.name} · Book a visit`;
    mountBookingPage(els["live-root"], config);
  } catch {
    els["live-root"].innerHTML =
      `<article class="booking-page"><section class="bp-card"><h1>Link unavailable</h1><p>This booking link is incomplete or expired. Ask the business for a fresh SlotPage link.</p></section></article>`;
  }
}

function bootBuilder() {
  document.body.classList.add("builder-edit");
  els["live-app"].hidden = true;
  els["builder-app"].hidden = false;
  loadDraft();
  fillForm();
  bindEditor();
  refreshPreview();
}

async function boot() {
  cacheEls();
  loadLicense();
  const encoded = parseShareHash(window.location.hash);
  if (encoded) {
    await bootLive(encoded);
    return;
  }
  bootBuilder();
  window.addEventListener("hashchange", () => {
    const next = parseShareHash(window.location.hash);
    if (next) bootLive(next);
  });
}

boot();
