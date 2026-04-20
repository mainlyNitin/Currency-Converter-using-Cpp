const STORAGE_KEY = "cc:lastPair:v1";
const REQUEST_TIMEOUT_MS = 8500;

const currencies = [
  { code: "USD", label: "US Dollar (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "GBP", label: "British Pound (GBP)" },
  { code: "JPY", label: "Japanese Yen (JPY)" },
  { code: "CHF", label: "Swiss Franc (CHF)" },
  { code: "CAD", label: "Canadian Dollar (CAD)" },
  { code: "AUD", label: "Australian Dollar (AUD)" },
  { code: "NZD", label: "New Zealand Dollar (NZD)" },
  { code: "SEK", label: "Swedish Krona (SEK)" },
  { code: "NOK", label: "Norwegian Krone (NOK)" },
  { code: "DKK", label: "Danish Krone (DKK)" },
  { code: "PLN", label: "Polish Zloty (PLN)" },
  { code: "CZK", label: "Czech Koruna (CZK)" },
  { code: "HUF", label: "Hungarian Forint (HUF)" },
  { code: "RON", label: "Romanian Leu (RON)" },
  { code: "BGN", label: "Bulgarian Lev (BGN)" },
  { code: "TRY", label: "Turkish Lira (TRY)" },
  { code: "INR", label: "Indian Rupee (INR)" },
  { code: "CNY", label: "Chinese Yuan (CNY)" },
  { code: "HKD", label: "Hong Kong Dollar (HKD)" },
  { code: "SGD", label: "Singapore Dollar (SGD)" },
  { code: "KRW", label: "South Korean Won (KRW)" },
  { code: "MXN", label: "Mexican Peso (MXN)" },
  { code: "BRL", label: "Brazilian Real (BRL)" },
  { code: "ZAR", label: "South African Rand (ZAR)" },
  { code: "ILS", label: "Israeli Shekel (ILS)" },
  { code: "THB", label: "Thai Baht (THB)" },
  { code: "PHP", label: "Philippine Peso (PHP)" },
  { code: "MYR", label: "Malaysian Ringgit (MYR)" },
  { code: "IDR", label: "Indonesian Rupiah (IDR)" },
  { code: "ISK", label: "Icelandic Krona (ISK)" },
];

const amountEl = document.getElementById("amount");
const amountHintEl = document.getElementById("amount-hint");
const fromEl = document.getElementById("from");
const toEl = document.getElementById("to");
const swapEl = document.getElementById("swap");
const formEl = document.getElementById("converter-form");
const convertEl = document.getElementById("convert");
const resultInnerEl = document.getElementById("result-inner");
const metaLineEl = document.getElementById("meta-line");

function populateSelects() {
  const fragFrom = document.createDocumentFragment();
  const fragTo = document.createDocumentFragment();
  for (const c of currencies) {
    const o1 = document.createElement("option");
    o1.value = c.code;
    o1.textContent = c.label;
    fragFrom.appendChild(o1);

    const o2 = document.createElement("option");
    o2.value = c.code;
    o2.textContent = c.label;
    fragTo.appendChild(o2);
  }
  fromEl.appendChild(fragFrom);
  toEl.appendChild(fragTo);
}

function loadPair() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.from !== "string" || typeof parsed.to !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

function savePair(from, to) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ from, to }));
  } catch {
    /* ignore */
  }
}

function setDefaultSelection() {
  const saved = loadPair();
  const from = saved?.from && currencies.some((c) => c.code === saved.from) ? saved.from : "USD";
  const to = saved?.to && currencies.some((c) => c.code === saved.to) ? saved.to : "EUR";
  fromEl.value = from;
  toEl.value = to;
  if (from === to) {
    const alt = currencies.find((c) => c.code !== from)?.code ?? "EUR";
    toEl.value = alt;
  }
}

function parseAmount(raw) {
  const normalized = String(raw).trim().replace(/,/g, "");
  if (normalized === "") return { ok: false, value: NaN, message: "Enter an amount." };
  const n = Number(normalized);
  if (!Number.isFinite(n)) return { ok: false, value: NaN, message: "That is not a valid number." };
  if (n < 0) return { ok: false, value: n, message: "Amount cannot be negative." };
  return { ok: true, value: n, message: "" };
}

