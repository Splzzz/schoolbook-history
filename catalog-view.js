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
  const list = field => db.options(field, state.lang, t("unknownAuthor"));
  const readView = () => {
    const value = state.params.get("view");
    return value === "advanced" || Object.hasOwn(facets, value) ? value : "country";
  };
  const readFilters = () => Object.fromEntries(["q", ...Object.keys(facets), "from", "to", "undated"].map(key => [key, state.params.get(key) || ""]));
  const clearPeriod = {year:"", from:"", to:"", undated:""};
  const catalogueYears = db.books.map(book => db.yearNumber(book.year));
  const datedYears = [...new Set(catalogueYears.filter(Number.isFinite))].sort((a,b) => a-b);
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
    return [...Object.entries(facets).map(([id, [label]]) => [id, label]), ["advanced", "advancedShort"]].map(([id, label]) =>
      `<a class="view-tab${view === id ? " current" : ""}" ${view === id ? 'aria-current="page"' : ""} href="${catalogUrl({view:id})}">${id === "advanced" ? icon("sliders", 17) : ""}${h(t(label))}</a>`).join("");
  }
  function selectOptions(field) {
    const selected = state.params.get(field);
    return `<option value="">${h(t(facets[field][2]))}</option>${list(field).map(({key, label}) =>
      `<option value="${h(key)}"${selected === key ? " selected" : ""}>${h(label)}</option>`).join("")}`;
  }
  function selectField(field, full = false) {
    return `<label class="field"><span>${h(t(full ? "fullList" : field))}</span><span class="select-wrap"><select name="${field}">${selectOptions(field)}</select>${icon("down", 16)}</span></label>`;
  }
  function authorField() {
    const current = state.params.get("author") || "";
    return `<label class="field"><span>${h(t("authorFull"))}</span><input type="text" name="author" list="catalogue-authors" autocomplete="off" value="${h(current === db.unknownAuthor ? t("unknownAuthor") : current)}" placeholder="${h(t("authorPlaceholder"))}"></label><datalist id="catalogue-authors">${list("author").map(item => `<option value="${h(item.label)}"></option>`).join("")}</datalist>`;
  }
  function periodValues() {
    const {year, from, to, undated} = readFilters();
    const exact = db.yearNumber(year);
    if (year && !from && !to && Number.isFinite(exact)) return {from:String(exact),to:String(exact),undated:false};
    return {from,to,undated:undated === "1" || Boolean(year && !Number.isFinite(exact))};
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
    if (catalogueYears.some(year => !Number.isFinite(year))) {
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
    const selected = state.params.get(field) || "";
    const hasPeriod = field === "year" && ["from","to","undated"].some(key => state.params.has(key));
    const pill = (key, label, count) => {
      const active = key === selected && !hasPeriod;
      const changes = field === "year" ? {...clearPeriod, year:key} : {[field]:key};
      return `<a class="facet-pill${active ? " selected" : ""}" ${active ? 'aria-current="true"' : ""} href="${catalogUrl(changes)}">${h(label)}${count === undefined ? "" : `<span>${count}</span>`}</a>`;
    };
    return `<div class="facet-pills">${pill("", t(facets[field][2]))}${values.slice(0, 12).map(item => pill(item.key, item.label, item.count)).join("")}</div>${values.length > 12 ? selectField(field, true) : ""}`;
  }
  function searchInput() {
    return `<div class="query-box">${window.ArchiveUI.keywordInput(state.params.get("q"))}<button type="submit" class="button wine">${h(t("find"))}</button></div>`;
  }
  function annotatedFilter(field, value) {
    if (field === "q") return `«${value}»`;
    const entry = list(field).find(item => item.key === value);
    return entry?.label || value;
  }
  function filtersSummary() {
    const {from,to,undated,...fields} = readFilters();
    const applied = Object.entries(fields).filter(([, value]) => value)
      .map(([field,value]) => [annotatedFilter(field,value),{[field]:""}]);
    if (from || to) {
      const label = from && to ? (from === to ? from : `${from}–${to}`) : from ? `${t("fromYear")} ${from}` : `${t("toYear")} ${to}`;
      applied.push([label,clearPeriod]);
    }
    if (undated === "1") applied.push([t("undated"),clearPeriod]);
    if (!applied.length) return "";
    return `<div class="active-filters">${applied.map(([label,changes]) => {
      return `<a href="${catalogUrl(changes)}" class="filter-chip" aria-label="${h(t("remove") + " · " + label)}">${h(label)}${icon("x", 13)}</a>`;
    }).join("")}<a class="reset" href="${h(route("catalog", {view:readView()}))}">${h(t("reset"))}</a></div>`;
  }
  function resultCard(book) {
    const details = route(`book/${encodeURIComponent(book.id)}`, state.params);
    const metadata = [book.authors?.join(", "), db.languages(book).map(local).join(", ")].filter(Boolean);
    return `<article class="result-card" data-record="${h(book.id)}">
      ${book.cover ? `<a href="${h(details)}" class="result-image" tabindex="-1" aria-hidden="true">${image(book.cover, "", 'loading="lazy"')}</a>` : ""}
      <div class="result-body">
        <div class="edition-meta"><span>${h(local(book.country))}</span><i></i><span>${h(book.year)}</span></div>
        <h3><a href="${h(details)}">${h(book.title)}</a></h3>
        ${metadata.length ? `<div class="book-byline">${h(metadata.join(" · "))}</div>` : ""}
        <p class="citation">${h(book.bibliography)}</p>
        <div class="record-actions"><a class="text-link" href="${h(details)}">${h(t("bookRecord"))}</a>${copyButton(book, "material-link")}</div>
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
      <nav class="view-tabs" id="view-tabs" aria-label="${h(t("views"))}">${viewTabs(view)}</nav>
      <form id="catalog-filters" class="filter-panel${advance ? " archive-search" : ""}" role="search">
        ${advance ? `${searchInput()}<div class="field-grid advanced-fields">${selectField("country")}${authorField()}${selectField("language")}</div>${periodField()}` :
          `<fieldset><legend>${h(t(facets[view][1]))}</legend>${view === "author" ? `<div class="author-field">${authorField()}</div>` : ""}
          <div id="facet-options">${facetOptions(view)}</div></fieldset>${searchInput()}`}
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
  function bindCatalogue() {
    const form = document.getElementById("catalog-filters");
    if (!form) return;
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
    window.ArchiveUI.bindKeywordSearch(form, readFilters, () => state.params);
  }
  function detail(bookId) {
    const book = db.books.find(item => item.id === bookId);
    if (!book) return `<div class="wrap inner-page"><h1>${h(t("notFound"))}</h1><p>${h(t("unknownBook"))}</p><a href="${route("catalog")}">${h(t("browse"))}</a></div>`;
    const back = route("catalog", state.params);
    const fact = (label, value) => value ? `<dt>${h(label)}</dt><dd>${value}</dd>` : "";
    const facetLink = (field, value, label) => `<a href="${h(route("catalog", {view:field, [field]:value}))}">${h(label)}</a>`;
    return `<div class="wrap inner-page detail-page">
      ${breadcrumbs([[t("books"),back],[t("bookRecord")]])}
      <div class="detail-layout">
        <aside class="detail-plate">${book.cover ? image(book.cover, local(book.coverAlt) || book.title) : icon("book", 72)}<div class="plate-caption">${h(local(book.country))} <span>·</span> ${h(book.year)}</div></aside>
        <article class="detail-text">
          <div class="edition-meta"><span>${h(local(book.country))}</span><i></i><span>${h(book.year)}</span></div>
          <h1>${h(book.title)}</h1>
          <dl class="facts">
            ${fact(t("authorFull"), book.authors?.length ? book.authors.map(name => facetLink("author", name, name)).join(", ") : h(local(book.authorNote) || t("unknownAuthor")))}
            ${fact(t("year"), facetLink("year", book.year, book.year))}
            ${fact(t("country"), book.country && facetLink("country", book.country.en, local(book.country)))}
            ${fact(t("language"), db.languages(book).map(lang => facetLink("language", lang.en, local(lang))).join(", "))}
            ${fact(t("script"), h(local(book.script)))}${fact(t("place"), h(book.place))}${fact(t("publisher"), h(book.publisher))}
          </dl>
          ${copyButton(book, "button wine")}
          <section class="citation-section"><h2>${h(t("description"))}</h2><p>${h(book.bibliography)}</p></section>
          ${book.description ? `<section class="book-note"><h2>${h(t("note"))}</h2><p>${h(local(book.description))}</p></section>` : ""}
          <a class="text-link" href="${h(back)}">${h(t("backToResults"))}</a>
        </article>
      </div>
    </div>`;
  }
  window.CatalogueViews = {cataloguePage, bindCatalogue, detail};
})();
