// Build contact links from data attributes so the address is not plain text in
// visible homepage markup. This loop is safe on pages without email links.
document.querySelectorAll(".js-email").forEach((element) => {
  const user = element.dataset.user;
  const domain = element.dataset.domain;
  if (!user || !domain) return;
  const address = `${user}@${domain}`;
  element.href = `mailto:${address}`;
  const textSlot = element.querySelector(".js-email-text");
  if (textSlot) textSlot.textContent = address;
});

function initNavigation() {
  const toggle = document.getElementById("nav-toggle");
  const menu = document.getElementById("nav-menu");
  const overlay = document.getElementById("nav-overlay");
  if (!toggle || !menu) return;
  document.documentElement.classList.add("js");

  const group = menu.querySelector(".nav-group");
  const close = () => {
    if (group) group.open = false;
    menu.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    overlay?.classList.remove("is-open");
  };

  toggle.addEventListener("click", () => {
    const open = !menu.classList.contains("is-open");
    menu.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    overlay?.classList.toggle("is-open", open);
    if (open) menu.querySelector("summary, a[href]")?.focus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (group?.open) {
      group.open = false;
      group.querySelector("summary").focus();
    } else if (menu.classList.contains("is-open")) {
      close();
      toggle.focus();
    }
  });

  document.addEventListener("click", event => {
    if (group?.open && !group.contains(event.target)) group.open = false;
  });
  document.addEventListener("focusin", event => {
    if (group?.open && !group.contains(event.target)) group.open = false;
    if (menu.classList.contains("is-open") && !menu.contains(event.target) && !toggle.contains(event.target)) close();
  });

  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
  overlay?.addEventListener("click", close);
  let mobile = window.innerWidth < 760;
  window.addEventListener("resize", () => {
    const nextMobile = window.innerWidth < 760;
    if (mobile === nextMobile) return;
    mobile = nextMobile;
    if (mobile && document.activeElement && menu.contains(document.activeElement)) toggle.focus();
    close();
  });
  const siteNav = document.querySelector(".site-nav");
  if (siteNav) {
    let navTicking = false;
    window.addEventListener("scroll", () => {
      if (navTicking) return;
      navTicking = true;
      requestAnimationFrame(() => {
        siteNav.classList.toggle("nav-scrolled", window.scrollY > 80);
        navTicking = false;
      });
    }, { passive: true });
  }

  const currentPath = window.location.pathname;
  menu.querySelectorAll("a").forEach((link) => {
    const href = link.getAttribute("href");
    if (href && href !== "/" && href !== "/en/" && !href.includes("#") && currentPath.startsWith(href)) {
      link.classList.add("active");
    }
  });
}

function initBackToTop() {
  const backToTop = document.getElementById("backToTop");
  if (!backToTop) return;

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      backToTop.classList.toggle("visible", window.scrollY > 600);
      ticking = false;
    });
  }, { passive: true });

  backToTop.addEventListener("click", () => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  });
}

