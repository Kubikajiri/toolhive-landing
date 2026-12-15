import { META_PIXEL_ID } from "./config";

/* ===== UTM: odczytujemy z adresu, z jakiego linku ktoś przyszedł, i wysyłamy to razem z zapisem.
   Trzymamy tylko w pamięci strony (nic nie zapisujemy w przeglądarce, więc nie trzeba na to zgody). ===== */
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;
export type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>;
const utm: Utm = {};

export function captureUtm() {
  const p = new URLSearchParams(window.location.search);
  for (const k of UTM_KEYS) { const v = p.get(k); if (v) utm[k] = v.slice(0, 100); }
}

export const getUtm = (): Utm => utm;

/* ===== Zgoda na cookies (marketingowe) ===== */
export type Consent = "granted" | "denied";
const CONSENT_STORE = "th-consent";
const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000; // po roku pytamy ponownie

export function getConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORE);
    if (!raw) return null;
    const { value, at } = JSON.parse(raw) as { value: Consent; at: number };
    if (Date.now() - at > CONSENT_MAX_AGE_MS) return null;
    return value === "granted" || value === "denied" ? value : null;
  } catch { return null; }
}

export function setConsent(value: Consent) {
  const previous = getConsent();
  try { localStorage.setItem(CONSENT_STORE, JSON.stringify({ value, at: Date.now() })); } catch { /* ignore */ }
  if (value === "granted") loadPixel();
  else if (previous === "granted") {
    // Cofnięcie zgody: usuwamy ciasteczka Meta i przeładowujemy stronę, żeby skrypt Pixela przestał działać
    for (const name of ["_fbp", "_fbc"]) {
      document.cookie = `${name}=; Max-Age=0; path=/`;
      document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname.replace(/^www\./, "")}`;
    }
    location.reload();
  }
}

export const pixelEnabled = () => Boolean(META_PIXEL_ID);

/* ===== Meta Pixel: ładowany dopiero po kliknięciu „Akceptuję” ===== */
type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; loaded: boolean; version: string; push: unknown };
declare global { interface Window { fbq?: Fbq; _fbq?: Fbq } }

let pixelLoaded = false;
export function loadPixel() {
  if (pixelLoaded || !META_PIXEL_ID || getConsent() !== "granted") return;
  pixelLoaded = true;
  /* Oficjalny kod bazowy Meta Pixel, przepisany bez eval-owania stringów */
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args); else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq; fbq.loaded = true; fbq.version = "2.0"; fbq.queue = [];
  window.fbq = fbq; window._fbq ??= fbq;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  fbq("init", META_PIXEL_ID);
  fbq("track", "PageView");
}

/* Zdarzenie „Lead” po udanym zapisie (tylko gdy jest zgoda i Pixel działa) */
export function trackLead() {
  if (pixelLoaded) window.fbq?.("track", "Lead");
}
