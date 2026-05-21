-- FTS5 virtual table for books with Vietnamese diacritic folding.
-- Idempotent: safe to run multiple times.
--
-- Indexed fields: title, author, description, publisher, shelf
-- Note: unicode61 with remove_diacritics=2 folds combining marks (sắc/huyền/...)
-- but does NOT fold "đ" (U+0111) — it's a separate codepoint, not d + diacritic.
-- We REPLACE đ/Đ → d before indexing so queries can use plain "d".
-- The buildMatch() helper applies the same replacement to user input.

DROP TRIGGER IF EXISTS books_au;
DROP TRIGGER IF EXISTS books_ad;
DROP TRIGGER IF EXISTS books_ai;
DROP TABLE IF EXISTS books_fts;

CREATE VIRTUAL TABLE books_fts USING fts5(
  book_id UNINDEXED,
  title,
  author,
  description,
  publisher,
  shelf,
  tokenize="unicode61 remove_diacritics 2 tokenchars '-'"
);

CREATE TRIGGER books_ai AFTER INSERT ON books BEGIN
  INSERT INTO books_fts(rowid, book_id, title, author, description, publisher, shelf)
  VALUES (
    new.rowid,
    new.id,
    REPLACE(REPLACE(new.title, 'đ', 'd'), 'Đ', 'd'),
    REPLACE(REPLACE(new.author, 'đ', 'd'), 'Đ', 'd'),
    REPLACE(REPLACE(coalesce(new.description, ''), 'đ', 'd'), 'Đ', 'd'),
    REPLACE(REPLACE(coalesce(new.publisher, ''), 'đ', 'd'), 'Đ', 'd'),
    REPLACE(REPLACE(coalesce(new.shelf, ''), 'đ', 'd'), 'Đ', 'd')
  );
END;

CREATE TRIGGER books_ad AFTER DELETE ON books BEGIN
  DELETE FROM books_fts WHERE rowid = old.rowid;
END;

CREATE TRIGGER books_au AFTER UPDATE ON books BEGIN
  DELETE FROM books_fts WHERE rowid = old.rowid;
  INSERT INTO books_fts(rowid, book_id, title, author, description, publisher, shelf)
  VALUES (
    new.rowid,
    new.id,
    REPLACE(REPLACE(new.title, 'đ', 'd'), 'Đ', 'd'),
    REPLACE(REPLACE(new.author, 'đ', 'd'), 'Đ', 'd'),
    REPLACE(REPLACE(coalesce(new.description, ''), 'đ', 'd'), 'Đ', 'd'),
    REPLACE(REPLACE(coalesce(new.publisher, ''), 'đ', 'd'), 'Đ', 'd'),
    REPLACE(REPLACE(coalesce(new.shelf, ''), 'đ', 'd'), 'Đ', 'd')
  );
END;

INSERT INTO books_fts(rowid, book_id, title, author, description, publisher, shelf)
SELECT
  rowid,
  id,
  REPLACE(REPLACE(title, 'đ', 'd'), 'Đ', 'd'),
  REPLACE(REPLACE(author, 'đ', 'd'), 'Đ', 'd'),
  REPLACE(REPLACE(coalesce(description, ''), 'đ', 'd'), 'Đ', 'd'),
  REPLACE(REPLACE(coalesce(publisher, ''), 'đ', 'd'), 'Đ', 'd'),
  REPLACE(REPLACE(coalesce(shelf, ''), 'đ', 'd'), 'Đ', 'd')
FROM books;
