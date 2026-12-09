(function archiveUI() {
  "use strict";
  const state = {lang: "ru", page: "home", params: new URLSearchParams()};
  const edit = window.EDITORIAL;
  const local = value => typeof value === "string" ? value : (value?.[state.lang] ?? value?.ru ?? "");
  const t = key => edit.labels[key] ? local(edit.labels[key]) : (window.INTERFACE[key]?.[state.lang === "en" ? 1 : 0] ?? key);
  const h = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  function route(page = "home", params = {}, lang = state.lang) {
    const query = new URLSearchParams(params);
    for (const [key, value] of [...query]) if (!value) query.delete(key);
    return `#/${lang}/${page}${query.size ? "?" + query.toString() : ""}`;
  }
  function plural(n, forms) {
    return forms[new Intl.PluralRules(state.lang).select(n)] || forms.other;
  }
  function quantity(n, what) {
    const words = {
      editions: state.lang === "ru" ? {one:"издание",few:"издания",many:"изданий",other:"издания"} : {one:"edition",other:"editions"},
      countries: state.lang === "ru" ? {one:"страна",few:"страны",many:"стран",other:"страны"} : {one:"country",other:"countries"}
    };
    return `${n} ${plural(n, words[what])}`;
  }
  const paths = {
    book: '<path d="M3 4.5c3.3-.6 6.3.1 9 2.2 2.7-2.1 5.7-2.8 9-2.2v14c-3.3-.6-6.3.1-9 2.2-2.7-2.1-5.7-2.8-9-2.2z"/><path d="M12 6.9v13.5"/>',
    calendar: '<rect x="3.4" y="5.4" width="17.2" height="15.4" rx="1.6"/><path d="M7.6 3v4.7m8.8-4.7v4.7M3.6 10.1h16.8m-13 3.6h2m3.8 0h2m-7.8 3.5h2"/>',
    quill: '<path d="M4 21 16.7 8.2M6.4 16.9C5.7 11.3 10.6 3.1 20.8 2.9c-.1 6.2-3.7 12.6-9.8 14.3l-4.6.8z"/><path d="m12.4 12.4.2-3.5m2.3.8 2.7-.4M3.4 21h7"/>',
    globe: '<circle cx="12" cy="12" r="9.1"/><ellipse cx="12" cy="12" rx="4.3" ry="9.1"/><path d="M3 12h18M5.2 6.2c4 2.2 9.7 2.2 13.6 0M5.2 17.8c4-2.2 9.7-2.2 13.6 0"/>',
    search: '<circle cx="10.6" cy="10.5" r="6.6"/><path d="m15.5 15.4 5 5"/>',
    sliders: '<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
    dice: `<g stroke-width="1.1">
      <path d="M12 1.5 22 6.5 12 11.5 2 6.5Z" fill="#fff5e3"/>
      <path d="M2 6.5 12 11.5 12 22.5 2 17.5Z" fill="#efcfaa"/>
      <path d="M12 11.5 22 6.5 22 17.5 12 22.5Z" fill="#d9a080"/>
      <g fill="currentColor" stroke="none">
        <ellipse cx="9.3" cy="5.2" rx="1.3" ry=".82"/><ellipse cx="14.7" cy="7.8" rx="1.3" ry=".82"/>
        <ellipse cx="5" cy="11.1" rx="1.05" ry="1.35"/><ellipse cx="7" cy="14.5" rx="1.05" ry="1.35"/><ellipse cx="9" cy="17.9" rx="1.05" ry="1.35"/>
        <ellipse cx="17" cy="14.5" rx="1.25" ry="1.55"/>
      </g>
    </g>`,
    menu: '<path d="M3.5 6h17m-17 6h17m-17 6h17"/>',
    x: '<path d="m6 6 12 12m0-12L6 18"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m4 6 8 6 8-6"/>',
    link: '<path d="m10 13.8 4-4m-6 5.6-1.2 1.2a3.1 3.1 0 0 1-4.4-4.4l4-4a3.1 3.1 0 0 1 4.4 0m2.4 1.2 1.5-1.5a3.1 3.1 0 1 1 4.4 4.4l-4 4a3.1 3.1 0 0 1-4.4 0" transform="rotate(-3 12 12)"/>',
    pin: '<path d="M19.3 10c0 5-7.3 11.1-7.3 11.1S4.7 15 4.7 10a7.3 7.3 0 1 1 14.6 0z"/><circle cx="12" cy="10" r="2.5"/>',
    document: '<path d="M5 2.5h9l5 5v14H5z"/><path d="M14 2.7V8h5M8 12h8m-8 3.5h7"/>',
    shelf: '<path d="M3.5 4h4v16h-4zm6.5 2h3.4v14H10zm4.8-1 3.4-.9 3.8 15.1-3.3.9z"/>',
    down: '<path d="m6.5 9.5 5.5 5 5.5-5"/>',
    left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
    right: '<path d="M4 12h16m-7-7 7 7-7 7"/>'
  };
  const icon = (name, size = 20) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;
  const mark = () => `<svg class="book-mark" width="46" height="44" viewBox="0 0 50 46" fill="none" aria-hidden="true">
    <path d="M3 9.6c8-1.8 14.8.3 21.5 5.4C31 9.9 38.3 7.9 46.6 9.6v26c-8.3-1.6-15.3.5-22.1 5.4C18 36.1 11 34 3 35.6z" fill="currentColor"/>
    <path d="M7.6 7.2c6.5-.5 12.5 1.5 16.9 5.1 5.5-4.2 11-5.7 17.4-5.1v23.2c-6.9-.3-12.4 1.8-17.4 5.5-4.9-3.7-10.3-5.7-16.9-5.5z" fill="var(--mark-paper)" stroke="currentColor" stroke-width="1.5"/>
    <path d="M24.6 12.4v23m-13.5-22c3.5.1 6.8 1.3 9.9 3.3m-9.9 1.3c3.5.2 6.8 1.5 9.9 3.5m-9.9 1.4c3.6.3 6.8 1.5 9.9 3.5m7.5-9.8c2.7-1.7 5.5-2.7 8.6-3.1m-8.6 7.9c2.8-1.7 5.6-2.7 8.6-3.1m-8.6 7.9c2.8-1.7 5.6-2.7 8.6-3.1" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
  </svg>`;
  const brand = () => `<a href="${route()}" class="brand" aria-label="${h(local(edit.home.title))}">${mark()}<span>${state.lang === "ru" ? "История школьного<br>учебника" : "History of the<br>School Textbook"}</span></a>`;
  let packed;
  const urls = new Map();
  function files() {
    if (!packed) packed = new Map(Array.from(document.querySelectorAll("script[data-packed-path]"), el => [el.dataset.packedPath, el]));
    return packed;
  }
  function asset(path) {
    const el = files().get(path);
    if (!el) return path;
    if (urls.has(path)) return urls.get(path);
    const raw = el.textContent;
    const chunks = [];
    // Keep allocations bounded when opening full photographic scans on a phone.
    for (let start = 0; start < raw.length; start += 65536) {
      const decoded = atob(raw.slice(start, start + 65536));
      const bytes = new Uint8Array(decoded.length);
      for (let i = 0; i < bytes.length; i++) bytes[i] = decoded.charCodeAt(i);
      chunks.push(bytes);
    }
    const url = URL.createObjectURL(new Blob(chunks, {type: el.dataset.mime}));
    urls.set(path, url);
    return url;
  }
  function image(path, alt, attrs = "") {
    return path ? `<img src="${h(asset(path))}" alt="${h(alt)}" ${attrs}>` : "";
  }
  function keywordInput(value = "", promptKey = "keywordPrompt") {
    const prompt = h(t(promptKey));
    return `<div class="keyword-search"><label class="keyword-field">${icon("search",20)}<span class="keyword-entry">
      <input type="search" name="q" placeholder="${prompt}" aria-label="${prompt}" autocomplete="off" value="${h(value)}">
      <span aria-hidden="true">${prompt}</span></span></label><ul class="keyword-suggestions" aria-label="${h(t("searchSuggestions"))}" hidden></ul><span class="sr-only" role="status"></span></div>`;
  }
  function bindKeywordSearch(form, readFilters = () => ({}), readParams = () => ({view:"advanced"})) {
    const field = form.querySelector(".keyword-search");
    const input = field.querySelector("input");
    const list = field.querySelector(".keyword-suggestions");
    const status = field.querySelector('[role="status"]');
    const db = window.Catalogue;
    function hide() {
      list.hidden = true;
      status.textContent = "";
    }
    function refresh() {
      const books = db.suggestions(input.value, readFilters());
      const params = new URLSearchParams(readParams());
      params.set("q", input.value.trim());
      params.delete("page");
      list.innerHTML = books.map(book => {
        const href = route("book/" + encodeURIComponent(book.id), params);
        const metadata = [db.displayYear(book), db.languages(book).map(local).join(", "), local(book.country)].filter(Boolean);
        return '<li><a href="' + h(href) + '"><strong>' + h(book.title) + '</strong><small>' + h(metadata.join(" · ")) + '</small></a></li>';
      }).join("");
      list.hidden = !books.length;
      status.textContent = books.length ? t("searchSuggestions") + " · " + books.length : "";
    }
    input.addEventListener("focus", refresh);
    input.addEventListener("input", event => {
      if (!event.isComposing) refresh();
    });
    input.addEventListener("compositionend", refresh);
    field.addEventListener("focusout", event => {
      if (!field.contains(event.relatedTarget)) hide();
    });
    field.addEventListener("keydown", event => {
      if (event.key === "Escape" && !event.isComposing && !list.hidden) {
        event.preventDefault();
        input.focus();
        hide();
      }
      if (event.key === "ArrowDown" && event.target === input && !list.hidden) {
        event.preventDefault();
        list.querySelector("a").focus();
      }
    });
    form.addEventListener("submit", hide);
  }
  function fileLink(path, label, options = {}) {
    if (typeof path !== "string") return "";
    const localFile = /^(?:assets|additions)\/(?:[\p{L}\p{N}_ -]+\/)*[\p{L}\p{N}_ -]+\.pdf$/iu.test(path)
      || /^assets\/editorial\/[\p{L}\p{N}_ -]+\.(?:html|jpg|doc)$/iu.test(path);
    if (!localFile) {
      if (!/^https?:\/\//i.test(path)) return "";
      try { new URL(path); } catch { return ""; }
    }
    const page = Number.isInteger(options.page) && options.page > 0 ? options.page : null;
    const href = files().has(path) ? route("file", {path, ...(page ? {page} : {})}) : path + (page ? "#page=" + page : "");
    const pdf = options.pdf ?? /\.pdf(?:$|[?#])/i.test(path);
    return `<a class="${h(options.css || "material-link")}" href="${h(href)}" data-material="${h(path)}"${page ? ` data-pdf-page="${page}"` : ""} target="_blank" rel="noopener">${icon(options.icon || "document", 18)}<span>${h(label)}</span>${pdf ? '<small class="format">PDF</small>' : ""}</a>`;
  }
  function prepareFile(event) {
    const anchor = event.target.closest?.("a[data-material]");
    if (anchor && files().has(anchor.dataset.material)) anchor.href = asset(anchor.dataset.material) + (anchor.dataset.pdfPage ? "#page=" + anchor.dataset.pdfPage : "");
  }
  for (const event of ["pointerdown", "click", "auxclick", "contextmenu", "focusin"]) document.addEventListener(event, prepareFile, true);
  function breadcrumbs(items) {
    return `<nav class="crumbs" aria-label="${state.lang === "ru" ? "Путь по сайту" : "Breadcrumb"}"><a href="${route()}">${h(t("home"))}</a>${items.map(([label, href]) => `<span class="slash" aria-hidden="true">/</span>${href ? `<a href="${h(href)}">${h(label)}</a>` : `<span aria-current="page">${h(label)}</span>`}`).join("")}</nav>`;
  }
  window.ArchiveUI = {state, edit, local, t, h, route, quantity, icon, mark, brand, asset, image, fileLink, keywordInput, bindKeywordSearch, breadcrumbs, files};
})();
