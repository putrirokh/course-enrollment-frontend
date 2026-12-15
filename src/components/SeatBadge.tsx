// Seat occupancy for one course (Task 14): "3 of 20 seats taken",
// turning red and explicit at full capacity - rule 4 made visible at
// a glance. Text, not color alone (WCAG 1.4.1 "Use of Color"): the
// word "full" carries the meaning; the color only reinforces it.

export function SeatBadge({ taken, capacity }: { taken: number; capacity: number }) {
  const full = taken >= capacity;
  return (
    <span className={full ? "seat-badge seat-badge-full" : "seat-badge"}>
      {taken} of {capacity} seats taken{full ? " - full" : ""}
    </span>
  );
}
