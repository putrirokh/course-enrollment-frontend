// The 404 page - rendered for any address no route matches. A real,
// styled, helpful 404 beats the browser's default; it offers the way
// back instead of a dead end.

import { Link } from "react-router-dom";

import { usePageTitle } from "../hooks/usePageTitle";

export function NotFound() {
  usePageTitle("Page not found");
  return (
    <section>
      <h1>Page not found</h1>
      <p>
        The address you followed does not exist.{" "}
        <Link to="/courses">Back to the courses</Link>.
      </p>
    </section>
  );
}
