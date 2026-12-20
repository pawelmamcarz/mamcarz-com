const topics = new Map([
  ["procurement", "Zakupy"], ["apps", "Aplikacje"], ["aviation", "Lotnictwo"], ["other", "Inne"],
  ["ariba", "SAP Ariba"], ["public", "Zamówienia publiczne"], ["transformation", "Transformacja zakupów"],
  ["folwark", "Pilotaż Folwark"], ["projects", "Projekty"], ["speaking", "Wystąpienia"], ["model", "Procurement 2026"]
]);

export async function sendContact(body, env, network, verify = fetch) {
  const { email, message, topic, language, token } = body ?? {};
  if (!topics.has(topic) || !["pl", "en"].includes(language)
    || typeof email !== "string" || email.length > 254
    || !/^[a-z0-9._%+'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)
    || typeof message !== "string" || !message.trim() || message.length > 3000) return 400;
  if (!network || !env.TURNSTILE_SECRET || !env.CONTACT_EMAIL?.send || !env.CONTACT_LIMITER?.limit) return 503;
  if (typeof token !== "string" || !token || token.length > 2048) return 403;
  const limited = await env.CONTACT_LIMITER.limit({ key: network });
  if (limited?.success !== true) return 429;

  const response = await verify("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token }),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) return 503;
  const result = await response.json();
  if (result.success !== true || result.action !== "contact" || result.hostname !== "mamcarz.com") return 403;

  const sent = await env.CONTACT_EMAIL.send({
    from: { name: "mamcarz.com", email: "formularz@kontakt.mamcarz.com" },
    to: "pawel@mamcarz.com",
    replyTo: email,
    subject: `[mamcarz.com] ${topics.get(topic)} (${language.toUpperCase()})`,
    text: `Formularz mamcarz.com\nTemat: ${topics.get(topic)}\nOdpowiedz do: ${email}\n\n${message.trim()}`
  });
  return sent?.messageId ? 202 : 502;
}
