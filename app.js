"use strict";
const $ = (selector, within = document) => within.querySelector(selector);
const $$ = (selector, within = document) => [...within.querySelectorAll(selector)];
const icon = (name) => '<svg aria-hidden="true" class="icon ' + name + '"><use href="#i-' + name + '"></use></svg>';
const coats = {
  parti: {
    name: "Parti",
    description: "White is the first thing you’ll notice. Then look for the little details, like a patch over one eye or a splash of caramel on an ear. Each puppy has its own pattern.",
    detail: "White with patches of color"
  },
  traditional: {
    name: "Traditional",
    description: "Look for the golden eyebrows, warm muzzle and tiny tan paws against a dark coat. On a video visit, we can bring the camera close so you can see each puppy’s markings.",
    detail: "Black and tan"
  },
  chocolate: {
    name: "Chocolate",
    description: "These Yorkies have a brown coat with lighter accents around the eyes and muzzle. Ask to see a puppy in daylight for a closer look at the contrast between the shades.",
    detail: "Brown and caramel"
  }
};
const coatKeys = Object.keys(coats);
const currentPuppy = $("#main").dataset.puppy;
const puppyKeys = Object.keys(puppies);
const favoriteName = k => puppies[k]?.name || (coats[k].name + " Yorkies");
const formatNames = (keys, full = false) => new Intl.ListFormat("en-US", {type:"conjunction", style:"long"}).format(
  keys.map(k => (full && puppies[k]) ? puppies[k].description : favoriteName(k))
);
const navSwitch = $(".menu-switch");
const mobileNav = $("#mobile-nav");
function setMenu(open) {
  mobileNav.hidden = !open;
  navSwitch.setAttribute("aria-expanded", String(open));
  navSwitch.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}
navSwitch.addEventListener("click", () => setMenu(mobileNav.hidden));
document.addEventListener("click", e => {
  if (!mobileNav.hidden && !navSwitch.contains(e.target)) setMenu(false);
});
document.addEventListener("focusin", e => {
  if (!mobileNav.hidden && !e.target.closest(".header")) setMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !mobileNav.hidden) { setMenu(false); navSwitch.focus(); }
});
matchMedia("(min-width:971px)").addEventListener("change", () => setMenu(false));
const navAnchors = $$(".nav a");
const sections = navAnchors.map(a => $(a.hash));
function markSection() {
  if (currentPuppy) {
    navAnchors[0].setAttribute("aria-current","location");
    return;
  }
  const line = $(".header").offsetHeight + Math.max(80, innerHeight * 0.16);
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const n = atEnd ? sections.length - 1 : sections.findIndex(s => {
    const r = s.getBoundingClientRect();
    return r.top <= line && r.bottom > line;
  });
  navAnchors.forEach((a,i) => {
    if (i === n) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
let frameRequested = false;
document.addEventListener('scroll', () => {
  if (frameRequested) return;
  frameRequested = true;
  requestAnimationFrame(() => {markSection();frameRequested = false;});
}, {passive:true});
markSection();

const storageKey = "bestYorkie.coats.v1";
let saved = new Set();
function loadFavorites() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(value)) {
      // Retain other valid favorites even on a page with a narrower puppy selection.
      const available = value.filter(k => coatKeys.includes(k) || Object.hasOwn(puppies, k));
      if (available.length !== value.length) localStorage.setItem(storageKey, JSON.stringify(available));
      saved = new Set(available.filter(k => coatKeys.includes(k) || puppyKeys.includes(k)));
    }
  } catch { /* Favorites stay in memory when local storage is unavailable. */ }
  syncFavorites();
}
function syncFavorites() {
  const count = $(".count");
  count.hidden = !saved.size;
  count.textContent = saved.size;
  $("[data-favorites]").setAttribute("aria-label", "View favorites, " + saved.size + " saved");
  $$("[data-like]").forEach(b => {
    const key = b.dataset.like;
    const on = saved.has(key);
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", (on ? "Remove " : "Save ") + favoriteName(key) + (on ? " from favorites" : " to favorites"));
    b.title = b.getAttribute("aria-label");
    if (b.classList.contains("save")) b.innerHTML = icon("heart") + (on ? "Saved to Favorites" : "Save to Favorites");
  });
}
window.addEventListener("pageshow", loadFavorites);
window.addEventListener("storage", e => { if (!e.key || e.key === storageKey) loadFavorites(); });
loadFavorites();
function toggleLike(key) {
  if (saved.has(key)) saved.delete(key);
  else saved.add(key);
  try { localStorage.setItem(storageKey, JSON.stringify([...saved])); } catch {}
  syncFavorites();
  $("#announcer").textContent = favoriteName(key) + (saved.has(key) ? " saved to favorites." : " removed from favorites.");
}

