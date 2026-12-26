import { AppProvider, useApp } from './context/AppContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { CervicalScreeningPage } from './pages/CervicalScreeningPage.tsx';
import { ServicesPage } from './pages/ServicesPage.tsx';
import { HowItWorksPage } from './pages/HowItWorksPage.tsx';
import { ForDoctorsPage } from './pages/ForDoctorsPage.tsx';
import { ForNursesPage } from './pages/ForNursesPage.tsx';
import { PartnersPage } from './pages/PartnersPage.tsx';
import { BookScreeningPage } from './pages/BookScreeningPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { PatientPortalPage } from './pages/PatientPortalPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { CerviCareAssistant } from './components/CerviCareAssistant.tsx';

function RouterOutlet() {
  const { path } = useApp();

  if (path === '/admin') {
    return <AdminDashboardPage />;
  }

  let page = <HomePage />;
  switch (path) {
    case '/about':
      page = <AboutPage />;
      break;
    case '/cervical-screening':
      page = <CervicalScreeningPage />;
      break;
    case '/services':
      page = <ServicesPage />;
      break;
    case '/how-it-works':
      page = <HowItWorksPage />;
      break;
    case '/for-doctors':
      page = <ForDoctorsPage />;
      break;
    case '/for-nurses':
      page = <ForNursesPage />;
      break;
    case '/partners':
      page = <PartnersPage />;
      break;
    case '/book':
      page = <BookScreeningPage />;
      break;
    case '/contact':
      page = <ContactPage />;
      break;
    case '/portal':
      page = <PatientPortalPage />;
      break;
    default:
      page = <HomePage />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F9FC]">
      <Navbar />
      <main className="flex-1">{page}</main>
      <Footer />
      <CerviCareAssistant />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <RouterOutlet />
    </AppProvider>
  );
}
