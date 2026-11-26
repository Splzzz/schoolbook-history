(function startSite() {
  "use strict";
  const {state, edit, local, t, h, route, quantity, icon, brand, image, asset, files, fileLink, breadcrumbs} = window.ArchiveUI;
  const db = window.Catalogue;
  const views = window.CatalogueViews;
  const sectionNames = {home:"home", about:"about", catalog:"books", studies:"studies", researchers:"researchers"};
  const homeImage = "assets/collection/schoolbook-spread.webp";
  const main = document.getElementById("main");
  const header = document.getElementById("header");
  const footer = document.getElementById("footer");
  const paragraphs = values => (values || []).map(value => `<p>${h(value)}</p>`).join("");
  const ext = 'target="_blank" rel="noopener noreferrer"';
  let previous = null;
  function navLinks(section) {
    return Object.entries(sectionNames).map(([page,label]) => `<a href="${route(page)}"${section === page ? ' aria-current="page"' : ""}>${h(t(label))}</a>`).join("");
  }
  function renderHeader(section) {
    header.innerHTML = `<div class="wrap header-inner">${brand()}
      <nav id="main-nav" class="main-nav" aria-label="${h(t("navigation"))}">${navLinks(section)}</nav>
      <div class="header-tools"><div class="locale" role="group" aria-label="${h(t("switcher"))}">${["ru","en"].map(lang => `<a lang="${lang}" hreflang="${lang}" data-locale="${lang}" href="${h(route(state.page, state.params, lang))}" aria-label="${lang === "ru" ? "Русский" : "English"}"${state.lang === lang ? ' aria-current="true"' : ""}>${lang.toUpperCase()}</a>`).join("")}</div>
      <button id="menu-toggle" class="menu-toggle" type="button" aria-label="${h(t("menu"))}" aria-expanded="false" aria-controls="main-nav">${icon("menu",24)}</button></div>
    </div>`;
  }
  function menu(open) {
    const button = document.getElementById("menu-toggle");
    if (!button) return;
    header.classList.toggle("menu-open",open);
    button.setAttribute("aria-expanded",String(open));
    button.setAttribute("aria-label",t(open ? "close" : "menu"));
    button.innerHTML = icon(open ? "x" : "menu",24);
  }
  function renderFooter() {
    const contact = edit.contacts[0];
    const developerEmail = "vladislavmltcv@gmail.com";
    footer.innerHTML = `<div class="wrap">
      <div class="contact-row"><div><h2>${h(t("team"))}</h2><p class="contact-intro">${h(local(edit.home.contactIntro))}</p>
        ${contact ? `<a class="contact-email" href="mailto:${h(contact.email)}">${icon("mail",22)}${h(contact.email)}</a>` : ""}
        <p class="developer-contact"><a class="contact-email" href="mailto:${h(developerEmail)}">${h(t("contactDeveloper"))}</a></p>
      </div><div class="project-address"><p>${h(local(edit.home.projectLead))}</p><p>${icon("pin",17)}${h(local(edit.home.address))}</p></div></div>
      <div class="footer-bottom">${brand()}<a href="${route("about")}">${h(t("about"))}</a><a href="https://creativecommons.org/licenses/by-nc/4.0/" ${ext}>CC BY-NC 4.0</a></div></div>`;
  }
  const featured = [...db.books];
  for (let i = featured.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [featured[i], featured[j]] = [featured[j], featured[i]];
  }
  let featureIndex = 0;
  const firstBookKey = "archive-last-opening-book";
  try {
    if (featured.length > 1 && featured[0].id === localStorage.getItem(firstBookKey)) {
      const replacement = 1 + Math.floor(Math.random() * (featured.length - 1));
      [featured[0], featured[replacement]] = [featured[replacement], featured[0]];
    }
  } catch {
    // The shuffled catalogue also works when browser storage is unavailable.
  }
  const spreadImage = book => image(book.scanPreview || book.cover,local(book.coverAlt),'loading="lazy"') || icon("book",64);
  function spreadDetails(book) {
    const details = route("book/"+encodeURIComponent(book.id));
    const hasPage = book.pdf && Number.isInteger(book.previewPage) && book.previewPage > 0;
    const title = book.shortTitle || book.title;
    return `
      <p class="edition-meta">${h([local(book.country),book.year].filter(Boolean).join(" · "))}</p>
      <h3>${h(title)}</h3><p class="spread-note">${h(local(book.coverAlt))}</p>
      <div class="spread-actions">${hasPage ? fileLink(book.pdf,t("openScanPage"),{css:"spread-primary",icon:"book",page:book.previewPage,pdf:false}) : ""}
      <a class="text-link" href="${h(details)}">${h(t("bookRecord"))}</a></div>`;
  }
  function featureButtons() {
    const start = Math.floor(featureIndex / 5) * 5;
    return featured.slice(start,start + 5).map((book,offset) => {
      const i = start + offset;
      return `<button type="button" data-feature="${i}" aria-pressed="${i === featureIndex}" aria-controls="spread-plate spread-copy" aria-label="${h(book.shortTitle || book.title)}" title="${h(book.shortTitle || book.title)}">${image(book.scanPreview || book.cover,"",'loading="lazy"') || icon("book",19)}</button>`;
    }).join("");
  }
  function carousel() {
    if (!featured.length) return "";
    try {
      localStorage.setItem(firstBookKey, featured[0].id);
    } catch {
      // Some browser settings disable local storage.
    }
    return `<div class="book-exhibit" role="region" aria-labelledby="featured-title">
      <div class="spread-plate" id="spread-plate">${spreadImage(featured[featureIndex])}</div>
      ${featured.length > 1 ? `<div class="spread-controls">
      <div class="spread-picker" role="group" aria-label="${h(t("chooseBook"))}">${featureButtons()}</div>
      <div class="spread-arrows">${[["left","previousItem",-1],["right","nextItem",1]].map(([glyph,label,step]) =>
        `<button type="button" data-step="${step}" aria-controls="spread-plate spread-copy" aria-label="${h(t(label))}">${icon(glyph,19)}</button>`).join("")}</div></div>` : ""}
      <div class="spread-copy" id="spread-copy">${spreadDetails(featured[featureIndex])}</div>
      <span class="sr-only" id="spread-status" role="status"></span>
    </div>`;
  }
  function selectFeature(index) {
    const previousGroup = Math.floor(featureIndex / 5);
    featureIndex = (index + featured.length) % featured.length;
    const book = featured[featureIndex];
    document.getElementById("spread-plate").innerHTML = spreadImage(book);
    document.getElementById("spread-copy").innerHTML = spreadDetails(book);
    document.getElementById("spread-status").textContent = book.shortTitle || book.title;
    if (Math.floor(featureIndex / 5) !== previousGroup) {
      main.querySelector(".spread-picker").innerHTML = featureButtons();
    }
    main.querySelectorAll("[data-feature]").forEach((button,i) => button.setAttribute("aria-pressed",String(i === featureIndex)));
  }
  function homePage() {
    const years = db.options("year",state.lang).filter(item => Number.isFinite(db.yearNumber(item.key)));
    const yearExamples = years.filter((_,i) => i === 0 || i === Math.floor(years.length/2) || i === years.length-1);
    const authors = db.options("author",state.lang).filter(item => item.key !== db.unknownAuthor);
    const languages = db.options("language",state.lang);
    const preferred = ["Croatian","German","Mohawk"];
    const languageExamples = [...preferred.map(key => languages.find(item => item.key === key)).filter(Boolean),
      ...languages.filter(item => !preferred.includes(item.key))].slice(0,3);
    const examples = (items,total) => items.map(item => item.label).join(", ") + (items.length < total ? "…" : "");
    const cards = [
      ["year",examples(yearExamples,years.length)],
      ["author",examples(authors.slice(0,2),authors.length)],
      ["language",examples(languageExamples.map((item,i) => ({
        label: state.lang === "ru" && i > 0 ? item.label.toLocaleLowerCase("ru") : item.label
      })),languages.length)]
    ];
    return `<section class="hero">
      ${image(homeImage, t("heroAlt"), 'class="hero-photo" fetchpriority="high"')}
      <div class="hero-shade"></div><div class="wrap hero-inner"><div class="hero-copy">
        <div class="eyebrow hero-eyebrow"><span></span>${h(t("archive"))}</div>
        <h1><span>${h(t("heroFirst"))}</span><em>${h(t("heroLast"))}</em></h1>
        <p>${h(t("heroText"))}</p>
        <div class="hero-actions"><a class="button cream" href="${route("catalog")}">${icon("book",20)}${h(t("browse"))}</a></div>
      </div></div>
      <div class="hero-caption"><strong>${h(t("heroCredit"))}</strong><span>${h(t("heroCreditDetail"))}</span></div>
    </section>
    <section class="browse-section"><div class="wrap">
      <div class="section-head"><h2>${h(t("findBook"))}</h2><span class="collection-count">${h(quantity(db.books.length,"editions"))} <i></i> ${h(quantity(db.options("country",state.lang).length,"countries"))}</span></div>
      <div class="search-mount"><div class="quick-grid">${cards.map(([view, note]) => `<a href="${route("catalog",{view})}" class="quick-card">
        <span class="quick-copy"><strong>${h(t(view))}</strong><small>${h(note)}</small></span>
        <span class="quick-art quick-art-${view}" aria-hidden="true">${icon("right",19)}</span>
      </a>`).join("")}</div>
      <form class="home-search" id="home-search" role="search">${window.ArchiveUI.keywordInput()}<button type="submit">${h(t("find"))}</button><a href="${route("catalog",{view:"advanced"})}">${icon("sliders",18)}${h(t("advancedShort"))}</a></form></div>
    </div></section>
    <section class="shelf-section"><div class="wrap">
      <div class="section-head"><h2 id="featured-title">${h(t("featured"))}</h2><a class="text-link" href="${route("catalog")}">${h(t("allBooks"))}</a></div>
      ${carousel()}
    </div></section>
    <section class="resources-section"><div class="wrap resources-layout">
      <div class="resources-heading"><h2>${h(local(edit.home.resourcesTitle))}</h2><p>${h(local(edit.home.resourcesSubtitle))}</p>
      ${image("assets/collection/illustrated-giraffe.webp","",'class="giraffe" loading="lazy"')}</div>
      <div class="resource-list">${edit.resources.map(resource => `<a class="resource" href="${h(resource.url)}" ${ext}><div><h3>${h(local(resource.title))}</h3>${local(resource.description) ? `<p>${h(local(resource.description))}</p>` : ""}</div>${icon("link",19)}</a>`).join("")}</div>
    </div></section>`;
  }
  function aboutPage() {
    const notes = edit.aboutNotes[state.lang].map(value => h(value).replace("https://creativecommons.org/licenses/by-nc/4.0/", `<a href="https://creativecommons.org/licenses/by-nc/4.0/" ${ext}>creativecommons.org/licenses/by-nc/4.0/</a>`));
    return `<div class="wrap inner-page">${breadcrumbs([[t("about")]])}
      <div class="page-heading"><h1>${h(t("about"))}</h1></div>
      <div class="reading-layout"><article class="reading-copy"><div class="about-lead">${paragraphs(edit.about[state.lang])}</div>
      ${edit.aboutSections.map((section,i) => `<section id="section-${i}"><h2>${h(local(section.title))}</h2><p>${h(local(section.text))}</p></section>`).join("")}
      <div class="about-notes">${notes.map(p => `<p>${p}</p>`).join("")}</div></article>
      <aside class="about-aside">${image("assets/collection/library-inscription.webp",t("inscription"),'loading="lazy"')}
      <nav class="contents" aria-label="${h(t("contents"))}"><h2>${h(t("contents"))}</h2>${edit.aboutSections.map((section,i) => `<a href="${h(route("about",{section:String(i)}))}">${h(local(section.title))}</a>`).join("")}</nav></aside></div></div>`;
  }
  function studiesPage() {
    return `<div class="wrap inner-page">${breadcrumbs([[t("studies")]])}
      <div class="page-heading"><h1>${h(t("studies"))}</h1><p>${h(t("studyIntro"))}</p></div>
      <div class="study-list">${edit.studies.map(study => `<article class="study-row"><div class="study-year">${h(study.year)}</div>
        <div><a class="study-author" href="${h(route("researchers",{person:study.authorId}))}">${h(state.lang === "en" ? study.authorEn || study.author : study.author)}</a>
        <h2>${h(local(study.title))}</h2><p class="citation">${h(study.citation)}</p></div>
        <div class="study-file">${fileLink(study.file,t("fullText"))}</div></article>`).join("")}</div></div>`;
  }
  function researcherCard(person) {
    return `<article class="person" id="person-${h(person.id)}"><div class="person-photo ${h(person.id)}">${image(person.photo, local(person.name), 'loading="lazy"')}</div>
      <div class="person-text"><h2>${h(local(person.name))}</h2><p class="person-role">${person.dates ? h(person.dates)+" · " : ""}${h(local(person.role))}</p>
      ${paragraphs(person.bio[state.lang])}
      ${person.orcid ? `<p class="person-id"><a href="https://orcid.org/${h(person.orcid)}" ${ext}>ORCID ${h(person.orcid)}</a></p>` : ""}
      ${person.email ? `<p class="person-id"><a href="mailto:${h(person.email)}">${h(person.email)}</a></p>` : ""}
      <details class="bibliography"><summary>${h(t("bibliography"))}${icon("down",18)}</summary><ul>${person.bibliography.map(item => `<li>${h(local(item))}</li>`).join("")}</ul></details>
      ${person.bibliographyFile ? fileLink(person.bibliographyFile,t("completeBibliography"),{icon:"shelf"}) : ""}</div></article>`;
  }
  function researchersPage() {
    return `<div class="wrap inner-page">${breadcrumbs([[t("researchers")]])}<div class="page-heading"><h1>${h(t("researchers"))}</h1><p>${h(t("researcherIntro"))}</p></div>
      <div class="person-index">${edit.researchers.map(person => `<a href="${h(route("researchers",{person:person.id}))}">${h(local(person.name))}</a>`).join("")}</div>
      ${edit.researchers.map(researcherCard).join("")}</div>`;
  }
  function readLocation() {
    const hash = location.hash.slice(1);
    const split = hash.indexOf("?");
    const path = (split < 0 ? hash : hash.slice(0,split)).split("/").filter(Boolean);
    let preferred = "ru";
    try { preferred = localStorage.getItem("textbook-locale") || preferred; } catch {}
    state.lang = ["en","ru"].includes(path[0]) ? path.shift() : preferred === "en" ? "en" : "ru";
    state.page = path.join("/") || "home";
    state.params = new URLSearchParams(split < 0 ? "" : hash.slice(split+1));
    try { localStorage.setItem("textbook-locale",state.lang); } catch {}
  }
  function render() {
    readLocation();
    const group = state.page.split("/")[0];
    const section = group === "book" ? "catalog" : group;
    document.documentElement.lang = state.lang;
    document.getElementById("skip").textContent = t("skip");
    header.classList.remove("menu-open");
    renderHeader(section);
    renderFooter();
    let pageTitle = t(sectionNames[group] || "notFound");
    if (group === "book") {
      let id = state.page.slice(5);
      try { id = decodeURIComponent(id); } catch {}
      pageTitle = db.books.find(book => book.id === id)?.title || t("notFound");
      main.innerHTML = views.detail(id);
    } else if (state.page === "file" && files().has(state.params.get("path"))) {
      pageTitle = t("openFile");
      const page = state.params.get("page");
      const fragment = /^\d+$/.test(page || "") ? "#page=" + page : "";
      main.innerHTML = `<div class="wrap inner-page"><h1>${h(pageTitle)}</h1><a class="button wine" href="${h(asset(state.params.get("path")) + fragment)}">${h(pageTitle)}</a></div>`;
    } else {
      const pages = {home:homePage,about:aboutPage,catalog:views.cataloguePage,studies:studiesPage,researchers:researchersPage};
      const page = Object.hasOwn(pages,state.page) ? pages[state.page] : null;
      main.innerHTML = page ? page() : `<div class="wrap inner-page"><h1>${h(t("notFound"))}</h1><a href="${route()}">${h(t("returnHome"))}</a></div>`;
      if (state.page === "home") {
        window.ArchiveUI.bindKeywordSearch(document.getElementById("home-search"));
      }
      if (state.page === "catalog") {
        views.bindCatalogue();
        if (state.params.get("view") === "advanced") pageTitle = t("advancedShort");
      }
    }
    document.title = state.page === "home" ? local(edit.home.title) : `${pageTitle} · ${local(edit.home.title)}`;
    const prev = previous;
    previous = {page:state.page,lang:state.lang,view:state.params.get("view"),number:state.params.get("page")};
    const part = state.page === "about" && state.params.has("section") ? "section-"+state.params.get("section") :
      state.page === "researchers" && state.params.has("person") ? "person-"+state.params.get("person") : null;
    const destination = part && document.getElementById(part);
    if (destination) destination.scrollIntoView();
    else if (prev?.page === "catalog" && state.page === "catalog" && prev.number !== previous.number) document.getElementById("results").scrollIntoView();
    else if (!prev || prev.page !== state.page || prev.view !== previous.view) {
      window.scrollTo(0,0);
      if (prev) main.focus({preventScroll:true});
    }
  }
  header.addEventListener("click",event => {
    if (event.target.closest("#menu-toggle")) menu(!header.classList.contains("menu-open"));
    else if (event.target.closest("a")) menu(false);
  });
  document.addEventListener("keydown",event => {
    if (event.key === "Escape" && header.classList.contains("menu-open")) {
      menu(false);
      document.getElementById("menu-toggle").focus();
    }
  });
  document.addEventListener("click",event => {
    if (!event.composedPath().includes(header) && header.classList.contains("menu-open")) menu(false);
  });
  document.addEventListener("cataloguechange",() => {
    header.querySelectorAll("[data-locale]").forEach(a => { a.href = route(state.page,state.params,a.dataset.locale); });
  });
  main.addEventListener("click",event => {
    const button = event.target.closest("button[data-feature],button[data-step]");
    if (!button) return;
    selectFeature(button.hasAttribute("data-step") ? featureIndex + Number(button.dataset.step) : Number(button.dataset.feature));
  });
  main.addEventListener("keydown",event => {
    if (!event.target.closest(".spread-controls") || !["ArrowLeft","ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    selectFeature(featureIndex + (event.key === "ArrowLeft" ? -1 : 1));
    if (event.target.closest(".spread-picker")) main.querySelector('[data-feature][aria-pressed="true"]').focus();
  });
  main.addEventListener("submit",event => {
    if (event.target.id !== "home-search") return;
    event.preventDefault();
    location.hash = route("catalog",{view:"advanced",q:String(new FormData(event.target).get("q") || "").trim()});
  });
  document.getElementById("skip").addEventListener("click",event => {
    event.preventDefault();
    main.focus();
    main.scrollIntoView();
  });
  window.addEventListener("hashchange",render);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",render,{once:true});
  else render();
})();
