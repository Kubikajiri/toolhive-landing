/* ===== KONFIGURACJA ===== */

/* MailerLite: adres z kodu formularza (Forms → Embedded forms → Embed form → HTML code),
   z atrybutu action="https://assets.mailerlite.com/jsonp/<konto>/forms/<formularz>/subscribe".
   Pusty = formularz pokaże komunikat o błędzie zamiast wysyłać. */
export const MAILERLITE_FORM_URL = "https://assets.mailerlite.com/jsonp/2871059/forms/206951328949208227/subscribe";

/* Nazwy pól w MailerLite (Subscribers → Fields). Pole puste ("") = nie wysyłamy tej informacji.
   Każde z tych pól musi też być dodane do formularza w MailerLite (może być ukryte). */
export const ML_FIELD_INTERESTS = "zainteresowania";
export const ML_FIELD_CITY = "city"; // wbudowane pole „Miasto” w MailerLite
export const ML_FIELD_UTM_SOURCE = "utm_source";
export const ML_FIELD_UTM_MEDIUM = "utm_medium";
export const ML_FIELD_UTM_CAMPAIGN = "utm_campaign";

/* Meta Pixel: ID z Meta Events Manager (same cyfry). Ładuje się WYŁĄCZNIE po zgodzie na cookies.
   Pusty = baner cookies się nie pokazuje i nic nie jest śledzone. */
export const META_PIXEL_ID = "1638272217982714";

export const CONTACT_EMAIL = "kontakt@toolhive.pl";
