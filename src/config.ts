/* ===== KONFIGURACJA =====
   Formspree: "https://formspree.io/f/XXXXXXX"
   Google Form: "https://docs.google.com/forms/d/e/<ID>/formResponse" + ustaw FORM_FIELD na "entry.123456789" */
export const FORM_URL = "https://formspree.io/f/YOUR_FORM_ID";
export const FORM_FIELD = "email";
export const CONTACT_EMAIL = "hej@toolhive.pl";

/* Cloudflare Turnstile (ochrona przed botami). Klucz "Site Key" z dash.cloudflare.com → Turnstile.
   Pusty = widżet się nie ładuje (np. lokalnie). "Secret Key" wklejasz w ustawieniach formularza w Formspree, NIE tutaj. */
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGwweQG7owS1Ticp";