const viewer = $("#viewer");
const content = $("#modal-content");
const closeDialog = $(".close-dialog");
function showPanel(type,html) {
  if (!mobileNav.hidden) { setMenu(false); navSwitch.focus({preventScroll:true}); }
  viewer.className = type + "-modal";
  content.innerHTML = html;
  syncFavorites();
  if (!viewer.open) viewer.showModal();
  else closeDialog.focus({preventScroll:true});
  viewer.scrollTop = 0;
}
closeDialog.addEventListener("click", () => viewer.close());
viewer.addEventListener("click",e => {
  if (e.target !== viewer) return;
  const bounds = viewer.getBoundingClientRect();
  if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) viewer.close();
});
viewer.addEventListener("close",() => { content.replaceChildren(); });
function showProfile(key) {
  const coat = coats[key];
  showPanel("profile",`
    <div class="profile-content">
      <div class="profile-info">
        <p class="eyebrow">The coat guide</p>
        <div class="coat-sample ${key}" aria-hidden="true"></div>
        <h2 id="modal-title">${coat.name} <em>Yorkies</em></h2>
        <p>${coat.description}</p>
        <p class="small"><a href="index.html#puppies" data-browse class="inline-link">Meet our puppies</a></p>
        <button type="button" class="button" data-contact="visit" data-coat="${key}">${icon("video")} Request a Video Visit</button>
        <button class="save" data-like="${key}" type="button"></button>
      </div>
    </div>`);
}
function showFavorites() {
  const rows = [...saved].map(k => `<li>
    ${puppies[k] ? `<a class="favorite-item" href="${puppies[k].url}">
      <span class="frame"><img class="pup-picture" data-print="${puppies[k].print||''}" src="${puppies[k].image}" style="--focus:${puppies[k].focus}%" alt=""></span>
      <span class="title">${puppies[k].name}<small>${puppies[k].sex} Yorkie</small></span>
    </a>` : `<button type="button" class="favorite-item" data-profile="${k}">
      <span class="coat-sample ${k}" aria-hidden="true"></span>
      <span class="title">${coats[k].name}<small>${coats[k].detail}</small></span>
    </button>`}
    <button type="button" data-remove="${k}" class="remove" aria-label="Remove ${favoriteName(k)}">Remove</button>
  </li>`).join("");
  showPanel("favorites",`<div class="sheet">
    <p class="eyebrow">Best Yorkie</p><h2 id="modal-title">Your <em>favorites</em></h2>
    ${saved.size ? `<p>Select a favorite to see it again, or ask our family for more details.</p>
      <ul class="favorites">${rows}</ul>
      <button type="button" class="button" data-contact="availability" data-interest="saved">Ask About My Favorites</button>`
      : `<p>Tap the heart on a puppy or coat color to save it here.</p>
      <a href="index.html#puppies" data-browse class="button empty-action">${icon("heart")} Explore Our Yorkies</a>`}
  </div>`);
}
const topics = {
  visit:"A live video visit",
  availability:"Availability and pricing",
  question:"Another question"
};
function contact(topic,key) {
  const options = Object.entries(topics).map(([k,v]) => `<option value="${k}" ${k === topic ? "selected":""}>${v}</option>`).join("");
  const optionsCoat = [
    ...(saved.size ? [["saved",formatNames([...saved]) + " (saved)"]] : []),
    ["any", "Open to any Yorkie"],
    ...puppyKeys.map(k => [k,puppies[k].name + " · " + puppies[k].sex + " Yorkie"]),
    ...coatKeys.map(k => [k,coats[k].name + " Yorkie"]),
    ["coco","Coco Bear’s litter"]
  ];
  const choice = key || (saved.size ? "saved" : "coco");
  const selectCoat = optionsCoat.map(([k,v]) => `<option value="${k}" ${k === choice ? "selected":""}>${v}</option>`).join("");
  showPanel("contact",`<div class="sheet">
    <p class="eyebrow">Melbourne, Florida</p>
    <h2 id="modal-title">Get in <em>touch</em></h2>
    <p>Choose a puppy, then add your details on our Florida Yorkies inquiry form.</p>
    <label for="topic">I’d like to ask about</label>
    <div class="select-wrap"><select id="topic">${options}</select></div>
    <label for="interest">I’m interested in</label>
    <div class="select-wrap"><select id="interest">${selectCoat}</select></div>
    <div class="handoff-note">
      <span>Message preview</span>
      <p id="draft" role="status"></p>
    </div>
    <a class="button" id="go-form" href="inquiry.html" target="_blank" rel="noopener noreferrer">Continue to Inquiry Form ${icon("arrow")}</a>
    <p class="directions">We’ll fill in this note for you. Edit it, add your city and a good time to talk, then tap Submit on the form.</p>
    <p class="alternate">Having trouble? <a id="backup-form" href="inquiry.html">Open the backup inquiry form</a></p>
  </div>`);
  const topicInput = $("#topic"), interest = $("#interest"), draft = $("#draft");
  const link = $("#go-form"), backup = $("#backup-form");
  function compose() {
    const k = interest.value;
    const chosen = k === "saved" && saved.size === 1 ? [...saved][0] : k;
    const selected = k === "saved" ? [...saved] : [chosen];
    const refs = selected.map(id => puppies[id]?.print).filter(Boolean);
    const legacyOption = puppies[chosen]?.formOption;
    const target = YorkieInquiry.compose({
      photos: refs,
      topic: topicInput.value,
      interest: k === "coco" ? "coco" : "general",
      other: selected.filter(id => !puppies[id]?.print && id !== "coco").map(id =>
        puppies[id]?.description || (coats[id] ? coats[id].name + " Yorkies" : "your Yorkie puppies")),
      explicitOption: legacyOption
    });
    draft.textContent = target.note;
    link.href = target.url;
    backup.href = target.backup;
    // General coat questions have no unique portrait to transfer.
    backup.parentElement.hidden = !refs.length && k !== "coco";
  }
  topicInput.addEventListener("change",compose);
  interest.addEventListener("change",compose);
  compose();
}
document.addEventListener("click",e => {
  const b = e.target.closest("button,a");
  if (!b) return;
  if (b.hasAttribute("data-favorites")) showFavorites();
  else if (b.dataset.profile) showProfile(b.dataset.profile);
  else if (b.dataset.like) toggleLike(b.dataset.like);
  else if (b.dataset.remove) {toggleLike(b.dataset.remove); showFavorites();}
  else if (b.hasAttribute("data-browse")) viewer.close();
  else if (b.dataset.contact) contact(b.dataset.contact,b.dataset.interest || b.dataset.coat || currentPuppy);
});

