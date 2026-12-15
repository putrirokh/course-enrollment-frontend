// The route table (Task 8).
//
// BrowserRouter keeps the address bar in sync without page reloads -
// that is what makes this a single-page app. Every page route nests
// inside the Layout route, so all pages inherit the header/nav/main/
// footer skeleton and the skip link.
//
// - `index` redirects "/" to the catalog (the app's home).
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

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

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
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/courses" replace />} />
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
    </BrowserRouter>
  );
}

export default App;
