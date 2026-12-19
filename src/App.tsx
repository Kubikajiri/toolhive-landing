import { useEffect, useRef, useState, type FormEvent, type SyntheticEvent } from "react";
import { Box, Button, Checkbox, Container, Flex, Heading, Link, Section, Text, TextField } from "@radix-ui/themes";
import { CONTACT_EMAIL, MAILERLITE_FORM_URL, ML_FIELD_CITY, ML_FIELD_INTERESTS, ML_FIELD_UTM_CAMPAIGN, ML_FIELD_UTM_MEDIUM, ML_FIELD_UTM_SOURCE } from "./config";
import { getConsent, getUtm, pixelEnabled, setConsent, trackLead } from "./tracking";

/* Wysyłka szybsza niż to od wejścia na stronę = prawie na pewno bot */
const MIN_FILL_MS = 2500;

/* Ścieżka bazowa strony (inna na GitHub Pages, "/" lokalnie) */
const BASE = import.meta.env.BASE_URL;

/* Brakujący obrazek → zostaje gradientowe tło */
const hideBroken = (e: SyntheticEvent<HTMLImageElement>) => e.currentTarget.classList.add("is-broken");

function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" className="text-brass">
      <path d="M16 2l12 7v14l-12 7-12-7V9z" stroke="currentColor" strokeWidth="2.5" />
      <path d="M11 13h10M16 13v9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
    </svg>
  );
}

/* Kafelki zainteresowań (opcjonalne, można zaznaczyć kilka) */
const INTERESTS = ["Drewno", "Metal", "Druk 3D", "Naprawy", "Jeszcze nie wiem"];

/* Miasto (opcjonalne): najpierw Trójmiasto, potem największe miasta Polski alfabetycznie */
const CITIES_TRICITY = ["Gdańsk", "Gdynia", "Sopot"];
const CITIES_OTHER = ["Białystok", "Bydgoszcz", "Katowice", "Kraków", "Lublin", "Łódź", "Poznań", "Szczecin", "Warszawa", "Wrocław"];

/* Wysyłka do MailerLite. Ich formularze przyjmują POST z innej domeny i odpowiadają {"success": true}.
   Gdyby przeglądarka zablokowała odczyt odpowiedzi (CORS), wysyłamy jeszcze raz „na ślepo”. */
async function sendToMailerLite(data: FormData) {
  try {
    const res = await fetch(MAILERLITE_FORM_URL, { method: "POST", body: data, headers: { Accept: "application/json" } });
    const json = await res.json().catch(() => null) as { success?: boolean } | null;
    if (!res.ok || json?.success === false) throw new Error(String(res.status));
  } catch (err) {
    if (!(err instanceof TypeError)) throw err; // błąd z serwera = prawdziwy błąd
    await fetch(MAILERLITE_FORM_URL, { method: "POST", body: data, mode: "no-cors" });
  }
}