function getChatClientId() {
  const key = "mamcarz-chat-client-v1";
  try {
    const existing = localStorage.getItem(key);
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(existing ?? "")) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(key, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

function chatRequestHistory(history, text) {
  const messages = [...history, { role: "user", content: text }].slice(-20);
  const bytes = () => new TextEncoder().encode(JSON.stringify({ messages })).length;
  const points = () => messages.reduce((sum, item) => sum + [...item.content].length, 0);
  while (messages.length > 1 && (bytes() > 16000 || points() > 12000 || messages[0].role === "assistant")) messages.shift();
  return messages;
}

function safeChatLink(value) {
  if (value === "mailto:pawel@mamcarz.com") return true;
  try {
    const url = new URL(value);
    if (["https://www.linkedin.com/in/pawelmamcarz/", "https://linkedin.com/in/pawelmamcarz/"].includes(value)) return true;
    if (url.origin !== "https://mamcarz.com" || url.search || url.username || url.password) return false;
    const path = url.pathname.replace(/^\/en(?=\/)/, "");
    if (path === "/") return ["", "#about", "#contact"].includes(url.hash);
    return !url.hash && ["/aplikacje-operacyjne/", "/lotnictwo/", "/case-studies/", "/wiedza/", "/wystapienia/", "/prywatnosc/", "/uslugi/transformacja-zakupow/", "/uslugi/wdrozenie-sap-ariba/", "/uslugi/doradztwo-zamowienia-publiczne/"].includes(path);
  } catch { return false; }
}

const CHAT_API = "https://mamcarz-chat-api.pawel-767.workers.dev";

function initChat() {
  const chatMessages = document.getElementById("chat-messages");
  const chatInput = document.getElementById("chat-input");
  const chatSendButton = document.getElementById("chat-send");
  if (!chatMessages || !chatInput || !chatSendButton) return;


  let chatHistory = [];
  let pendingRequest = null;
  let generation = 0;
  let retryText = "";
  const retryButton = document.getElementById("chat-retry");
  const resetButton = document.getElementById("chat-reset");
  let chatBusy = false;

  const language = (document.documentElement.lang || "pl").toLowerCase().startsWith("en") ? "en" : "pl";
  const copy = {
    pl: {
      thinking: "Sprawdzam…",
      httpErrorBefore: {
        400: "Nie mogę przetworzyć tej rozmowy. Skróć pytanie lub rozpocznij rozmowę od nowa. Możesz napisać do Pawła na",
        413: "Wiadomość lub historia rozmowy jest zbyt długa. Skróć ją albo napisz do Pawła na",
        429: "Limit zapytań został chwilowo wykorzystany. Możesz napisać do Pawła na",
        500: "Czat jest chwilowo niedostępny. Możesz napisać bezpośrednio do Pawła na"
      },
      fallbackAfter: ".",
      netErrorBefore: "Nie mogę połączyć się z czatem. Możesz napisać bezpośrednio do Pawła na",
      netErrorAfter: ".",
      greeting: "Cześć! Pomogę Ci znaleźć właściwą część serwisu.\nZapytaj o doradztwo, aplikacje operacyjne, lotnictwo albo kontakt."
    },
    en: {
      thinking: "Checking…",
      httpErrorBefore: {
        400: "I cannot process this conversation. Shorten the question or start again. You can email Paweł at",
        413: "The message or conversation history is too long. Shorten it or email Paweł at",
        429: "The request limit has been reached for now. You can email Paweł at",
        500: "The chat is temporarily unavailable. You can email Paweł directly at"
      },
      fallbackAfter: ".",
      netErrorBefore: "I cannot connect to the chat. You can email Paweł directly at",
      netErrorAfter: ".",
      greeting: "Hi! I can help you find the right part of the site.\nAsk about advisory, operational applications, aviation or contact."
    }
  }[language];

  function addChatMessage(text, role) {
    const message = document.createElement("div");
    message.className = `chat-msg chat-msg--${role}`;
    message.textContent = text;
    chatMessages.append(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return message;
  }

  function showFallback(message, before, after) {
    const contactLink = document.createElement("a");
    contactLink.href = "mailto:pawel@mamcarz.com";
    contactLink.className = "gold-link";
    contactLink.textContent = "pawel@mamcarz.com";
    message.replaceChildren(
      document.createTextNode(`${before} `),
      contactLink,
      document.createTextNode(after)
    );
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  const cooldown = document.getElementById("chat-cooldown");
  let retryAt = 0;

  function updateControls() {
    const waiting = Date.now() < retryAt;
    chatSendButton.disabled = chatBusy || waiting;
    chatInput.readOnly = chatBusy;
    if (retryButton) {
      retryButton.hidden = !retryText || chatInput.value !== retryText || chatBusy;
      retryButton.disabled = waiting;
    }
  }

  function countDown() {
    const seconds = Math.ceil((retryAt - Date.now()) / 1000);
    updateControls();
    if (cooldown) {
      cooldown.hidden = seconds <= 0;
      cooldown.textContent = language === "pl"
        ? `Możesz wysłać wiadomość za ${seconds} s.`
        : `You can send a message in ${seconds} s.`;
    }
    if (seconds > 0) setTimeout(countDown, 1000);
  }

  async function sendMessage() {
    const text = chatInput.value.trim();
    if (!text || chatBusy || Date.now() < retryAt) return;
    if (document.activeElement === chatSendButton || document.activeElement === retryButton) {
      chatInput.focus();
    }
    addChatMessage(text, "user");
    chatInput.value = "";
    chatBusy = true;
    updateControls();

    const messages = chatRequestHistory(chatHistory, text);
    const requestGeneration = generation;
    const controller = new AbortController();
    pendingRequest = controller;
    const timeout = setTimeout(() => controller.abort(), 30000);
    retryText = text;

    const thinking = addChatMessage("", "bot");
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    status.className = "chat-thinking";
    status.textContent = copy.thinking;
    thinking.append(status);

    try {
      const response = await fetch(CHAT_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept-Language": language,
          "X-Chat-Client": getChatClientId()
        },
        body: JSON.stringify({ messages }),
        signal: controller.signal
      });
      if (requestGeneration !== generation) return;
      if (!response.ok) {
        if (response.status === 429) {
          const header = response.headers?.get("Retry-After")?.trim() || "60";
          const delay = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now();
          retryAt = Date.now() + (Number.isFinite(delay) ? Math.max(0, delay) : 60000);
          countDown();
        }
        const before = copy.httpErrorBefore[response.status] ?? copy.httpErrorBefore[500];
        showFallback(thinking, before, copy.fallbackAfter);
        return;
      }
      const data = await response.json();
      if (requestGeneration !== generation) return;

      if (typeof data.reply === "string" && data.reply.trim()) {
        thinking.textContent = data.reply;
        const links = Array.isArray(data.links) ? data.links.slice(0, 4) : [];
        for (const link of links) {
          if (!link || typeof link.label !== "string" || !safeChatLink(link.url)) continue;
          const anchor = document.createElement("a");
          anchor.href = link.url;
          anchor.textContent = link.label;
          anchor.className = "chat-destination";
          thinking.append(anchor);
        }
        chatHistory = [...messages, { role: "assistant", content: [...data.reply].slice(0, 2000).join("") }];
        retryText = "";
        chatMessages.scrollTop = chatMessages.scrollHeight;
      } else {
        showFallback(thinking, copy.httpErrorBefore[500], copy.fallbackAfter);
      }
    } catch {
      if (requestGeneration === generation) showFallback(thinking, copy.netErrorBefore, copy.netErrorAfter);
    } finally {
      clearTimeout(timeout);
      if (requestGeneration === generation) {
        pendingRequest = null;
        chatBusy = false;
        if (retryText && !chatInput.value) chatInput.value = retryText;
        updateControls();
      }
    }
  }

  chatInput.addEventListener("input", updateControls);
  chatSendButton.addEventListener("click", sendMessage);
  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") sendMessage();
  });

  retryButton?.addEventListener("click", () => {
    if (retryText && chatInput.value === retryText) return sendMessage();
  });
  resetButton?.addEventListener("click", () => {
    generation += 1;
    pendingRequest?.abort();
    pendingRequest = null;
    chatHistory = [];
    retryText = "";
    chatInput.value = "";
    chatMessages.replaceChildren();
    chatBusy = false;
    updateControls();
    addChatMessage(copy.greeting, "bot");
    chatInput.focus();
  });
  addChatMessage(copy.greeting, "bot");
  const widget = document.getElementById("ai-chat");
  if (widget) widget.hidden = false;
  document.querySelectorAll("[data-chat-fallback]").forEach(element => { element.hidden = true; });
}

