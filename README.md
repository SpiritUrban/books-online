# 📚 Books Online — NASTAVNIK series & more

**Personal online library of Vitalik’s books.**  
A place where my works are collected and published for open online reading:  
the **“NASTAVNIK”** series, essays, practices, philosophy, and more.

---

## 🌐 Live site
👉 [https://spiriturban.github.io/books-online/](https://spiriturban.github.io/books-online/)

---

## ✨ Features
- 📖 **Catalog of books** — covers, tags, search & filter.  
- 📝 **Landing pages** — book description, hero images, TOC.  
- 📚 **Reading mode** — page by page, with navigation & progress bar.  
- 🎨 **Dark / light themes** + adjustable font size.  
- 💾 **Local progress saving** (continue where you stopped).  
- 📤 **Extras** — links to PDF/EPUB and Telegram updates.

---

## 📂 Repository structure

```

/ (root)
index.html                → catalog of books
/assets/                  → shared CSS, JS, images
/data/books.json          → book registry
/books/
/nastavnik-11/
index.html            → landing page of the book
book.json             → metadata of the book
/pages/               → HTML pages of the book
/img/                 → illustrations, cover, hero
/extras/              → PDF, EPUB, etc.

````

## «ПЕРЕХІД»

Редагуйте рукопис у [raw/perekhid](raw/perekhid/00-зміст.md). Після завершення розділу зніміть позначку «Заплановано» в його змісті та готових статтях. Зберігайте порядок файлів, оскільки читалка запам’ятовує номер сторінки.

Після встановлення залежностей через `npm ci` виконайте:

```sh
npm run build:perekhid
npm run check:perekhid
```

Генератор оновлює HTML, `book.json` і запис у `data/books.json`. Додайте ці зміни до Git разом із рукописом. Для перегляду запустіть `npm run dev` і відкрийте `/books/perekhid/`. На GitHub Pages книга працює зі статичних файлів.