function SignupForm() {
  const [email, setEmail] = useState("");
  const [consent, setConsentBox] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const startedAt = useRef(Date.now());

  const toggle = (v: string) => setInterests((cur) => cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (honeypot.current?.value) { setStatus("done"); return; } // bot: udajemy sukces, nic nie wysyłamy
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setMsg({ text: "Podaj poprawny adres e-mail.", ok: false });
    if (!consent) return setMsg({ text: "Zaznacz zgodę, żebyśmy mogli do Ciebie napisać.", ok: false });
    if (Date.now() - startedAt.current < MIN_FILL_MS) return setMsg({ text: "Chwileczkę… spróbuj kliknąć jeszcze raz.", ok: false });

    setStatus("sending");
    setMsg(null);
    const data = new FormData();
    data.append("fields[email]", email.trim());
    if (ML_FIELD_INTERESTS && interests.length) data.append(`fields[${ML_FIELD_INTERESTS}]`, interests.join(", "));
    if (ML_FIELD_CITY && city) data.append(`fields[${ML_FIELD_CITY}]`, city);
    const utm = getUtm();
    if (ML_FIELD_UTM_SOURCE && utm.utm_source) data.append(`fields[${ML_FIELD_UTM_SOURCE}]`, utm.utm_source);
    if (ML_FIELD_UTM_MEDIUM && utm.utm_medium) data.append(`fields[${ML_FIELD_UTM_MEDIUM}]`, utm.utm_medium);
    if (ML_FIELD_UTM_CAMPAIGN && utm.utm_campaign) data.append(`fields[${ML_FIELD_UTM_CAMPAIGN}]`, utm.utm_campaign);
    data.append("ml-submit", "1");
    data.append("anticsrf", "true");
    try {
      if (!MAILERLITE_FORM_URL) throw new Error("brak MAILERLITE_FORM_URL w config.ts");
      await sendToMailerLite(data);
      trackLead();
      setStatus("done");
      setMsg(null); // komunikat sukcesu jest w ramce powyżej
    } catch {
      setStatus("idle");
      setMsg({ text: "Ups, nie udało się wysłać. Spróbuj ponownie za chwilę.", ok: false });
    }
  }

  return (
    <form id="zapis" onSubmit={onSubmit} noValidate className="reveal" style={{ ["--d" as string]: "300ms", maxWidth: "36rem", marginTop: "2.5rem", scrollMarginTop: "6rem" }}>
      {status === "done" ? (
        <Box p="4" style={{ border: "2px solid var(--brass)", background: "color-mix(in srgb, var(--brass) 10%, transparent)" }}>
          <Text size="4" style={{ color: "#fff" }}>
            <strong style={{ color: "var(--brass-300)" }}>Jesteś na liście!</strong> Napiszemy, gdy tylko otworzymy drzwi warsztatu.
          </Text>
        </Box>
      ) : (
        <>
          <Flex direction={{ initial: "column", sm: "row" }} gap="3">
            <Box flexGrow="1">
              <label htmlFor="email" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Adres e-mail</label>
              <TextField.Root id="email" type="email" size="3" placeholder="twoj@email.pl" autoComplete="email" inputMode="email"
                value={email} onChange={(e) => setEmail(e.target.value)} style={{ height: "3.75rem", fontSize: "1.125rem" }} />
            </Box>
            <Button type="submit" size="4" color="red" className="btn-cta" disabled={status === "sending"} style={{ height: "3.75rem" }}>
              {status === "sending" ? "Wysyłam…" : "Daj mi znać"}
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="2.2" /></svg>
            </Button>
          </Flex>
          {ML_FIELD_INTERESTS && (
            <fieldset className="interests">
              <legend>Co Cię ciągnie? <span>(opcjonalnie, możesz kilka)</span></legend>
              <div>
                {INTERESTS.map((v) => (
                  <button key={v} type="button" className="chip" aria-pressed={interests.includes(v)} onClick={() => toggle(v)}>{v}</button>
                ))}
              </div>
            </fieldset>
          )}
          {ML_FIELD_CITY && (
            <div className="city">
              <label htmlFor="city">Skąd jesteś? <span>(opcjonalnie)</span></label>
              <select id="city" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2">
                <option value="">Wybierz miasto</option>
                <optgroup label="Trójmiasto">{CITIES_TRICITY.map((c) => <option key={c}>{c}</option>)}</optgroup>
                <optgroup label="Inne duże miasta">{CITIES_OTHER.map((c) => <option key={c}>{c}</option>)}</optgroup>
                <option value="Inne">Inne miasto</option>
              </select>
            </div>
          )}
          {/* Pułapka na boty: schowana poza ekranem (nie "hidden", bo boty pomijają ukryte pola) */}
          <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}>
            <label htmlFor="website">Zostaw to pole puste</label>
            <input ref={honeypot} id="website" type="text" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <Text as="label" size="2" mt="4" style={{ display: "flex", gap: ".75rem", alignItems: "flex-start", color: "#a8a29e", cursor: "pointer" }}>
            <Checkbox size="3" checked={consent} onCheckedChange={(v) => setConsentBox(v === true)} style={{ marginTop: 2 }} />
            <span>
              Zgadzam się na przetwarzanie mojego adresu e-mail przez ToolHive (Gdynia) w celu poinformowania mnie o otwarciu warsztatu.
              Zgodę mogę wycofać w każdej chwili, klikając link w mailu lub pisząc na <Link href={`mailto:${CONTACT_EMAIL}`} underline="always">{CONTACT_EMAIL}</Link>.
              Szczegóły w <Link href={`${BASE}polityka-prywatnosci/`} underline="always">polityce prywatności</Link>.
            </span>
          </Text>
        </>
      )}
      <Text as="p" size="2" weight="medium" mt="4" role="status" aria-live="polite"
        style={{ minHeight: "1.5rem", color: msg?.ok ? "var(--brass-300)" : "#f87171" }}>
        {msg?.text}
      </Text>
    </form>
  );
}

