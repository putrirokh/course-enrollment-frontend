// The route table (Task 8).
//
// Since Task 17, App contains ONLY the routes: the BrowserRouter
// itself lives in main.tsx. Same app in the browser - but tests can
// now render <App /> inside a MemoryRouter (a router with no address
// bar) and axe-check every page without a real browser.
//
// Every page route nests
// inside the Layout route, so all pages inherit the header/nav/main/
// footer skeleton and the skip link.
//
// - `index` renders the catalog directly at "/" - the app's home.
//   It used to be a redirect to /courses, but Task 22's route-change
//   focus (see Layout) moves focus on every pathname change after
//   first render, and a redirect fires exactly then: a fresh visit
//   to "/" would have had focus silently moved on first load,
//   breaking "first Tab press = skip link". Rendering the catalog
//   AT "/" needs no navigation at all, so nothing moves.
// - "courses/:id" is a DYNAMIC route: the ":id" part becomes a value
//   pages can read with useParams().
// - "admin/courses" is wrapped in RequireAdmin: guests and students
//   are redirected to /login before the page renders.
// - "*" catches every unknown address - a real 404 page beats the
//   browser's default.
//
// The DevAuthPanel stays a dev-only sibling of the routes (see Task
// 7); import.meta.env.DEV is false in production builds, so the
// panel and this import are tree-shaken out of real bundles.

import { Route, Routes } from "react-router-dom";

import { DevAuthPanel } from "./components/DevAuthPanel";
import { Layout } from "./components/Layout";
import { RequireAdmin } from "./components/RequireAdmin";
import { AdminCourses } from "./pages/AdminCourses";
import { CourseCatalog } from "./pages/CourseCatalog";
import { CourseDetail } from "./pages/CourseDetail";
import { CreateProfilePage } from "./pages/CreateProfilePage";
import { LoginPage } from "./pages/LoginPage";
import { MyEnrollments } from "./pages/MyEnrollments";
import { NotFound } from "./pages/NotFound";

function App() {
  return (
    <>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<CourseCatalog />} />
          <Route path="courses" element={<CourseCatalog />} />
          <Route path="courses/:id" element={<CourseDetail />} />
          <Route path="my-enrollments" element={<MyEnrollments />} />
          <Route path="profile" element={<CreateProfilePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route
            path="admin/courses"
            element={
              <RequireAdmin>
                <AdminCourses />
              </RequireAdmin>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      {import.meta.env.DEV ? <DevAuthPanel /> : null}
    </>
  );
}

export default App;
