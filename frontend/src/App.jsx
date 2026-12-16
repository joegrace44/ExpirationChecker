import { Container } from 'react-bootstrap';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { ApiProvider } from './api/ApiContext';
import { AuthProvider } from './auth/AuthContext';
import AppFooter from './components/AppFooter';
import AppNavbar from './components/AppNavbar';
import ProtectedRoute from './components/ProtectedRoute';
import ConfirmPage from './pages/ConfirmPage';
import DashboardPage from './pages/DashboardPage';
import ItemEditorPage from './pages/ItemEditorPage';
import ItemsPage from './pages/ItemsPage';
import NotFoundPage from './pages/NotFoundPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';

// routes for the app. everything except sign-in pages needs a signed-in user
export function AppRoutes() {
  const protect = (page) => <ProtectedRoute>{page}</ProtectedRoute>;
  return (
    <div className="d-flex flex-column min-vh-100">
      <AppNavbar />
      <main className="py-4 flex-grow-1">
        <Container>
          <Routes>
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/sign-up" element={<SignUpPage />} />
            <Route path="/confirm" element={<ConfirmPage />} />
            <Route path="/" element={protect(<DashboardPage />)} />
            <Route path="/items" element={protect(<ItemsPage />)} />
            <Route path="/items/new" element={protect(<ItemEditorPage />)} />
            <Route path="/items/:id/edit" element={protect(<ItemEditorPage />)} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Container>
      </main>
      <AppFooter />
    </div>
  );
}

// HashRouter keeps routes after the # (e.g. /#/items), so S3 and CloudFront
// only ever serve index.html and no server-side rewrite rules are needed
export default function App() {
  return (
    <AuthProvider>
      <ApiProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </ApiProvider>
    </AuthProvider>
  );
}
