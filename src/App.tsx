import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Suspense, lazy } from "react";
import { Loader2 } from "lucide-react";
import Login from "./pages/auth/Login";
import SignUp from "./pages/auth/SignUp";
import ForgotPassword from "./pages/auth/ForgotPassword";
import UpdatePassword from "./pages/auth/UpdatePassword";
import NotFound from "./pages/NotFound";
import Home from "./pages/Home";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { WelcomeDialog } from "./components/student/WelcomeDialog";

// Route-level code splitting: heavy pages (chat/lesson engine, dashboards that
// pull recharts/xlsx/jspdf/html2canvas) are lazy-loaded so they stay out of the
// initial bundle served to public and auth pages. Improves LCP/INP on entry.
const Index = lazy(() => import("./pages/Index"));
const DemoSignUp = lazy(() => import("./pages/auth/DemoSignUp"));
const CompleteProfile = lazy(() => import("./pages/auth/CompleteProfile"));
const Profile = lazy(() => import("./pages/Profile"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const TeacherDashboard = lazy(() => import("./pages/teacher/TeacherDashboard"));
const Demo = lazy(() => import("./pages/Demo"));
const BlogIndex = lazy(() => import("./pages/blog/BlogIndex"));
const BlogPost = lazy(() => import("./pages/blog/BlogPost"));
const CmsBlogIndex = lazy(() => import("./pages/blog/CmsBlogIndex"));
const CmsBlogPost = lazy(() => import("./pages/blog/CmsBlogPost"));
const Author = lazy(() => import("./pages/Author"));
const Contact = lazy(() => import("./pages/Contact"));

const queryClient = new QueryClient();

/**
 * Full-screen loading fallback shown while a lazily-loaded route chunk is
 * fetched.
 *
 * @returns A centered spinner element.
 */
const RouteFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-background">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

/**
 * Root route (`/`) controller. Serves the public, indexable product homepage to
 * logged-out visitors and crawlers (no login/dashboard redirect), while
 * authenticated users get the existing app behavior via {@link ProtectedRoute}
 * (student lesson home, or role-based redirect).
 *
 * Logged-out visitors (and crawlers) render {@link Home} immediately — including
 * during the initial auth-loading tick — so the client output matches the
 * prerendered homepage HTML and there is no login/dashboard redirect or loader
 * flash. Authenticated users briefly pass through Home before their session
 * resolves, then land in the app via {@link ProtectedRoute}.
 *
 * @returns The homepage or the authenticated application entry.
 */
const RootRoute = () => {
  const { session } = useAuth();
  if (!session) return <Home />;
  return (
    <ProtectedRoute>
      <Index />
    </ProtectedRoute>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <WelcomeDialog />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<RootRoute />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/update-password" element={<UpdatePassword />} />
              <Route path="/demo" element={<Demo />} />
              <Route path="/demo/signup" element={<DemoSignUp />} />

              {/* Public, indexable marketing pages */}
              <Route path="/blog" element={<BlogIndex />} />
              <Route path="/blog/:slug" element={<BlogPost />} />

              {/* Sanity CMS-backed blog (content managed in the standalone Studio) */}
              <Route path="/blog-cms" element={<CmsBlogIndex />} />
              <Route path="/blog-cms/:slug" element={<CmsBlogPost />} />
              <Route path="/author" element={<Author />} />
              <Route path="/contact" element={<Contact />} />
              <Route
                path="/complete-profile"
                element={
                  <ProtectedRoute>
                    <CompleteProfile />
                  </ProtectedRoute>
                }
              />

              {/* Student Dashboard */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />

              {/* Organization Admin Dashboard */}
              <Route
                path="/admin-dashboard"
                element={
                  <ProtectedRoute>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Teacher Dashboard */}
              <Route
                path="/teacher-dashboard"
                element={
                  <ProtectedRoute>
                    <TeacherDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
