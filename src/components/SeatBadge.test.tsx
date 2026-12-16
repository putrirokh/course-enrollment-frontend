// First automated test (Task 15) - the "smoke test" that proves the
// whole setup works: vitest runs, React renders into jsdom, Testing
// Library queries find things, jest-dom matchers assert on them.
//
// Testing Library's philosophy, applied here: query the way a user
// would. Nobody looks at a component's internal state or CSS classes;
// they READ the text on screen. So we find the badge by its visible
// text and assert what a visitor (or screen reader) would hear.

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SeatBadge } from "./SeatBadge";

describe("SeatBadge", () => {
  it("shows how many seats are taken while seats remain", () => {
    // Render the component into the fake browser.
    render(<SeatBadge taken={3} capacity={20} />);

    // Find it the way a user would: by reading the text.
    // `getByText` throws if nothing matches - so reaching this line
    // means the text is really on the (fake) screen.
    expect(screen.getByText("3 of 20 seats taken")).toBeInTheDocument();

    // `queryByText` returns null instead of throwing, so it is the
    // right tool for asserting something is ABSENT. A course with
    // free seats must not say "full" (WCAG 1.4.1: the word carries
    // the meaning, the color only reinforces it).
    expect(screen.queryByText(/full/i)).not.toBeInTheDocument();
  });

  it('says "full" in words when the last seat is taken', () => {
    render(<SeatBadge taken={20} capacity={20} />);

    expect(
      screen.getByText("20 of 20 seats taken - full"),
    ).toBeInTheDocument();
  });
});