/* ===== Baner cookies: Pixel ładuje się tylko po „Akceptuję”. Oba przyciski równie widoczne (wymóg UODO/EROD). ===== */
const OPEN_COOKIES = "th-open-cookies";
function CookieBanner() {
  const [open, setOpen] = useState(() => pixelEnabled() && getConsent() === null);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_COOKIES, show);
    return () => window.removeEventListener(OPEN_COOKIES, show);
  }, []);
  if (!open || !pixelEnabled()) return null;
  const choose = (v: "granted" | "denied") => { setOpen(false); setConsent(v); };
  return (
    <div className="cookie-banner" role="dialog" aria-modal="false" aria-labelledby="cookie-title">
      <Container size="4">
        <Flex direction={{ initial: "column", md: "row" }} gap="4" align={{ md: "center" }} justify="between">
          <Box style={{ maxWidth: "48rem" }}>
            <Text as="p" id="cookie-title" weight="bold" size="3">Ciasteczka reklamowe</Text>
            <Text as="p" size="2" mt="1">
              Za Twoją zgodą użyjemy Meta Pixel (Facebook, Instagram), żeby sprawdzić, które reklamy przyprowadzają ludzi do warsztatu.
              Bez zgody strona działa tak samo. Zdanie zmienisz w każdej chwili w stopce.{" "}
              <Link href={`${BASE}polityka-prywatnosci/#cookies`} underline="always">Więcej</Link>
            </Text>
          </Box>
          <Flex gap="3" flexShrink="0">
            <Button size="3" variant="outline" className="cookie-btn" onClick={() => choose("denied")}>Odrzucam</Button>
            <Button size="3" variant="outline" className="cookie-btn" onClick={() => choose("granted")}>Akceptuję</Button>
          </Flex>
        </Flex>
      </Container>
    </div>
  );
}

function Hero() {
  const video = useRef<HTMLVideoElement>(null);
  /* Wideo w tle: tylko gdy użytkownik nie ogranicza ruchu / danych */
  useEffect(() => {
    const v = video.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!v || reduce || saveData) return; // zostaje poster (hero.jpg)
    v.src = `${BASE}assets/web/hero.mp4`;
    v.play().catch(() => {});
  }, []);

  return (
    <header className="hero grain">
      <video ref={video} poster={`${BASE}assets/web/hero.jpeg`} muted loop playsInline preload="none" aria-hidden="true" />
      <div className="overlay" aria-hidden="true" />
      <div className="glow" aria-hidden="true" />

      <Box className="hero-content" px={{ initial: "5", sm: "6", lg: "8" }}>
        <Flex asChild justify="between" align="center" pt="5">
          <nav>
            <Link href={BASE} underline="none" className="display tap" style={{ color: "#fff", fontSize: "1.5rem", display: "flex", alignItems: "center", gap: ".5rem", letterSpacing: ".04em" }}>
              <Logo /> Tool<span className="text-brass">Hive</span>
            </Link>
            <Box display={{ initial: "none", sm: "block" }}>
              <Link href="#zapis" underline="none" size="2" weight="medium" className="tap"
                style={{ color: "#d6d3d1", textTransform: "uppercase", letterSpacing: ".2em" }}>Zapisz się</Link>
            </Box>
          </nav>
        </Flex>

        <Box className="hero-top" pt={{ initial: "6", sm: "9" }} pb={{ initial: "8", sm: "9" }} style={{ maxWidth: "64rem" }}>
          <p className="badge reveal"><span className="dot" />Wkrótce otwarcie · Trójmiasto</p>
          <Heading as="h1" className="display reveal" mt="5" style={{ ["--d" as string]: "100ms" }}>
            Każdy może zacząć.<br />
            <span className="text-brass">Bez własnych maszyn</span><br />
            i doświadczenia.
          </Heading>
          <Text as="p" size={{ initial: "4", sm: "5" }} mt="5" className="reveal" style={{ ["--d" as string]: "200ms", maxWidth: "42rem", color: "#d6d3d1", lineHeight: 1.6 }}>
            Otwarty warsztat w Trójmieście: maszyny do drewna i metalu, drukarki 3D i instruktorzy, którzy pokażą Ci wszystko od pierwszego cięcia.
            Mieszkasz w bloku? Spoko. Przestrzeń, narzędzia i wiedzę masz u nas.
          </Text>
          <SignupForm />
        </Box>
      </Box>
      <div className="hazard" aria-hidden="true" />
    </header>
  );
}

