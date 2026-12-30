"use strict";

// Shared by the homepage, puppy pages and inquiry.html. Only public choices
// travel between pages. Contact details and edited messages stay in the form.
const YorkieInquiry = (() => {
  const group = "Coco's Boys (ready Dec 19)";
  const tiny = "The Tiny Toy Boy — $1,500";
  const unsure = "Not sure yet";
  const topics = ["availability", "visit", "question"];
  const album = typeof litterAlbum === "undefined" ? [] : litterAlbum;
  const cards = typeof puppies === "undefined" ? [] : Object.values(puppies).filter(p => p.print);
  const byId = new Map(cards.map(p => [p.print, p]));
  const allowed = new Set([...byId.keys(), ...album.map(p => p.id)]);
  const coatNames = new Map([
    ["parti", "Parti Yorkies"], ["traditional", "Traditional Yorkies"],
    ["chocolate", "Chocolate Yorkies"]
  ]);
  const normalize = ids => [...new Set(ids.map(id => String(id).padStart(2,"0")).filter(id => allowed.has(id)))];
  const topicOf = t => topics.includes(t) ? t : "availability";
  const join = parts => typeof Intl.ListFormat === "function"
    ? new Intl.ListFormat("en-US", {type:"conjunction", style:"long"}).format(parts)
    : parts.join(" and ");

  function compose({photos=[], topic, interest="coco", other=[], explicitOption} = {}) {
    const refs = normalize(photos);
    const isCoco = refs.length > 0 || (interest === "coco" && !explicitOption);
    const selected = isCoco ? group : explicitOption === tiny ? tiny : unsure;
    const coats = [...coatNames].filter(([,name]) => other.includes(name));
    const subjectParts = refs.map(id => byId.get(id)?.description ||
      "photo " + id + " from Coco Bear’s December 20 litter album");
    if (selected === tiny) subjectParts.push("the Tiny Toy Boy");
    else subjectParts.push(...coats.map(([,name]) => name));
    const one = selected === tiny || (refs.length === 1 && byId.has(refs[0]) && !coats.length);
    const subject = join(subjectParts) || (isCoco ? "Coco Bear’s litter" : "your Yorkie puppies");
    const topicId = topicOf(topic);
    const request = {
      availability: one ? "Is he still available? What is his price, and how does pickup work in Florida?" :
        isCoco ? "Could you confirm availability, pricing and pickup in Florida?" : "Which puppies are available, and what are their prices?",
      visit: one ? "Could you share his price and two times to meet him on a live video call?" : "When could we meet by video?",
      question: "Could you text me when you have a moment? I have a question."
    }[topicId];
    const note = "Hi Got Your Pupz! I’m interested in " + subject + ". " + request;
    const params = new URLSearchParams();
    for (const id of refs) params.append("photo", id);
    params.set("topic", topicId);
    if (!isCoco) params.set("puppy", selected === tiny ? "tiny" : "unsure");
    if (selected !== tiny) for (const [key] of coats) params.append("coat", key);
    const url = "inquiry.html?" + params.toString();
    return {url, backup:url, group:selected, note};
  }
  return Object.freeze({compose, normalize, topicOf, group, tiny, unsure, album, cards, byId, coatNames});
})();