function initContact() {
  if (!document.getElementById("nav-menu") || typeof location === "undefined") return;
  const language = document.documentElement.lang === "en" ? "en" : "pl";
  const copy = (pl, en) => language === "en" ? en : pl;
  const root = copy("/", "/en/");
  const topics = {
    procurement: ["procurement", "Co chcesz zmienić w zakupach?", "What would you like to change in procurement?"],
    apps: ["apps", "Jaką pracę ma ułatwić aplikacja?", "What task should the app make easier?"],
    aviation: ["aviation", "Opisz swój pomysł na projekt lotniczy.", "Tell me about your aviation project."],
    other: ["other", "O czym chcesz porozmawiać?", "What would you like to discuss?"],
    ariba: ["procurement", "Na jakim etapie wdrożenia SAP Ariba jesteście?", "Where are you in your SAP Ariba implementation?"],
    public: ["procurement", "Czego dotyczy zamówienie publiczne?", "What is the public procurement project about?"],
    transformation: ["procurement", "Co skłania Cię do zmiany procesu zakupowego?", "Why are you considering a change to procurement?"],
    model: ["procurement", "Co chcesz omówić w modelu Procurement 2026?", "What would you like to discuss about Procurement 2026?"],
    folwark: ["apps", "Opisz firmę i pomysł na pilotaż Folwark.", "Describe your company and the Folwark pilot."],
    speaking: ["other", "Jaki jest temat i termin wydarzenia?", "What’s the event topic and date?"],
    projects: ["other", "Który projekt Cię interesuje?", "Which project interests you?"]
  };
  const pageTopic = {
    "aplikacje-operacyjne": "apps", lotnictwo: "aviation", "case-studies": "projects",
    wystapienia: "speaking", folwark: "folwark", "procurement-2026": "model"
  }[location.pathname.split("/").filter(Boolean).at(-1)];
  if (pageTopic) {
    for (const link of document.querySelectorAll('a[href^="mailto:pawel@mamcarz.com?subject="]')) {
      link.href = root + "?topic=" + pageTopic + "#contact";
    }
  }

  for (const link of document.querySelectorAll('a[href="https://cal.com/pawelmamcarz/rozmowa"]')) {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !window.HTMLDialogElement) return;
      event.preventDefault();
      const dialog = document.createElement("dialog");
      dialog.className = "booking";
      dialog.setAttribute("aria-label", link.textContent);
      const close = document.createElement("button");
      close.type = "button";
      close.textContent = copy("Zamknij", "Close");
      close.onclick = () => dialog.close();
      const external = link.cloneNode(false);
      external.className = "text-link";
      external.textContent = copy("Otwórz w Cal.com", "Open in Cal.com");
      const frame = document.createElement("iframe");
      frame.title = link.textContent;
      frame.src = link.href + "?theme=light&lang=" + language;
      dialog.append(external, close, frame);
      dialog.addEventListener("close", () => { dialog.remove(); link.focus(); });
      document.body.append(dialog);
      dialog.showModal();
    });
  }

  const form = document.getElementById("contact-form");
  if (!form) return;
  document.querySelector(".contact-chat").open = false;
  const section = document.getElementById("contact");
  const back = document.getElementById("backToTop");
  if (back && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      back.classList.toggle("over-contact", entry.isIntersecting);
    }).observe(section);
  }
  const address = document.querySelector(".contact-details .js-email");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "copy-email";
  const label = copy("Kopiuj", "Copy");
  button.textContent = label;
  const line = document.createElement("div");
  line.className = "contact-detail";
  const text = address.querySelector("span");
  line.append(text, button);
  address.replaceWith(line);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text.textContent);
      button.textContent = copy("Skopiowano", "Copied");
      setTimeout(() => { button.textContent = label; }, 2500);
    } catch {
      window.getSelection().selectAllChildren(text);
      button.textContent = copy("Zaznaczono", "Selected");
    }
  };

  const api = CHAT_API + "/contact";
  const status = document.getElementById("contact-status");
  const submit = form.querySelector("button");
  const message = form.elements.message;
  const email = form.elements.email;
  const source = new URLSearchParams(location.search).get("topic");
  const topic = Object.hasOwn(topics, source) ? source : null;
  if (topic) form.elements.topic.value = topics[topic][0];
  function updateHint() {
    const selected = form.elements.topic.value;
    const context = topic && topics[topic][0] === selected ? topic : selected || "other";
    message.placeholder = topics[context][language === "pl" ? 1 : 2];
    return context;
  }
  updateHint();
  form.addEventListener("change", updateHint);
  message.oninput = () => message.setCustomValidity("");

  let check;
  let widget;
  let finishVerification;
  let busy = false;
  const unavailable = copy("Nie udało się uruchomić ochrony przed spamem. Spróbuj ponownie lub skopiuj adres e-mail.", "Spam protection could not load. Try again or copy the email address.");
  function prepare() {
    if (check) return check;
    check = (async () => {
      const config = await fetch(api, { signal: AbortSignal.timeout(10000) });
      if (!config.ok) throw new Error();
      const { sitekey } = await config.json();
      if (!sitekey) throw new Error();
      if (!window.turnstile) await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        const timer = setTimeout(reject, 15000);
        script.onload = () => { clearTimeout(timer); resolve(); };
        script.onerror = reject;
        document.head.append(script);
      });
      widget = window.turnstile.render("#contact-check", {
        sitekey, action: "contact", language, theme: "light",
        size: form.clientWidth < 300 ? "compact" : "flexible",
        appearance: "interaction-only",
        callback: token => finishVerification?.(token),
        "error-callback": () => { status.textContent = unavailable; finishVerification?.(""); }
      });
      return true;
    })().catch(() => { check = null; status.textContent = unavailable; return false; });
    return check;
  }
  form.addEventListener("focusin", prepare);
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy) return;
    if (!message.value.trim()) {
      message.setCustomValidity(copy("Wpisz wiadomość.", "Enter a message."));
      message.reportValidity();
      return;
    }
    busy = true;
    submit.disabled = true;
    const fields = form.querySelectorAll("input:not([type=hidden]), textarea");
    fields.forEach(field => { field.disabled = true; });
    let sent = false;
    status.textContent = copy("Sprawdzam formularz…", "Checking the form…");
    try {
      if (!await prepare()) return;
      const token = window.turnstile.getResponse(widget) || await new Promise(resolve => {
        const timeout = setTimeout(() => resolve(""), 30000);
        finishVerification = value => { clearTimeout(timeout); resolve(value); };
      });
      if (!token) {
        status.textContent = copy("Poczekaj na weryfikację i kliknij Wyślij ponownie.", "Wait for verification and press Send again.");
        return;
      }
      const payload = { language, message: message.value, email: email.value, topic: updateHint(), token };
      sent = true;
      status.textContent = copy("Wysyłam…", "Sending…");
      const response = await fetch(api, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(25000)
      });
      if (response.status === 202 && (await response.json()).accepted === true) {
        form.reset();
        updateHint();
        status.textContent = copy("Dziękuję. Wiadomość została wysłana.", "Thank you. Your message has been sent.");
        if (document.activeElement === document.body || form.contains(document.activeElement)) status.focus({ preventScroll: true });
      } else if (response.status === 429) {
        status.textContent = copy("Limit zgłoszeń. Spróbuj za minutę.", "Too many submissions. Try again in a minute.");
      } else if (response.status === 403) {
        status.textContent = copy("Weryfikacja wygasła. Spróbuj ponownie.", "Verification expired. Try again.");
      } else if (response.status >= 500) {
        throw new Error();
      } else {
        status.textContent = copy("Sprawdź adres e-mail i treść wiadomości.", "Check your email address and message.");
      }
    } catch {
      status.textContent = copy("Brak potwierdzenia wysyłki. Wiadomość mogła dotrzeć. Treść pozostała w formularzu.", "Sending was not confirmed. Your message may have arrived. Your draft is still here.");
    } finally {
      fields.forEach(field => { field.disabled = false; });
      busy = false;
      submit.disabled = false;
      finishVerification = null;
      if (sent) window.turnstile.reset(widget);
    }
  };
  form.hidden = false;
}

initNavigation();
initBackToTop();
initChat();
initContact();