const benefits = [
  { cls: "big m1", img: `${BASE}assets/web/kurs.jpg`, alt: "Dwie osoby przy stole warsztatowym omawiają drewniany element", title: "Kurs od zera z instruktorem",
    text: "Pierwsze zajęcia bez stresu: BHP, obsługa maszyn i Twój pierwszy projekt. Małe grupy, ktoś zawsze stoi obok." },
  { cls: "m2", img: `${BASE}assets/web/stolarka.jpg`, alt: "Cięcie drewna na pile taśmowej", title: "Stolarka: od deski do mebla",
    text: "Półka, stołek albo deska do krojenia. Maszyny do drewna czekają na miejscu, a instruktor pokaże, jak z nich bezpiecznie korzystać." },
  { cls: "m3", img: `${BASE}assets/web/druk-3d.jpg`, alt: "Drukarka 3D drukuje miedziany element", title: "Druk 3D",
    text: "Wydrukuj własny uchwyt, część zamienną albo prezent. Pokażemy Ci, jak przygotować plik i uruchomić drukarkę." },
];

function Benefits() {
  return (
    <Section id="korzysci" size={{ initial: "3", sm: "4" }} px={{ initial: "5", sm: "6", lg: "8" }}>
      <Container size="4">
        <Flex direction={{ initial: "column", sm: "row" }} justify="between" align={{ sm: "end" }} gap="4">
          <Heading as="h2" className="display" style={{ fontSize: "clamp(2.5rem, 7vw, 5rem)", color: "var(--walnut)" }}>
            Przychodzisz z pomysłem.<br /><span className="text-brass-700">Resztę masz na miejscu.</span>
          </Heading>
          <Text as="p" className="text-steel-700" style={{ maxWidth: "24rem" }}>Nie musisz nic kupować ani wiedzieć, od czego zacząć. Materiały kupisz na miejscu, a niedokończony projekt zostawisz w swojej szafce.</Text>
        </Flex>

        <div className="benefits" style={{ marginTop: "3.5rem" }}>
          {benefits.map((b, i) => (
            <article key={b.title} className={`card ${i === 0 ? "big" : ""}`}>
              <div className={`media ${b.cls.split(" ").pop()}`}>
                <img src={b.img} alt={b.alt} loading="lazy" decoding="async" onError={hideBroken} />
              </div>
              <Box p={i === 0 ? { initial: "6", sm: "7" } : "5"}>
                <Heading as="h3" className="display" style={{ fontSize: i === 0 ? "clamp(2.25rem, 5vw, 3rem)" : "1.5rem", color: "var(--walnut)" }}>
                  {b.title}
                </Heading>
                <Text as="p" size={i === 0 ? "4" : "2"} mt="3" style={{ color: "color-mix(in srgb, var(--walnut) 80%, transparent)", lineHeight: 1.65, maxWidth: "36rem" }}>
                  {b.text}
                </Text>
              </Box>
            </article>
          ))}
        </div>

        {/* O mnie */}
        <div className="about" style={{ marginTop: "6rem" }}>
          <div className="portrait">
            <span className="display" aria-hidden="true">J</span>
            <img src={`${BASE}assets/founder.jpg`} alt="Jerzy, założyciel ToolHive" loading="lazy" decoding="async" onError={hideBroken} />
          </div>
          <Box>
            <Heading as="h2" className="display" style={{ fontSize: "clamp(2.25rem, 5vw, 3rem)", color: "var(--walnut)" }}>Cześć, jestem Jerzy</Heading>
            <Text as="p" size="4" mt="5" style={{ lineHeight: 1.65, maxWidth: "65ch" }}>
              Urodzony w Trójmieście, na co dzień pracuję w korporacji, po godzinach uwielbiam tworzyć rzeczy z gliny i majsterkować.
            </Text>
            <Text as="p" size="4" mt="4" style={{ lineHeight: 1.65, maxWidth: "65ch" }}>
              Widziałem, jak znajomi rezygnują z pasji przez brak miejsca, czasu i narzędzi. Dlatego tworzę ToolHive: warsztat, w którym poczujesz się jak na siłowni z kumplami.
            </Text>
          </Box>
        </div>

        {/* CTA powtórka */}
        <Flex className="cta-box" direction={{ initial: "column", sm: "row" }} align={{ initial: "start", sm: "center" }} justify="between" gap="5"
          p={{ initial: "6", sm: "8" }} mt="9">
          <Box>
            <Text as="p" className="display" style={{ fontSize: "clamp(1.875rem, 4vw, 2.25rem)", color: "var(--walnut)" }}>Drewno · Metal · Druk 3D</Text>
            <Text as="p" mt="2" className="text-steel-700">Pierwsze osoby z listy dostaną zaproszenie na dzień otwarty i zniżkę na kurs.</Text>
          </Box>
          <Button asChild size="4" color="red" className="btn-cta"><a href="#zapis">Zapisz się</a></Button>
        </Flex>
      </Container>
    </Section>
  );
}

