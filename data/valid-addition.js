// Shared by the PHP page and the static catalogue indexer.
window.validAddition = function validAddition(book) {
  const string = value => typeof value === "string";
  const pair = value => value && string(value.ru) && string(value.en);
  if (!book || !string(book.id) || !/^book-[a-z0-9-]+$/i.test(book.id) ||
      !string(book.title) || !book.title.trim()) return false;
  for (const key of ["shortTitle","year","place","publisher","bibliography"]) {
    if (book[key] != null && !string(book[key])) return false;
  }
  for (const key of ["country","language"]) {
    if (book[key] != null && !pair(book[key])) return false;
  }
  for (const key of ["authorNote","description","coverAlt","script"]) {
    if (book[key] != null && !string(book[key]) && !pair(book[key])) return false;
  }
  for (const [key, check] of [["authors",string],["keywords",string],["languages",pair]]) {
    if (book[key] != null && !(Array.isArray(book[key]) && book[key].every(check))) return false;
  }
  const folder = "additions/" + book.id + "/";
  for (const key of ["pdf","cover","scanPreview"]) {
    const value = book[key];
    if (value == null || value === "") continue;
    const filename = key === "pdf" ? /^[\p{L}\p{N}_ -]+\.pdf$/iu : /^[\p{L}\p{N}_ -]+\.(?:png|jpe?g|webp|gif|avif)$/iu;
    if (!string(value) || !value.startsWith(folder) || !filename.test(value.slice(folder.length))) return false;
  }
  if (book.cloudUrl != null && book.cloudUrl !== "") {
    if (!string(book.cloudUrl) || !/^https?:\/\//i.test(book.cloudUrl)) return false;
    try { new URL(book.cloudUrl); } catch { return false; }
  }
  return true;
};