// Keep the original photo proportions and watermark visible in the viewer.
if (currentPuppy) {
  const gallery = $(".puppy-gallery");
  const cover = $(".puppy-cover", gallery);
  const mainPhoto = $("img",cover);
  const thumbs = $$("[data-pose]",gallery);
  const poses = thumbs.length ? thumbs.map(b => $("img",b)) : [mainPhoto];
  let pose = 0;
  function changePose(n) {
    pose = (n + poses.length) % poses.length;
    thumbs.forEach((b,i)=>b.setAttribute("aria-pressed", String(pose===i)));
    mainPhoto.src = poses[pose].src;
    mainPhoto.alt = poses[pose].alt;
    mainPhoto.style.setProperty("--focus", poses[pose].style.getPropertyValue("--focus"));
    if (viewer.open && viewer.classList.contains("picture-modal")) {
      const enlarged = $(".full-photo img",viewer);
      enlarged.src = mainPhoto.src;
      enlarged.alt = mainPhoto.alt;
      $(".pose-count",viewer).textContent = (pose+1) + " of " + poses.length;
    } else {
      $("#announcer").textContent = mainPhoto.alt;
    }
  }
  thumbs.forEach((b,i)=>b.addEventListener("click",()=>changePose(i)));
  cover.addEventListener("click",()=>{
    const controls = poses.length === 1 ? "" : `<div class="pose-controls">
        <button class="icon-button" type="button" aria-label="Previous photo" data-step="-1">${icon("arrow")}</button>
        <span class="pose-count" aria-live="polite">${pose+1} of ${poses.length}</span>
        <button class="icon-button" type="button" aria-label="Next photo" data-step="1">${icon("arrow")}</button>
      </div>`;
    showPanel("picture",`<h2 class="sr" id="modal-title">Photos of ${puppies[currentPuppy].name}</h2>
      <div class="full-photo"><img src="${mainPhoto.src}" alt="${mainPhoto.alt}"></div>${controls}`);
    $$("[data-step]",viewer).forEach(b=>b.addEventListener("click",()=>changePose(pose+Number(b.dataset.step))));
  });
  function arrows(event) {
    if (poses.length<2 || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    changePose(pose + (event.key === "ArrowRight" ? 1 : -1));
    if (event.target.closest("[data-pose]")) thumbs[pose].focus({preventScroll:true});
  }
  gallery.addEventListener("keydown",arrows);
  viewer.addEventListener("keydown",e=>{ if(viewer.classList.contains("picture-modal")) arrows(e); });
  let touch;
  function swipe(area) {
    area.addEventListener("touchstart", e=>{
      touch = e.touches.length===1 ? e.touches[0] : null;
    },{passive:true});
    area.addEventListener("touchend", e=>{
      if(!touch || e.touches.length || poses.length<2 || (area===viewer && !viewer.classList.contains("picture-modal"))) return;
      const dx = e.changedTouches[0].clientX - touch.clientX;
      const dy = e.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(dx)>45 && Math.abs(dx) > Math.abs(dy)*1.45) {
        if(e.cancelable) e.preventDefault();
        changePose(pose+(dx<0?1:-1));
      }
      touch = null;
    },{passive:false});
  }
  swipe(cover);
  swipe(viewer);
}