function Footer() {
  return (
    <Box asChild px={{ initial: "5", sm: "6", lg: "8" }} py="8">
      <footer className="footer">
        <Container size="4">
          <div style={{ display: "grid", gap: "2.5rem", gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))" }}>
            <Box>
              <Text as="p" className="display" style={{ fontSize: "1.5rem", color: "var(--cream)" }}>Tool<span className="text-brass">Hive</span></Text>
              <Text as="p" size="2" mt="2" className="muted">Otwarty warsztat dla każdego.<br />Trójmiasto.</Text>
            </Box>
            <Box>
              <Heading as="h2" className="eyebrow muted" style={{ fontFamily: "inherit" }}>Kontakt</Heading>
              <Flex direction="column" gap="1" mt="3">
                <Link href={`mailto:${CONTACT_EMAIL}`} underline="hover" className="tap">{CONTACT_EMAIL}</Link>
                <Text className="muted">Trójmiasto (adres podamy przed otwarciem)</Text>
              </Flex>
            </Box>
            <Box>
              <Heading as="h2" className="eyebrow muted" style={{ fontFamily: "inherit" }}>Obserwuj</Heading>
              <Flex gap="3" mt="3">
                <a className="social" href="https://www.instagram.com/toolhive1" target="_blank" rel="noopener" aria-label="Instagram">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
                </a>
                <a className="social" href="https://facebook.com/toolhive.gdynia" target="_blank" rel="noopener" aria-label="Facebook">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8V6.5c0-.8.2-1.5 1.5-1.5H17V2h-2.6C11.6 2 11 3.8 11 5.9V8H9v3h2v11h3V11h2.5l.5-3z" /></svg>
                </a>
              </Flex>
            </Box>
          </div>
          <Text as="p" size="1" mt="8" className="muted" style={{ paddingTop: "1.5rem", borderTop: "1px solid color-mix(in srgb, var(--cream) 15%, transparent)" }}>
            © {new Date().getFullYear()} ToolHive. Wszystkie prawa zastrzeżone. · <Link href={`${BASE}polityka-prywatnosci/`} underline="always" style={{ color: "inherit" }}>Polityka prywatności</Link>
            {pixelEnabled() && <> · <button type="button" className="link-btn" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIES))}>Ustawienia cookies</button></>}
          </Text>
        </Container>
      </footer>
    </Box>
  );
}

export default function App() {
  return (
    <>
      <Hero />
      <main><Benefits /></main>
      <Footer />
      <CookieBanner />
    </>
  );
}
