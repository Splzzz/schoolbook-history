// All catalogue views and their options are derived from the same records.
(() => {
  const records = window.BOOKS.map(book => ({
    ...book,
    authors: (book.authors || []).map(name => name.replace(/[\[\]{}]/g, "").trim()).filter(Boolean)
  }));
  const byId = new Map(records.map(book => [book.id, book]));
  const editions = new Map();
  for (const book of records) {
    const edition = byId.get(book.editionOf);
    if (edition && edition !== book && !edition.editionOf) editions.set(book.id, edition);
  }
  const books = records.filter(book => !editions.has(book.id));
  function getBook(id) {
    const copy = byId.get(id);
    const edition = editions.get(id);
    if (!edition) return copy;
    return {
      ...edition,
      pdf: copy.pdf,
      cloudUrl: copy.cloudUrl,
      cover: copy.cover,
      coverAlt: copy.coverAlt,
      scanPreview: copy.scanPreview,
      previewPage: copy.previewPage
    };
  }
  const unknownAuthor = "@unknown";
  const booksByAuthor = new Map();
  for (const book of books) {
    for (const author of book.authors.length ? book.authors : [unknownAuthor]) {
      if (!booksByAuthor.has(author)) booksByAuthor.set(author, new Set());
      booksByAuthor.get(author).add(book);
    }
  }
  const languages = book => book.languages?.length ? book.languages : [book.language].filter(Boolean);
  function parseYear(value) {
    const text = String(value ?? "").trim();
    const decade = text.match(/^\[?(\d{3})\s*[-–—]\s*\?\]?$/);
    if (decade) {
      const start = Number(decade[1]) * 10;
      return {key:`${start}–${start + 9}`, start, end:start + 9};
    }
    const range = text.match(/^\[?(\d{4})\s*[-–—]\s*(\d{4})\]?$/);
    if (range && Number(range[1]) <= Number(range[2])) {
      return {key:`${range[1]}–${range[2]}`, start:Number(range[1]), end:Number(range[2])};
    }
    const year = text.match(/\b\d{4}\b/)?.[0];
    return year ? {key:year, start:Number(year), end:Number(year)} : {key:text, start:Infinity, end:Infinity};
  }
  const yearKey = value => parseYear(value).key;
  const yearNumber = value => parseYear(value).start;
  const overlaps = (date, from, to) => Number.isFinite(date.start) && date.start <= to && date.end >= from;
  const dates = new Map(books.map(book => [book, parseYear(book.year)]));
  const datedYears = [...new Set([...dates.values()].flatMap(({start, end}) =>
    Number.isFinite(start) ? Array.from({length:end - start + 1}, (_, offset) => start + offset) : []
  ))].sort((a, b) => a - b);
  const clean = text => String(text ?? "").toLocaleLowerCase().normalize("NFD")
    .replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const strings = value => {
    if (value == null) return [];
    if (typeof value === "object") return Object.values(value).flatMap(strings);
    return [String(value)];
  };
  const index = new Map(books.map(book => {
    const metadata = [book.title, book.shortTitle, book.authors, book.authorNote, book.year,
      book.country, languages(book), book.place, book.publisher, book.bibliography,
      book.description, book.keywords, book.script];
    const names = [book.title, book.shortTitle, book.authors, book.year, book.country, languages(book)];
    return [book.id, {text:clean(strings(metadata).join(" ")), words:new Set(clean(strings(names).join(" ")).split(" "))}];
  }));
  function authorFilter(author) {
    if (!author) return () => true;
    const taggedBooks = booksByAuthor.get(author);
    if (taggedBooks || author === unknownAuthor) return book => taggedBooks?.has(book) ?? false;
    const query = clean(author).split(" ");
    return book => book.authors.some(name => query.every(part => clean(name).includes(part)));
  }
  function results(filters) {
    const terms = clean(filters.q).split(" ").filter(Boolean);
    const hasRange = Boolean(filters.from || filters.to);
    const from = filters.from ? Number(filters.from) : -Infinity;
    const to = filters.to ? Number(filters.to) : Infinity;
    const selected = parseYear(filters.year);
    const matchesAuthor = authorFilter(filters.author);
    const matchesDate = date => {
      if (selected.key && selected.key !== date.key && !overlaps(date, selected.start, selected.end)) return false;
      if (filters.undated === "1") return !Number.isFinite(date.start) && !hasRange;
      return !hasRange || overlaps(date, from, to);
    };
    return books.filter(book =>
      (!filters.country || book.country?.en === filters.country) &&
      matchesDate(dates.get(book)) &&
      (!filters.language || languages(book).some(item => item.en === filters.language)) &&
      matchesAuthor(book) &&
      terms.every(term => index.get(book.id).text.includes(term))
    );
  }
  function suggestions(query, filters = {}) {
    const terms = [...new Set(clean(query).split(" ").filter(Boolean))];
    if (!terms.length) return [];
    return results({...filters, q:""}).map(book => {
      const {text, words} = index.get(book.id);
      return {
        book,
        matched: terms.filter(term => text.includes(term)).length,
        exact: terms.filter(term => words.has(term)).length
      };
    }).filter(entry => entry.matched)
      .sort((a, b) => b.matched - a.matched || b.exact - a.exact)
      .slice(0, 3)
      .map(entry => entry.book);
  }
  function displayYear(book) {
    let year = String(book.year ?? "");
    if (/^\d{4}$/.test(year)) {
      const source = String(book.bibliography ?? "");
      year = source.match(new RegExp("\\[\\s*" + year + "\\s*\\?\\s*\\]")) ? year + "?" : year;
    }
    return year.replace(/[\[\]]/g, "").trim();
  }
  function options(field, lang, unknownLabel) {
    if (field === "author") {
      return [...booksByAuthor].map(([key, books]) => ({
        key, label:key === unknownAuthor ? unknownLabel : key, count:books.size
      })).sort((a, b) => Number(a.key === unknownAuthor) - Number(b.key === unknownAuthor) ||
        a.label.localeCompare(b.label, lang));
    }
    const entries = new Map();
    for (const book of books) {
      let values;
      if (field === "country") values = [book.country].filter(Boolean);
      if (field === "language") values = languages(book);
      if (field === "year") values = [dates.get(book).key];
      const seen = new Set();
      for (const value of values || []) {
        const key = typeof value === "object" ? value.en : value;
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const label = value[lang] || key;
        if (!entries.has(key)) entries.set(key, {key, label, count: 0});
        entries.get(key).count++;
      }
    }
    if (field === "year") {
      const datedEntries = [...entries.values()].map(entry => ({...parseYear(entry.key), count:entry.count}));
      for (const date of datedEntries) {
        if (!Number.isFinite(date.start)) continue;
        entries.get(date.key).count = datedEntries.reduce((count, other) =>
          count + (overlaps(other, date.start, date.end) ? other.count : 0), 0);
      }
    }
    return [...entries.values()].sort((a, b) => {
      if (field === "country") {
        const russiaFirst = Number(b.key === "Russia") - Number(a.key === "Russia");
        return russiaFirst || b.count - a.count || a.label.localeCompare(b.label, lang);
      }
      if (field === "year") return yearNumber(a.key) - yearNumber(b.key) || a.label.localeCompare(b.label, lang);
      return a.label.localeCompare(b.label, lang);
    });
  }
  function displayPreview(book, preferScan = false) {
    const reviewed = window.PREVIEW_REVIEW;
    if (reviewed && Object.hasOwn(reviewed, book.id)) return reviewed[book.id];
    const path = preferScan ? (book.scanPreview || book.cover) : book.cover;
    return path ? {path} : null;
  }
  window.Catalogue = {books, getBook, languages, results, suggestions, options, unknownAuthor, parseYear, yearKey, yearNumber, datedYears, displayYear, displayPreview};
})();
