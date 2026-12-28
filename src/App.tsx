import { AuthProvider } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { RouterProvider, useRouter } from './context/RouterContext.tsx';
import { ErrorBoundary } from './components/ui/ErrorBoundary.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ExploreResearchPage } from './pages/ExploreResearchPage.tsx';
import { InternshipsPage } from './pages/InternshipsPage.tsx';
import {
  BooksPage,
  HallOfExcellencePage,
  PublicationsPage,
  ResearchersPage,
  ResearchLibraryPage,
} from './pages/EditorialPages.tsx';
import {
  AboutPage,
  AuthAndApplyPage,
  ContactPage,
  VerifyCredentialsPage,
} from './pages/InstitutionalPages.tsx';
import { StaffAuthProvider } from './context/StaffAuthContext.tsx';
import { StaffLoginPage } from './pages/StaffLoginPage.tsx';
import { InternPortalPage } from './pages/portals/InternPortalPage.tsx';
import { ResearcherPortalPage } from './pages/portals/ResearcherPortalPage.tsx';
import { AdminPortalPage } from './pages/portals/AdminPortalPage.tsx';

function AppRoutes() {
  const { pathname } = useRouter();
  const normalized =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;

  switch (normalized) {
    case '/':
      return <HomePage />;
    case '/explore':
      return <ExploreResearchPage />;
    case '/internships':
      return <InternshipsPage />;
    case '/library':
      return <ResearchLibraryPage />;
    case '/publications':
      return <PublicationsPage />;
    case '/books':
      return <BooksPage />;
    case '/researchers':
      return <ResearchersPage />;
    case '/hall-of-excellence':
      return <HallOfExcellencePage />;
    case '/about':
      return <AboutPage />;
    case '/contact':
      return <ContactPage />;
    case '/verify':
      return <VerifyCredentialsPage />;
    case '/auth':
      return <AuthAndApplyPage mode="auth" />;
    case '/apply':
      return <AuthAndApplyPage mode="apply" />;
    case '/register-researcher':
      return <AuthAndApplyPage mode="researcher" />;
    case '/staff/login':
    case '/staff-login':
      return <StaffLoginPage />;
    case '/portal/intern':
      return <InternPortalPage />;
    case '/portal/researcher':
      return <ResearcherPortalPage />;
    case '/portal/admin':
      return <AdminPortalPage />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary scopeLabel="Eerevna Labs Application">
      <ThemeProvider>
        <AuthProvider>
          <StaffAuthProvider>
            <RouterProvider>
              <AppRoutes />
            </RouterProvider>
          </StaffAuthProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
