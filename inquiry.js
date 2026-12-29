"use strict";

// The two paths use the public review screen. Neither posts a response.
// Only identifiers from the local photo directory and a fixed topic travel in the URL.
const YorkieInquiry = (() => {
  const form = "https://docs.google.com/forms/d/e/1FAIpQLSdONR0IQ-ZVT_w5LhQxYct9iccOlg1IDfrENoiWnkydx2lY4g/viewform";
  const group = "Coco's Boys (ready Dec 19)";
  const topicIds = ["availability", "visit", "question"];
  const album = typeof litterAlbum === "undefined" ? [] : litterAlbum;
  const cards = Object.values(puppies).filter(p => p.print);
  const byId = new Map(cards.map(p => [p.print, p]));
  const allowed = new Set([...byId.keys(), ...album.map(p => p.id)]);
  const normalize = ids => [...new Set(ids.map(id => String(id).padStart(2,"0")).filter(id => allowed.has(id)))];
  const topicOf = t => topicIds.includes(t) ? t : "availability";
  const join = parts => new Intl.ListFormat("en-US", { type:"conjunction", style:"long" }).format(parts);
  function compose({photos=[], topic, interest="coco", other=[], explicitOption} = {}) {
    const refs = normalize(photos);
    const subjectParts = refs.map(id => byId.get(id)?.description ||
      "photo " + id + " from Coco Bear’s December 20 litter album");
    const litter = refs.length > 0 || interest === "coco";
    const one = refs.length === 1 && byId.has(refs[0]) && other.length === 0;
    const subject = join([...subjectParts,...other]) || (litter ? "Coco Bear’s litter" : "your Yorkie puppies");
    const topicId = topicOf(topic);
    const request = {
      availability: one ? "Is he still available? What is his price, and how does pickup work in Florida?" :
        litter ? "Could you confirm availability, pricing and pickup in Florida?" : "Which puppies are available, and what are their prices?",
      visit: one ? "Could you share his price and two times to meet him on a live video call?" : "When could we meet by video?",
      question: "Could you text me when you have a moment? I have a question."
    }[topicId];
    const note = "Hi Got Your Pupz! I’m interested in " + subject + ". " + request;
    const selected = litter ? group : explicitOption || "Not sure yet";
    const url = new URL(form);
    url.searchParams.set("usp","pp_url");
    url.searchParams.set("entry.1563594238", selected);
    url.searchParams.set("entry.538965938", note);
    const params = new URLSearchParams();
    for (const id of refs) params.append("photo", id);
    params.set("topic",topicId);
    return { url:url.href, group:selected, note, backup:"inquiry.html?" + params.toString() };
  }
  return Object.freeze({compose, normalize, topicOf, group, form});
})();

(() => {
  const { compose, normalize, topicOf, group, form } = YorkieInquiry;
  const review = document.getElementById("inquiryForm");

  // Retain old /#inquire bookmarks on the redesigned website. A profile's own
  // number takes precedence over a conflicting query parameter.
  if (!review) {
    function openBookmark() {
      if (location.hash !== "#inquire") return;
      const key = document.getElementById("main")?.dataset.puppy;
      const current = puppies[key];
      const query = new URLSearchParams(location.search);
      const photos = current?.print ? [current.print] : query.getAll("photo");
      location.replace(compose({photos,topic:query.get("topic")}).backup);
    }
    window.addEventListener("hashchange", openBookmark);
    openBookmark();
    return;
  }

  const choice = document.getElementById("photoChoice");
  const topic = document.getElementById("topic");
  const puppy = document.getElementById("fPuppy");
  const message = document.getElementById("fMsg");
  const preview = document.getElementById("inquiryPhoto");
  const caption = document.getElementById("inquiryCaption");
  const status = document.getElementById("copyStatus");
  const copy = document.getElementById("copyNote");
  const query = new URLSearchParams(location.search);
  const refs = normalize(query.getAll("photo"));
  const cards = Object.values(puppies).filter(p => p.print);
  const card = id => cards.find(p => p.print === id);
  const label = id => "Photo " + id + (card(id) ? " · " + card(id).name : " · Litter album");
  if (refs.length > 1) choice.add(new Option("Selected photos · " + refs.join(", "), refs.join(",")));
  for (const p of cards) choice.add(new Option(label(p.print), p.print));
  const rest = document.createElement("optgroup");
  rest.label = "Other litter photographs";
  for (const pic of litterAlbum) if (!card(pic.id)) rest.append(new Option(label(pic.id),pic.id));
  choice.append(rest);
  choice.value = refs.join(",");
  topic.value = topicOf(query.get("topic"));
  review.action = form;

  function refresh() {
    const photos = choice.value ? normalize(choice.value.split(",")) : [];
    const data = compose({photos,topic:topic.value});
    puppy.value = group;
    message.value = data.note;
    const pic = litterAlbum.find(p => p.id === photos[0]) || litterAlbum[0];
    preview.src = "assets/litter/" + pic.file;
    preview.alt = pic.alt;
    preview.dataset.print = pic.id;
    preview.style.objectPosition = "50% " + pic.focus + "%";
    caption.textContent = photos.length ? photos.map(label).join("  /  ") : "Coco Bear’s litter";
    status.textContent = "";
    return data;
  }
  function changed() {
    const data = refresh();
    if (location.protocol === "https:" || location.protocol === "http:") {
      history.replaceState(null, "", data.backup);
    }
  }
  choice.addEventListener("change", changed);
  topic.addEventListener("change", changed);
  window.addEventListener("pageshow", refresh);
  review.addEventListener("submit", refresh);
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      status.textContent = "Message copied.";
    } catch {
      message.focus();
      message.select();
      status.textContent = "Message selected. Choose Copy on your device.";
    }
  });
  refresh();
  review.querySelector("button[type=submit]").disabled = false;
})();