// The 14 originals are shown as one litter set. No registered name is linked to any image.
if($('[data-album]')){
 let position=0;
 const refreshAlbum=delta=>{
   position=(position+delta+litterAlbum.length)%litterAlbum.length;
   const pic=litterAlbum[position];
   const img=$('.album-original',viewer);
   img.src='assets/litter/'+pic.file;img.alt=pic.alt;
   $('.album-status',viewer).textContent='Photo '+pic.id+' of 14 · Dec 20, 2026';
   $$('.album-index button',viewer).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===position)));
   const dot=$('.album-index [aria-pressed=true]',viewer);
   dot?.scrollIntoView({block:'nearest',inline:'nearest'});
 };
 $$('[data-album]').forEach(b=>b.addEventListener('click',()=>{
   position=Number(b.dataset.album)-1;
   showPanel('picture',`<div class="litter-view">
      <h2 id="modal-title" class="sr">Coco Bear’s litter gallery</h2>
      <div class="album-window"><img class="album-original" alt=""></div>
      <div class="pose-controls"><button type="button" class="icon-button" aria-label="Previous litter photo" data-turn="-1">${icon('arrow')}</button>
        <span class="album-status" aria-live="polite"></span>
        <button type="button" class="icon-button" aria-label="Next litter photo" data-turn="1">${icon('arrow')}</button></div>
      <div class="album-index">${litterAlbum.map(pic=>`<button type="button" aria-label="Photo ${pic.id}" data-slide="${pic.id}"><img src="assets/litter/${pic.file}" style="object-position:50% ${pic.focus}%" alt=""></button>`).join('')}</div>
    </div>`);
   $$('[data-turn]',viewer).forEach(t=>t.addEventListener('click',()=>refreshAlbum(+t.dataset.turn)));
   $$('[data-slide]',viewer).forEach(t=>t.addEventListener('click',()=>refreshAlbum(+t.dataset.slide-1-position)));
   refreshAlbum(0);
   const wrap=$('.album-window',viewer);
   let x=0,y=0;
   wrap.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
   wrap.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)refreshAlbum(dx<0?1:-1)},{passive:true});
 }));
 viewer.addEventListener('keydown',e=>{if(!$('.litter-view',viewer))return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();refreshAlbum(e.key==='ArrowLeft'?-1:1)}
 });
}
