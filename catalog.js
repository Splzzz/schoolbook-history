// All catalogue views and their options are derived from the same records.
(() => {
  const books = window.BOOKS;
  const unknownAuthor = "@unknown";
  const languages = book => book.languages?.length ? book.languages : [book.language].filter(Boolean);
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
  function matchesAuthor(book, author) {
    if (!author) return true;
    if (author === unknownAuthor) return !book.authors?.length;
    const query = clean(author).split(" ");
    return (book.authors || []).some(name => query.every(part => clean(name).includes(part)));
  }
  function results(filters) {
    const terms = clean(filters.q).split(" ").filter(Boolean);
    const hasRange = Boolean(filters.from || filters.to);
    const from = filters.from ? Number(filters.from) : -Infinity;
    const to = filters.to ? Number(filters.to) : Infinity;
    const matchesPeriod = book => {
      const year = yearNumber(book.year);
      if (filters.undated === "1") return !Number.isFinite(year) && !hasRange;
      return !hasRange || (Number.isFinite(year) && year >= from && year <= to);
    };
    return books.filter(book =>
      (!filters.country || book.country?.en === filters.country) &&
      (!filters.year || String(book.year) === filters.year) &&
      matchesPeriod(book) &&
      (!filters.language || languages(book).some(item => item.en === filters.language)) &&
      matchesAuthor(book, filters.author) &&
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
  const yearNumber = year => Number(String(year).match(/\d{3,4}/)?.[0] ?? Infinity);
  function options(field, lang, unknownLabel) {
    const entries = new Map();
    for (const book of books) {
      let values;
      if (field === "country") values = [book.country].filter(Boolean);
      if (field === "language") values = languages(book);
      if (field === "year") values = [String(book.year ?? "")].filter(Boolean);
      if (field === "author") values = book.authors?.length ? book.authors : [unknownAuthor];
      const seen = new Set();
      for (const value of values || []) {
        const key = typeof value === "object" ? value.en : value;
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const label = key === unknownAuthor ? unknownLabel : (value[lang] || key);
        if (!entries.has(key)) entries.set(key, {key, label, count: 0});
        entries.get(key).count++;
      }
    }
    return [...entries.values()].sort((a, b) => {
      if (field === "year") return yearNumber(a.key) - yearNumber(b.key) || a.label.localeCompare(b.label, lang);
      if (a.key === unknownAuthor) return 1;
      if (b.key === unknownAuthor) return -1;
      return a.label.localeCompare(b.label, lang);
    });
  }
  window.Catalogue = {books, languages, results, suggestions, options, unknownAuthor, yearNumber};
})();
