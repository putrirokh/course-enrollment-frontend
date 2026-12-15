// Page navigation as REAL LINKS (Task 10).
//
// Real hrefs (not buttons) mean the catalog is reachable directly at
// /courses?page=2, the browser's Back button works across pages, and
// any single page can be linked to. The CURRENT page is rendered as
// plain text with aria-current="page" - announced as "current page",
// and unlike a self-link it is not in the tab order at all.
//
// This is the app's SECOND navigation landmark, which is exactly why
// it gets its own aria-label ("Catalog pages") - named landmarks are
// distinguishable, unnamed ones are just "navigation" twice.

import { Link } from "react-router-dom";

interface PaginationProps {
  page: number;
  pageCount: number;
  /** Builds the href for a page; page 1 usually collapses to the bare path. */
  hrefFor: (page: number) => string;
}

export function Pagination({ page, pageCount, hrefFor }: PaginationProps) {
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);

  return (
    <nav className="pagination" aria-label="Catalog pages">
      {page > 1 ? (
        <Link to={hrefFor(page - 1)}>Previous</Link>
      ) : (
        <span className="pagination-disabled">Previous</span>
      )}

      {pages.map((number) =>
        number === page ? (
          <span key={number} aria-current="page">
            {number}
          </span>
        ) : (
          <Link key={number} to={hrefFor(number)}>
            {number}
          </Link>
        ),
      )}

      {page < pageCount ? (
        <Link to={hrefFor(page + 1)}>Next</Link>
      ) : (
        <span className="pagination-disabled">Next</span>
      )}
    </nav>
  );
}
