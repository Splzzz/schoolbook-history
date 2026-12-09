{
  const ids = new Set(window.BOOKS.map(book => book.id));
  for (const book of JSON.parse(document.getElementById("uploaded-books").textContent)) {
    if (window.validAddition(book) && !ids.has(book.id)) {
      window.BOOKS.push(book);
      ids.add(book.id);
    }
  }
}