(() => {
  const {compose, normalize, topicOf, group, tiny, unsure, album, cards, byId, coatNames} = YorkieInquiry;
  const el = id => document.getElementById(id);
  const form = el("inquiryForm");
  if (!form) {
    // The existing app builds its dialog on demand. Retain its controls and
    // local links while removing the old out-of-site handoff instructions.
    const host = el("modal-content");
    if (host) {
      new MutationObserver(() => {
        const link = host.querySelector("#go-form");
        if (!link) return;
        link.removeAttribute("target");
        const intro = host.querySelector("#modal-title + p");
        const directions = host.querySelector(".directions");
        if (intro) intro.textContent = "Choose a puppy and tell us what you’d like to ask.";
        if (directions) directions.textContent = "You can edit your message and add your contact details on the next page.";
      }).observe(host, {childList:true});
    }
    function openBookmark() {
      if (location.hash !== "#inquire") return;
      const key = el("main")?.dataset.puppy;
      const current = typeof puppies === "undefined" ? null : puppies[key];
      const q = new URLSearchParams(location.search);
      const photos = current?.print ? [current.print] : q.getAll("photo");
      location.replace(compose({photos, topic:q.get("topic"), explicitOption:current?.formOption}).url);
    }
    window.addEventListener("hashchange", openBookmark);
    openBookmark();
    return;
  }

  const choice = el("photoChoice");
  const topic = el("topic");
  const puppy = el("fPuppy");
  const message = el("fMsg");
  const preview = el("inquiryPhoto");
  const caption = el("inquiryCaption");
  const quick = el("quickPhotos");
  const budget = el("fBudget");
  const suggestionButton = el("useSuggestion");
  const send = el("sendInquiry");
  const error = el("formError");
  const q = new URLSearchParams(location.search);
  const refs = normalize(q.getAll("photo"));
  let other = q.getAll("coat").filter(k => coatNames.has(k)).map(k => coatNames.get(k));
  let lastSuggestion = "";
  let busy = false;
  let finished = false;

  const label = id => "Photo " + id + (byId.has(id) ? " · " + byId.get(id).name : " · Litter album");
  if (refs.length > 1) choice.add(new Option("Selected photos · " + refs.join(", "), refs.join(",")));
  for (const p of cards) choice.add(new Option(label(p.print), p.print));
  const rest = document.createElement("optgroup");
  rest.label = "Other litter photographs";
  for (const pic of album) if (!byId.has(pic.id)) rest.append(new Option(label(pic.id),pic.id));
  choice.append(rest);
  choice.value = refs.join(",");
  topic.value = topicOf(q.get("topic"));
  puppy.value = refs.length ? group : q.get("puppy") === "tiny" ? tiny : q.get("puppy") === "unsure" ? unsure : group;

  // Use only the litter photos already shipped with the site. A general
  // question or a different listing must never be illustrated by one of the boys.
  const picture = id => album.find(p => p.id === id) || album[0];
  function displayPhoto(img, pic) {
    if (!pic) return;
    const path = "assets/litter/" + pic.file;
    if (img.getAttribute("src") !== path) img.src = path;
    img.dataset.print = pic.id;
    img.style.setProperty("--focus", pic.focus + "%");
  }
  for (const id of ["", ...cards.map(p => p.print)]) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.photo = id;
    button.title = id ? label(id) : "All four boys";
    button.setAttribute("aria-label",button.title);
    const image = new Image();
    image.alt = "";
    image.className = "pup-picture";
    displayPhoto(image, picture(id));
    button.append(image);
    button.addEventListener("click", () => {
      if (busy || finished) return;
      choice.value = id;
      update(true);
    });
    quick.append(button);
  }

  function showReference(isCoco, photos) {
    const pic = picture(photos[0]);
    const withPhoto = Boolean(isCoco && pic);
    el("photoField").hidden = !isCoco;
    choice.disabled = !isCoco;
    el("helpers").classList.toggle("topic-only", !isCoco);
    preview.hidden = !withPhoto;
    el("inquiryMonogram").hidden = withPhoto;
    quick.hidden = !withPhoto || finished;
    if (withPhoto) {
      displayPhoto(preview, pic);
      preview.alt = pic.alt;
      caption.textContent = photos.length === 0 ? "Coco Bear’s boys" :
        photos.length === 1 ? label(photos[0]) : "Photos " + photos.join(", ");
      el("photoDate").textContent = "Photographed December 20, 2026";
      for (const button of quick.children) {
        const id = button.dataset.photo;
        button.setAttribute("aria-pressed",String(id ? photos.includes(id) : !photos.length));
      }
    } else {
      caption.textContent = puppy.value === tiny ? "The Tiny Toy Boy" : "Let’s find your Yorkie";
      el("photoDate").textContent = "Got Your Pupz · Breeding Yorkies since 2007";
    }
  }

  function update(syncURL = false) {
    if (busy || finished) return;
    const isCoco = puppy.value === group;
    const photos = isCoco && choice.value ? normalize(choice.value.split(",")) : [];
    const data = compose({photos, topic:topic.value, other, interest:isCoco ? "coco" : "general",
      explicitOption:isCoco ? undefined : puppy.value});
    showReference(isCoco, photos);
    // Preserve a buyer's additions and never overwrite a rewritten note.
    const old = lastSuggestion;
    const manual = old && !message.value.startsWith(old);
    if (!manual) message.value = data.note + message.value.slice(old.length);
    lastSuggestion = data.note;
    if (old !== data.note) {
      suggestionButton.hidden = !manual || message.value === data.note;
      el("messageHint").textContent = suggestionButton.hidden ? "" : "We kept your edits. Check the details in your note.";
    }
    if (syncURL && /^https?:$/.test(location.protocol)) {
      try { history.replaceState(history.state, "", data.url); } catch { /* A restricted preview can still use the form. */ }
    }
  }
  puppy.addEventListener("change", () => { other = []; update(true); });
  choice.addEventListener("change", () => update(true));
  topic.addEventListener("change", () => update(true));
  suggestionButton.addEventListener("click", () => {
    message.value = lastSuggestion;
    suggestionButton.hidden = true;
    el("messageHint").textContent = "Suggested message restored.";
    message.focus();
  });
  message.addEventListener("input", () => {
    el("messageHint").textContent = "";
    suggestionButton.hidden = message.value === lastSuggestion;
  });
  el("copyNote").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      el("messageHint").textContent = "Message copied.";
    } catch {
      message.focus();
      message.select();
      el("messageHint").textContent = "Message selected. Choose Copy on your device.";
    }
  });

  // No budget is assumed. The select contains only the four accepted values.
  function budgetState() {
    const empty = budget.selectedIndex < 0;
    el("budgetEmpty").hidden = !empty;
    el("budgetHint").hidden = !empty;
    el("clearBudget").hidden = empty;
  }
  function clearBudget() { budget.selectedIndex = -1; budgetState(); }
  clearBudget();
  el("clearBudget").addEventListener("click", () => { clearBudget(); budget.focus(); });
  budget.addEventListener("change",budgetState);
  budget.addEventListener("input",budgetState);
  update();
  window.addEventListener("pageshow", event => {
    if (event.persisted && !finished) { budgetState(); update(); }
  });

  const warnings = {
    fName: "Please enter your name.",
    fPhone: "Please enter a phone number where we can reach you.",
    fEmail: "Enter an email address with a domain, or leave this blank.",
    fPuppy: "Please choose a puppy or select “Not sure yet”.",
    fCity: "Please tell us which city you’re in.",
    fConsent: "Please confirm we may reply to your inquiry."
  };
  const checkedFields = Object.keys(warnings).map(el);
  function validate(field) {
    const valid = field.validity.valid && !(field.required && !field.value.trim());
    const hint = el(field.id + "Error");
    hint.hidden = valid;
    hint.textContent = valid ? "" : warnings[field.id];
    if (valid) field.removeAttribute("aria-invalid");
    else field.setAttribute("aria-invalid","true");
    return valid;
  }
  for (const field of checkedFields) {
    const check = () => { if (field.hasAttribute("aria-invalid")) validate(field); };
    field.addEventListener("input",check);
    field.addEventListener("change",check);
  }

  function sending(value) {
    busy = value;
    form.setAttribute("aria-busy",String(value));
    for (const control of form.elements) control.disabled = value;
    choice.disabled = value || puppy.value !== group;
    for (const b of quick.children) b.disabled = value;
    el("sendLabel").textContent = value ? "Sending…" : "Send inquiry";
    el("sendStatus").textContent = value ? "Sending your inquiry." : "";
  }

  function showError(text) {
    error.textContent = text;
    error.hidden = false;
    error.focus();
  }

  function thankYou() {
    finished = true;
    const thanks = el("thanksPanel");
    document.title = "Thank you | Best Yorkie";
    document.querySelector(".review-copy").setAttribute("aria-labelledby","thanksTitle");
    el("composePanel").hidden = true;
    quick.hidden = true;
    document.body.classList.add("inquiry-complete");
    thanks.hidden = false;
    // Leave the public photo and caption in place. Clear private form data.
    form.reset();
    clearBudget();
    thanks.focus({preventScroll:true});
    window.scrollTo({top:0, behavior:"instant"});
  }

  // A single URL-encoded background POST replaces the old external review
  // page. A named, sandboxed iframe also contains any native form navigation.
  // A cross-origin opaque response cannot confirm storage. Never retry a POST
  // automatically, including on timeout, or use an iframe load as a receipt.
  async function deliver(body) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body,
        mode: "no-cors",
        credentials: "omit",
        redirect: "follow",
        referrerPolicy: "no-referrer",
        signal: controller.signal
      });
      if (response.type !== "opaque" && !response.ok) throw new Error("Request failed");
    } finally {
      clearTimeout(timer);
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || finished) return;
    error.hidden = true;
    const problems = checkedFields.filter(field => !validate(field));
    if (problems.length) {
      problems[0].focus();
      el("sendStatus").textContent = "Please check the highlighted fields.";
      return;
    }
    if (navigator.onLine === false) {
      showError("You’re offline. Your answers are still here. Reconnect and try again.");
      return;
    }
    // Snapshot named answers before locking the controls. Photo and topic
    // helpers are deliberately unnamed. The editable textarea is authoritative.
    const payload = new URLSearchParams();
    for (const [name, value] of new FormData(form)) {
      if (value !== "") payload.append(name,value);
    }
    sending(true);
    try {
      await deliver(payload);
    } catch {
      sending(false);
      showError("We couldn’t confirm that your inquiry went through. Your answers are still here. Check your connection before trying again.");
      return;
    }
    thankYou();
  });
  form.noValidate = true;
  send.disabled = false;
})();