function formatMoney(value, currencyCode) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: currencyCode === "JPY" || currencyCode === "HUF" || currencyCode === "ISK" ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currencyCode}`;
  }
}

function formatPlain(value, maxFractionDigits) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: maxFractionDigits }).format(value);
}

async function fetchRate(from, to) {
  if (from === to) {
    return { date: new Date().toISOString().slice(0, 10), rate: 1, source: "Local" };
  }

  const providers = [
    async () => {
      const url = `https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
      const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS);
      const rate = data?.rates?.[to];
      if (typeof rate !== "number" || !Number.isFinite(rate)) {
        throw new Error("Invalid Frankfurter response.");
      }
      return { date: data.date, rate, source: "Frankfurter (ECB)" };
    },
    async () => {
      const url = `https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`;
      const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS);
      const rate = data?.rates?.[to];
      if (typeof rate !== "number" || !Number.isFinite(rate)) {
        throw new Error("Invalid ExchangeRate-API response.");
      }
      const date = typeof data?.time_last_update_utc === "string" ? formatUtcDate(data.time_last_update_utc) : todayIso();
      return { date, rate, source: "ExchangeRate-API" };
    },
  ];

  const errors = [];
  for (const getRate of providers) {
    try {
      return await getRate();
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  throw new Error(
    "Unable to fetch live exchange rates right now. Please check internet/proxy/firewall and try again."
  );
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatUtcDate(utcText) {
  const d = new Date(utcText);
  return Number.isNaN(d.valueOf()) ? todayIso() : d.toISOString().slice(0, 10);
}

async function fetchJsonWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(text || `Request failed (${res.status})`);
    }
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

function setLoading(isLoading) {
  convertEl.disabled = isLoading;
  convertEl.classList.toggle("loading", isLoading);
}

function renderError(message) {
  resultInnerEl.innerHTML = `<p class="error">${escapeHtml(message)}</p>`;
  metaLineEl.textContent = "";
}

function renderPlaceholder() {
  resultInnerEl.innerHTML = `
    <p class="result-placeholder">
      Enter an amount and press <kbd>Enter</kbd> or choose
      <strong>Convert</strong>.
    </p>`;
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function convert() {
  const parsed = parseAmount(amountEl.value);
  if (!parsed.ok) {
    renderError(parsed.message);
    return;
  }

  const from = fromEl.value;
  const to = toEl.value;
  savePair(from, to);

  setLoading(true);
  try {
    const { date, rate, source } = await fetchRate(from, to);
    const out = parsed.value * rate;

    const main = formatMoney(out, to);
    const sub =
      from === to
        ? "Same currency — no conversion needed."
        : `${formatMoney(parsed.value, from)} at ${formatPlain(rate, 6)} ${to} per 1 ${from}.`;

    resultInnerEl.innerHTML = `
      <p class="result-main">${escapeHtml(main)}</p>
      <p class="result-sub">${escapeHtml(sub)}</p>
      <div class="rate-pill" title="ECB reference rate date">Rate date: <strong>${escapeHtml(date)}</strong></div>
    `;

    metaLineEl.textContent = `Updated for ${date} · Source: ${source}`;
  } catch (err) {
    const msg =
      err instanceof DOMException && err.name === "AbortError"
        ? "Request timed out. Please check internet connection and try again."
        : err instanceof Error
          ? err.message
          : "Something went wrong.";
    renderError(msg);
  } finally {
    setLoading(false);
  }
}

function swapCurrencies() {
  const a = fromEl.value;
  fromEl.value = toEl.value;
  toEl.value = a;
  swapEl.classList.remove("spin");
  void swapEl.offsetWidth;
  swapEl.classList.add("spin");
  savePair(fromEl.value, toEl.value);
}

function updateAmountHint() {
  const parsed = parseAmount(amountEl.value);
  amountHintEl.textContent = parsed.ok ? "" : parsed.message;
}

populateSelects();
setDefaultSelection();
renderPlaceholder();
metaLineEl.textContent = "Tip: Press Enter anywhere in the form to convert.";

amountEl.addEventListener("input", updateAmountHint);
amountEl.addEventListener("change", updateAmountHint);

formEl.addEventListener("submit", (e) => {
  e.preventDefault();
  void convert();
});

swapEl.addEventListener("click", () => {
  swapCurrencies();
});

fromEl.addEventListener("change", () => savePair(fromEl.value, toEl.value));
toEl.addEventListener("change", () => savePair(fromEl.value, toEl.value));

void convert();
