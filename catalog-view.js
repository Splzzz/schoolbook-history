(function catalogueViews() {
  "use strict";
  const {state, t, h, local, route, quantity, icon, image, fileLink, breadcrumbs} = window.ArchiveUI;
  const db = window.Catalogue;
  const facets = {
    country: ["countries", "countryPrompt", "anyCountry"],
    year: ["years", "yearPrompt", "anyYear"],
    author: ["authors", "authorPrompt", "anyAuthor"],
    language: ["languages", "langPrompt", "anyLanguage"]
  };
  const pageSize = 12;
  let filtersExpanded = false;
  const list = field => db.options(field, state.lang, t("unknownAuthor"));
  const readView = () => {
    const value = state.params.get("view");
    return value === "advanced" || Object.hasOwn(facets, value) ? value : "country";
  };
  const selectedFacet = field => {
    const value = state.params.get(field) || "";
    return field === "year" ? db.yearKey(value) : value;
  };
  const readFilters = () => Object.fromEntries(["q", ...Object.keys(facets), "from", "to", "undated"].map(key => [key, selectedFacet(key)]));
  const clearPeriod = {year:"", from:"", to:"", undated:""};
  const datedYears = db.datedYears;
  const centuryNumbers = [...new Set(datedYears.map(year => Math.ceil(year / 100)))];
  function roman(number) {
    let label = "";
    for (const [value, glyph] of [[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]]) {
      while (number >= value) { label += glyph; number -= value; }
    }
    return label;
  }
  function queryWith(changes, base = state.params) {
    const params = new URLSearchParams(base);
    if (!Object.hasOwn(changes, "page")) params.delete("page");
    for (const [name, value] of Object.entries(changes)) {
      if (value) params.set(name, value);
      else params.delete(name);
    }
    return params;
  }
  const catalogUrl = changes => h(route("catalog", queryWith(changes)));
  function copyButton(book, css) {
    const cloud = /^https?:\/\//i.test(book.cloudUrl || "") ? book.cloudUrl : "";
    const path = cloud || book.pdf;
    return path ? fileLink(path, t("read"), {css, icon:"book"}) : `<span class="muted">${h(t("noCopy"))}</span>`;
  }
  function viewTabs(view) {
    const tabs = [...Object.entries(facets).map(([id, [label]]) => [id, label]), ["advanced", "advancedShort"]].map(([id, label]) =>
      `<a class="view-tab${view === id ? " current" : ""}" ${view === id ? 'aria-current="page"' : ""} href="${catalogUrl({view:id})}">${id === "advanced" ? icon("sliders", 17) : ""}${h(t(label))}</a>`).join("");
    const random = db.books.length ? `<button type="button" class="button random-book" data-random-book>${icon("dice", 30)}${h(t("randomBook"))}</button>` : "";
    return tabs + random;
  }
  function selectOptions(field) {
    const selected = selectedFacet(field);
    const options = list(field);
    const choices = field === "year"
      ? [...[...datedYears].reverse().map(year => ({key:String(year), label:String(year)})),
        ...options.filter(({key}) => !Number.isFinite(db.yearNumber(key)))]
      : options;
    return `<option value="">${h(t(facets[field][2]))}</option>${choices.map(({key, label}) =>
      `<option value="${h(key)}"${selected === key ? " selected" : ""}>${h(label)}</option>`).join("")}`;
  }
  function selectField(field, full = false) {
    return `<label class="field"><span>${h(t(full ? "fullList" : field))}</span><span class="select-wrap"><select name="${field}">${selectOptions(field)}</select>${icon("down", 16)}</span></label>`;
  }
  function authorField() {
    const current = state.params.get("author") || "";
    return `<div class="field author-picker"><label for="catalog-author">${h(t("authorFull"))}</label><div class="author-picker-control"><input id="catalog-author" type="text" name="author" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="catalogue-authors" value="${h(current === db.unknownAuthor ? t("unknownAuthor") : current)}" placeholder="${h(t("authorPlaceholder"))}"><button type="button" class="author-picker-toggle" tabindex="-1" aria-label="${h(t("authorFull"))}">${icon("down", 16)}</button><ul id="catalogue-authors" class="author-suggestions" role="listbox" aria-label="${h(t("authorFull"))}" hidden></ul></div></div>`;
  }
  function periodValues() {
    const {year, from, to, undated} = readFilters();
    const {start, end} = db.parseYear(year);
    if (year && !from && !to && Number.isFinite(start)) return {from:String(start),to:String(end),undated:false};
    return {from,to,undated:undated === "1" || Boolean(year && !Number.isFinite(start))};
  }
  const lastYearIndex = datedYears.length - 1;
  function periodSelection(current) {
    const from = current.from ? datedYears.findIndex(year => year >= Number(current.from)) : 0;
    const to = current.to ? datedYears.findLastIndex(year => year <= Number(current.to)) : lastYearIndex;
    const hasYears = !current.undated && from >= 0 && from <= to;
    return {hasYears, positions:hasYears ? {from,to} : {from:0,to:lastYearIndex}};
  }
  function periodField() {
    const current = periodValues();
    const {positions} = periodSelection(current);
    const yearLabel = name =>
      `<span class="period-year period-year-${name}" aria-hidden="true" data-period-value="${name}"></span>`;
    const yearInput = name =>
      `<input id="period-${name}" name="${name}" type="range" min="0" max="${lastYearIndex}" value="${positions[name]}" aria-label="${h(t(name === "from" ? "fromYear" : "toYear"))}" aria-valuetext="${datedYears[positions[name]]}" aria-describedby="period-hint"${lastYearIndex === 0 ? " disabled" : ""}>`;
    const periods = centuryNumbers.map(n => ({
      label:`${roman(n)} ${t("century")}`, from:String((n-1)*100+1), to:String(n*100)
    }));
    if (db.books.some(book => !Number.isFinite(db.yearNumber(book.year)))) {
      periods.push({label:t("undated"),from:"",to:""});
    }
    return `<fieldset class="period-field"><legend>${h(t("period"))}</legend>
      <div class="period-layout">${datedYears.length ? `<div class="period-entry">
      <div class="period-ornament" aria-hidden="true"></div>
      <div class="period-title" aria-hidden="true">${h(t("period"))}</div>
      <div class="period-slider"><div class="period-track" aria-hidden="true">${yearLabel("from")}${yearLabel("to")}</div>${yearInput("from")}${yearInput("to")}</div>
      <p class="period-summary" aria-hidden="true"></p></div>
      <p id="period-hint">${h(t(lastYearIndex === 0 ? "singlePeriodHint" : "periodHint"))}</p>` : ""}
      ${periods.length ? `<div class="period-presets" role="group" aria-label="${h(t("centuries"))}">
      ${periods.map(({from,to,label}) => {
        const active = from ? from === current.from && to === current.to : current.undated;
        return `<button type="button" class="period-preset" data-from="${from}" data-to="${to}" aria-pressed="${active}">${h(label)}</button>`;
      }).join("")}</div>` : ""}</div></fieldset>`;
  }
  function facetOptions(field) {
    const values = list(field);
    let quickOptions = values;
    if (field === "year") {
      const byYear = new Map(values.map(option => [option.key, option]));
      quickOptions = datedYears.map(year => {
        const key = String(year);
        return byYear.get(key) || {key, label:key, count:db.results({year:key}).length};
      }).sort((a, b) => b.count - a.count || Number(a.key) - Number(b.key));
    }
    if (field === "language") {
      quickOptions = [...values].sort((a, b) => b.count - a.count);
    }
    if (field === "author") {
      quickOptions = values.filter(item => item.key !== db.unknownAuthor)
        .sort((a, b) => b.count - a.count);
    }
    const selected = selectedFacet(field);
    const hasPeriod = field === "year" && ["from","to","undated"].some(key => state.params.has(key));
    const pill = (key, label, count) => {
      const active = key === selected && !hasPeriod;
      const changes = field === "year" ? {...clearPeriod, year:key} : {[field]:key};
      return `<a class="facet-pill${active ? " selected" : ""}" ${active ? 'aria-current="true"' : ""} href="${catalogUrl(changes)}">${h(label)}${count === undefined ? "" : `<span>${count}</span>`}</a>`;
    };
    return `<div class="facet-pills">${pill("", t(facets[field][2]))}${quickOptions.slice(0, 12).map(item => pill(item.key, item.label, item.count)).join("")}</div>${Math.max(values.length, quickOptions.length) > 12 ? selectField(field, true) : ""}`;
  }
  function searchInput() {
    return `<div class="query-box">${window.ArchiveUI.keywordInput(state.params.get("q"), "catalogKeywordPrompt")}<button type="submit" class="button wine">${h(t("find"))}</button></div>`;
  }
  function annotatedFilter(field, value) {
    if (field === "q") return `«${value}»`;
    const entry = list(field).find(item => item.key === value);
    return entry?.label || value;
  }
  function appliedFilters() {
    const {from,to,undated,...fields} = readFilters();
    const applied = Object.entries(fields).filter(([, value]) => value)
      .map(([field,value]) => [annotatedFilter(field,value),{[field]:""}]);
    if (from || to) {
      const label = from && to ? (from === to ? from : `${from}–${to}`) : from ? `${t("fromYear")} ${from}` : `${t("toYear")} ${to}`;
      applied.push([label,clearPeriod]);
    }
    if (undated === "1") applied.push([t("undated"),clearPeriod]);
    return applied;
  }
  function filterSelection() {
    return appliedFilters().filter(([,changes]) => !Object.hasOwn(changes, "q")).map(([label]) => label).join(" · ");
  }
  function filtersSummary() {
    const applied = appliedFilters();
    if (!applied.length) return "";
    return `<div class="active-filters">${applied.map(([label,changes]) => {
      return `<a href="${catalogUrl(changes)}" class="filter-chip" aria-label="${h(t("remove") + " · " + label)}">${h(label)}${icon("x", 13)}</a>`;
    }).join("")}<a class="reset" href="${h(route("catalog", {view:readView()}))}">${h(t("reset"))}</a></div>`;
  }
  function bookPlate(book) {
    const frames = [window.CAROUSEL_FRAMES?.[book.id], ...(window.CAROUSEL_SCENES?.[book.id] || [])].filter(Boolean);
    const plate = window.BOOK_PLATES?.[book.id];
    const preview = frames.find(frame => frame.bookPlate) || frames[0] || plate || db.displayPreview(book);
    if (!preview) return icon("book", 72);
    const alt = preview === plate ? book.title : local(preview.label || book.coverAlt) || book.title;
    return image(preview.path, alt);
  }
  function resultCard(book) {
    const details = route(`book/${encodeURIComponent(book.id)}`, state.params);
    const preview = db.displayPreview(book);
    const year = db.displayYear(book);
    const metadata = [book.authors?.join(", "), db.languages(book).map(local).join(", ")].filter(Boolean);
    return `<article class="result-card" data-record="${h(book.id)}">
      ${book.cover || preview ? `<a href="${h(details)}" class="result-image" tabindex="-1" aria-hidden="true">${preview ? image(preview.path, "", 'loading="lazy"') : icon("book", 48)}</a>` : ""}
      <div class="result-body">
        <div class="edition-meta"><span>${h(local(book.country))}</span>${year ? `<i></i><span>${h(year)}</span>` : ""}</div>
        <h3><a href="${h(details)}">${h(book.title)}</a></h3>
        ${metadata.length ? `<div class="book-byline">${h(metadata.join(" · "))}</div>` : ""}
        <div class="record-actions"><a class="text-link" href="${h(details)}">${h(t("bookRecord"))}</a>${copyButton(book, "material-link")}</div>
        ${book.bibliography ? `<details class="result-citation"><summary>${h(t("citationToggle"))}</summary><p class="citation">${h(book.bibliography)}</p></details>` : ""}
      </div>
    </article>`;
  }
  function resultsMarkup() {
    const view = readView();
    const rows = db.results(readFilters());
    if (view === "year") rows.sort((a,b) => db.yearNumber(a.year) - db.yearNumber(b.year) || a.title.localeCompare(b.title, state.lang));
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    const page = Math.min(pages, Math.max(1, Number.parseInt(state.params.get("page"), 10) || 1));
    const display = rows.slice((page - 1) * pageSize, page * pageSize);
    const paging = pages > 1 ? `<nav class="pagination" aria-label="${h(t("page"))}">
      ${page > 1 ? `<a href="${catalogUrl({page:String(page - 1)})}">${h(t("previousPage"))}</a>` : ""}
      <span>${h(t("page"))} ${page} ${h(t("of"))} ${pages}</span>
      ${page < pages ? `<a href="${catalogUrl({page:String(page + 1)})}">${h(t("nextPage"))}</a>` : ""}</nav>` : "";
    return `<div class="results-top"><h2>${h(t("results"))}</h2><span id="matches" role="status">${h(quantity(rows.length, "editions"))}</span></div>
      ${filtersSummary()}
      ${display.length ? `<div class="results-list">${display.map(resultCard).join("")}</div>${paging}` :
        `<div class="empty">${icon("search", 34)}<h3>${h(t("empty"))}</h3><p>${h(t("emptyNote"))}</p><a class="button outline" href="${h(route("catalog", {view}))}">${h(t("reset"))}</a></div>`}`;
  }
  function cataloguePage() {
    const view = readView();
    const advance = view === "advanced";
    return `<div class="wrap inner-page catalogue-page">
      ${breadcrumbs([[t("books")]])}
      <div class="page-heading"><h1>${h(t(advance ? "advancedShort" : "books"))}</h1><p>${h(t(advance ? "searchIntro" : "catalogIntro"))}</p></div>
      <form id="catalog-filters" class="filter-panel${advance ? " archive-search" : ""}" role="search">
        ${searchInput()}
        <button type="button" class="catalog-filter-toggle" aria-controls="catalog-filter-options" aria-expanded="${filtersExpanded}">${icon("sliders",17)}${h(t("refineCatalog"))}</button>
        <span class="catalog-filter-selection" id="catalog-filter-selection">${h(filterSelection())}</span>
        <div id="catalog-filter-options" class="catalog-filter-options">
        <nav class="view-tabs" id="view-tabs" aria-label="${h(t("views"))}">${viewTabs(view)}</nav>
        ${advance ? `<div class="field-grid advanced-fields">${selectField("country")}${authorField()}${selectField("language")}</div>${periodField()}` :
          `<fieldset><legend>${h(t(facets[view][1]))}</legend>${view === "author" ? `<div class="author-field">${authorField()}</div>` : ""}
          <div id="facet-options">${facetOptions(view)}</div></fieldset>`}
        </div>
      </form>
      <section class="results" id="results">${resultsMarkup()}</section>
    </div>`;
  }
  function syncPeriod(form) {
    const slider = form.querySelector(".period-slider");
    if (!slider) return;
    const {hasYears,positions} = periodSelection(periodValues());
    for (const [name, index] of Object.entries(positions)) {
      const input = form.elements[name];
      input.value = index;
      input.setAttribute("aria-valuetext", String(datedYears[index]));
      form.querySelector(`[data-period-value="${name}"]`).textContent = hasYears ? datedYears[index] : "—";
      slider.style.setProperty(`--period-${name}`, `${index / Math.max(1, lastYearIndex) * 100}%`);
    }
    slider.classList.toggle("undated", !hasYears);
    slider.classList.toggle("close-years", hasYears && positions.to - positions.from < lastYearIndex * .22);
    slider.classList.toggle("same-year", hasYears && positions.from === positions.to);
    const fromYear = datedYears[positions.from];
    const toYear = datedYears[positions.to];
    form.querySelector(".period-summary").textContent = !hasYears
      ? t("undated")
      : fromYear === toYear ? String(fromYear) : `${fromYear} — ${toYear}`;
    slider.classList.toggle("at-end", positions.from === lastYearIndex);
    slider.classList.toggle("single-year", lastYearIndex === 0);
  }
  function updateFromForm(form, periodChange) {
    const changes = {...periodChange};
    for (const [name, value] of new FormData(form)) {
      const text = String(value).trim();
      if (name === "from" || name === "to") continue;
      if (name === "year") continue;
      changes[name] = name === "author" && text === t("unknownAuthor") ? db.unknownAuthor : text;
    }
    const params = queryWith(changes);
    state.params = params;
    history.replaceState(null, "", route("catalog", params));
    document.getElementById("results").innerHTML = resultsMarkup();
    document.getElementById("catalog-filter-selection").textContent = filterSelection();
    document.getElementById("view-tabs").innerHTML = viewTabs(readView());
    const panel = document.getElementById("facet-options");
    if (panel && !panel.contains(document.activeElement)) panel.innerHTML = facetOptions(readView());
    const current = periodValues();
    syncPeriod(form);
    for (const button of form.querySelectorAll(".period-preset")) {
      const {from,to} = button.dataset;
      button.setAttribute("aria-pressed",String(from ? from === current.from && to === current.to : current.undated));
    }
    document.dispatchEvent(new Event("cataloguechange"));
  }
  function bindAuthorPicker(form) {
    const input = form.querySelector("#catalog-author");
    if (!input) return;
    const picker = input.closest(".author-picker"), popup = picker.querySelector(".author-suggestions");
    const candidates = [...new Set(list("author").map(item => item.label))];
    const normalize = str => str.trim().toLocaleLowerCase().replaceAll("ё","е");
    const keys = candidates.map(label => [label, normalize(label)]);
    let matches = [], active = -1;
    function close() {
      popup.hidden = true;
      active = -1;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }
    function render() {
      const term = normalize(input.value);
      matches = (term ? keys.filter(([,key]) => key.startsWith(term)).concat(keys.filter(([,key]) => !key.startsWith(term) && key.includes(term))) : keys).map(([label]) => label);
      if (!matches.length) { close(); return; }
      popup.replaceChildren(...matches.map((label, i) => {
        const row = document.createElement("li");
        row.id = "catalogue-author-" + i;
        row.dataset.index = i;
        row.setAttribute("role","option");
        row.setAttribute("aria-selected","false");
        row.textContent = label;
        return row;
      }));
      active = -1;
      input.removeAttribute("aria-activedescendant");
      popup.hidden = false;
      popup.scrollTop = 0;
      input.setAttribute("aria-expanded","true");
    }
    function choose(i) {
      if (!matches[i]) return;
      input.value = matches[i];
      input.dispatchEvent(new Event("input", {bubbles:true}));
      close();
      input.focus();
    }
    function move(i) {
      if (active >= 0) popup.children[active]?.setAttribute("aria-selected","false");
      active = i;
      const row = popup.children[i];
      row.setAttribute("aria-selected","true");
      input.setAttribute("aria-activedescendant",row.id);
      row.scrollIntoView({block:"nearest"});
    }
    input.addEventListener("input", event => { if (!event.isComposing) render(); });
    input.addEventListener("compositionend", render);
    input.addEventListener("click", () => { if (popup.hidden) render(); });
    input.addEventListener("keydown", event => {
      if (event.isComposing) return;
      if (event.key === "Escape" && !popup.hidden) { event.preventDefault(); close(); }
      if (event.key === "Enter" && !popup.hidden && active >= 0) { event.preventDefault(); choose(active); }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (popup.hidden) render();
        if (popup.hidden) return;
        event.preventDefault();
        const i = event.key === "ArrowDown" ? Math.min(active + 1, matches.length - 1) : active < 0 ? matches.length - 1 : Math.max(0, active - 1);
        move(i);
      }
    });
    const toggle = picker.querySelector(".author-picker-toggle");
    toggle.addEventListener("mousedown", event => event.preventDefault());
    toggle.addEventListener("click", () => { input.focus(); if (popup.hidden) render(); else close(); });
    popup.addEventListener("mousedown", event => { if (event.target.closest("[role=option]")) event.preventDefault(); });
    popup.addEventListener("click", event => {
      const row = event.target.closest("[role=option]");
      if (row) choose(Number(row.dataset.index));
    });
    picker.addEventListener("focusout", event => { if (!picker.contains(event.relatedTarget)) close(); });
  }
  function bindCatalogue() {
    const form = document.getElementById("catalog-filters");
    if (!form) return;
    const toggle = form.querySelector(".catalog-filter-toggle");
    toggle.addEventListener("click", () => {
      filtersExpanded = !filtersExpanded;
      toggle.setAttribute("aria-expanded", String(filtersExpanded));
    });
    syncPeriod(form);
    function editInput(target) {
      if (target.type !== "range") {
        updateFromForm(form);
        return;
      }
      const current = periodValues();
      const {hasYears,positions} = periodSelection(current);
      const {from,to} = form.elements;
      const index = target === from ? Math.min(from.valueAsNumber,to.valueAsNumber) : Math.max(from.valueAsNumber,to.valueAsNumber);
      updateFromForm(form, {...clearPeriod,
        from:hasYears && current.from ? String(datedYears[positions.from]) : "",
        to:hasYears && current.to ? String(datedYears[positions.to]) : "",
        [target.name]:String(datedYears[index])});
    }
    form.querySelector(".period-track")?.addEventListener("pointerdown", event => {
      if (event.button !== 0 || lastYearIndex < 1) return;
      const track = event.currentTarget.getBoundingClientRect();
      const {from,to} = form.elements;
      const index = Math.round(lastYearIndex * Math.max(0, Math.min(1, (event.clientX - track.left) / track.width)));
      const target = index < (from.valueAsNumber + to.valueAsNumber) / 2 ? from : to;
      target.focus();
      target.value = index;
      editInput(target);
    });
    form.addEventListener("input", event => {
      if (event.target.tagName === "INPUT" && !event.isComposing) editInput(event.target);
    });
    form.addEventListener("compositionend", event => editInput(event.target));
    form.addEventListener("click", event => {
      const preset = event.target.closest(".period-preset");
      if (!preset) return;
      const active = preset.getAttribute("aria-pressed") === "true";
      const {from,to} = active ? clearPeriod : preset.dataset;
      updateFromForm(form,{...clearPeriod,from,to,undated:!active && !from ? "1" : ""});
    });
    form.addEventListener("change", event => {
      if (event.target.tagName === "SELECT") {
        const date = event.target.name === "year" ? {...clearPeriod,year:event.target.value} : undefined;
        updateFromForm(form,date);
      }
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      updateFromForm(form);
      document.getElementById("results").scrollIntoView({block:"start"});
    });
    bindAuthorPicker(form);
    window.ArchiveUI.bindKeywordSearch(form, readFilters, () => state.params);
  }
  function detail(bookId) {
    const book = db.getBook(bookId);
    if (!book) return `<div class="wrap inner-page"><h1>${h(t("notFound"))}</h1><p>${h(t("unknownBook"))}</p><a href="${route("catalog")}">${h(t("browse"))}</a></div>`;
    const back = route("catalog", state.params);
    const fact = (label, value) => value ? `<dt>${h(label)}</dt><dd>${value}</dd>` : "";
    const place = (book.place ?? "").replace(/[\[\]{}]/g, "").trim();
    const facetLink = (field, value, label) => `<a href="${h(route("catalog", {view:field, [field]:value}))}">${h(label)}</a>`;
    return `<div class="wrap inner-page detail-page">
      ${breadcrumbs([[t("books"),back],[t("bookRecord")]])}
      <div class="detail-layout">
        <aside class="detail-plate">${bookPlate(book)}<div class="plate-caption">${h(local(book.country))} <span>·</span> ${h(db.displayYear(book))}</div></aside>
        <article class="detail-text">
          <div class="edition-meta"><span>${h(local(book.country))}</span><i></i><span>${h(db.displayYear(book))}</span></div>
          <h1>${h(book.title)}</h1>
          <dl class="facts">
            ${fact(t("authorFull"), book.authors?.length ? book.authors.map(name => facetLink("author", name, name)).join(", ") : h(local(book.authorNote) || t("unknownAuthor")))}
            ${fact(t("year"), facetLink("year", db.yearKey(book.year), db.displayYear(book)))}
            ${fact(t("country"), book.country && facetLink("country", book.country.en, local(book.country)))}
            ${fact(t("language"), db.languages(book).map(lang => facetLink("language", lang.en, local(lang))).join(", "))}
            ${fact(t("script"), h(local(book.script)))}${fact(t("place"), h(place))}${fact(t("publisher"), h(book.publisher))}
          </dl>
          ${copyButton(book, "button wine")}
          <section class="citation-section"><h2>${h(t("description"))}</h2><p>${h(book.bibliography)}</p></section>
          ${book.description ? `<section class="book-note"><h2>${h(t("note"))}</h2><p>${h(local(book.description))}</p></section>` : ""}
          <div class="detail-links">
            <a class="text-link" href="${h(back)}">${h(t("backToResults"))}</a>
            ${db.books.length > 1 ? `<button type="button" class="text-link" data-random-book="${h(book.id)}">${h(t("anotherBook"))}</button>` : ""}
          </div>
        </article>
      </div>
    </div>`;
  }
  window.CatalogueViews = {cataloguePage, bindCatalogue, detail};
})();
