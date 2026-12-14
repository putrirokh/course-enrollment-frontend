// Temporary placeholder page.
// Task 8 replaces this with the router and the semantic Layout
// (header / nav / main / footer + skip link), so every page inherits
// the accessibility skeleton from day one.
//
// The DevAuthPanel is a dev-only test affordance for Task 7's auth
// context: import.meta.env.DEV is false in production builds, so the
// panel (and this import) are tree-shaken out of real bundles.

import { DevAuthPanel } from "./components/DevAuthPanel";

function App() {
  return (
    <>
      <main id="main">
        <h1>Course Enrollment</h1>
        <p>The app shell will be built in the next tasks.</p>
      </main>
      {import.meta.env.DEV ? <DevAuthPanel /> : null}
    </>
  );
}

export default App;
