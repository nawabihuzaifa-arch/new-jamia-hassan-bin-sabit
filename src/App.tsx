import React, { useState } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Hero } from './components/public/Hero';
import { LiveHalaqahSection } from './components/public/LiveHalaqahSection';
import { CoursesSection } from './components/public/CoursesSection';
import { PublicTimetable } from './components/public/PublicTimetable';
import { InstitutionalModulesSection } from './components/public/InstitutionalModulesSection';
import { AdmissionModal } from './components/public/AdmissionModal';
import { ZakatImdadModal } from './components/public/ZakatImdadModal';
import { AuthModal } from './components/auth/AuthModal';
import { DashboardView } from './components/dashboards/DashboardView';
import { ClassesDirectoryView } from './components/public/ClassesDirectoryView';
import { AttendancePortalView } from './components/public/AttendancePortalView';
import { PublicProgramsAndGalleryView } from './components/public/PublicProgramsAndGalleryView';
import { FeesAndDonationsPortalView } from './components/public/FeesAndDonationsPortalView';
import { BooksAndSyllabusView } from './components/public/BooksAndSyllabusView';
import { FreeLessonsView } from './components/public/FreeLessonsView';
import { SidebarNavigation } from './components/SidebarNavigation';
import { AdvertisementBanner } from './components/public/AdvertisementBanner';
import { StudentsDirectoryView } from './components/directory/StudentsDirectoryView';
import { TeachersDirectoryView } from './components/directory/TeachersDirectoryView';
import { PresidentAdvertisementTab } from './components/dashboards/PresidentAdvertisementTab';
import { PrayerTimesView } from './components/public/PrayerTimesView';

const MainContent: React.FC = () => {
  const { language } = useLanguage();
  const { role } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isAdmissionOpen, setIsAdmissionOpen] = useState<boolean>(false);
  const [selectedCourseForAdmission, setSelectedCourseForAdmission] = useState<string>('diniyat');
  const [isZakatOpen, setIsZakatOpen] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);

  const handleOpenAdmissionForCourse = (courseId: string) => {
    setSelectedCourseForAdmission(courseId);
    setIsAdmissionOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 overflow-x-clip selection:bg-emerald-600 selection:text-white">
      {/* Top Banner Advertisement (Automated & Scheduled) */}
      <AdvertisementBanner 
        placement="top_banner" 
        language={language} 
        onNavigate={(tab) => setCurrentTab(tab)} 
      />

      {/* Navigation Bar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        onOpenAdmission={() => {
          setSelectedCourseForAdmission('diniyat');
          setIsAdmissionOpen(true);
        }}
        onOpenZakat={() => setIsZakatOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenSidebar={() => setIsSidebarOpen(true)}
      />

      {/* Main Page Routing */}
      <main className="flex-1">
        {currentTab === 'home' && (
          <>
            <Hero
              onOpenAdmission={() => {
                setSelectedCourseForAdmission('diniyat');
                setIsAdmissionOpen(true);
              }}
              onExploreCourses={() => setCurrentTab('courses')}
              onGoToLiveHalaqah={() => setCurrentTab('live_halaqah')}
              onNavigate={(tab) => setCurrentTab(tab)}
            />
            <LiveHalaqahSection onOpenAuth={() => setIsAuthOpen(true)} />
            <CoursesSection 
              onSelectCourseForAdmission={handleOpenAdmissionForCourse} 
              onNavigate={(tab) => setCurrentTab(tab)}
            />
            <AdvertisementBanner
              placement="notice_bar"
              language={language}
              onNavigate={(tab) => setCurrentTab(tab)}
            />
            <PublicTimetable />
            <InstitutionalModulesSection
              onOpenAdmission={() => {
                setSelectedCourseForAdmission('diniyat');
                setIsAdmissionOpen(true);
              }}
              onOpenZakat={() => setIsZakatOpen(true)}
            />
          </>
        )}

        {currentTab === 'courses' && (
          <div className="py-6">
            <CoursesSection 
              onSelectCourseForAdmission={handleOpenAdmissionForCourse} 
              onNavigate={(tab) => setCurrentTab(tab)}
            />
          </div>
        )}

        {currentTab === 'classes_directory' && (
          <ClassesDirectoryView
            initialMode="all"
            onSelectCourseForAdmission={handleOpenAdmissionForCourse}
            onNavigateToAttendance={(mode) => setCurrentTab(mode === 'online' ? 'online_attendance' : 'offline_attendance')}
          />
        )}

        {currentTab === 'online_classes' && (
          <ClassesDirectoryView
            initialMode="online"
            onSelectCourseForAdmission={handleOpenAdmissionForCourse}
            onNavigateToAttendance={(mode) => setCurrentTab(mode === 'online' ? 'online_attendance' : 'offline_attendance')}
          />
        )}

        {currentTab === 'offline_classes' && (
          <ClassesDirectoryView
            initialMode="offline"
            onSelectCourseForAdmission={handleOpenAdmissionForCourse}
            onNavigateToAttendance={(mode) => setCurrentTab(mode === 'online' ? 'online_attendance' : 'offline_attendance')}
          />
        )}

        {currentTab === 'online_attendance' && (
          <AttendancePortalView
            initialMode="online"
            onNavigateToClasses={(mode) => setCurrentTab(mode === 'online' ? 'online_classes' : 'offline_classes')}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        )}

        {currentTab === 'offline_attendance' && (
          <AttendancePortalView
            initialMode="offline"
            onNavigateToClasses={(mode) => setCurrentTab(mode === 'online' ? 'online_classes' : 'offline_classes')}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        )}

        {currentTab === 'live_halaqah' && (
          <div className="py-6">
            <LiveHalaqahSection onOpenAuth={() => setIsAuthOpen(true)} />
          </div>
        )}

        {currentTab === 'timetable' && (
          <div className="py-6">
            <PublicTimetable />
          </div>
        )}

        {currentTab === 'prayer_times' && (
          <PrayerTimesView onNavigate={(tab) => setCurrentTab(tab)} />
        )}

        {currentTab === 'books_syllabus' && (
          <BooksAndSyllabusView />
        )}

        {currentTab === 'free_lessons' && (
          <FreeLessonsView
            onOpenAdmission={handleOpenAdmissionForCourse}
            onOpenClassRoom={() => setCurrentTab('online_classes')}
          />
        )}

        {currentTab === 'programs_media' && (
          <PublicProgramsAndGalleryView />
        )}

        {currentTab === 'fees_donations' && (
          <FeesAndDonationsPortalView />
        )}

        {currentTab === 'dashboard' && (
          <DashboardView onNavigateToTab={(tab) => setCurrentTab(tab)} />
        )}

        {currentTab === 'students_directory' && (
          <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <StudentsDirectoryView language={language} userRole={role || 'guest'} />
          </div>
        )}

        {currentTab === 'teachers_directory' && (
          <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <TeachersDirectoryView language={language} userRole={role || 'guest'} />
          </div>
        )}

        {currentTab === 'ads_management' && (
          <div className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <PresidentAdvertisementTab language={language} />
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* Interactive Modals */}
      <AdmissionModal
        isOpen={isAdmissionOpen}
        onClose={() => setIsAdmissionOpen(false)}
        defaultCourseId={selectedCourseForAdmission}
      />

      <ZakatImdadModal
        isOpen={isZakatOpen}
        onClose={() => setIsZakatOpen(false)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={() => setCurrentTab('dashboard')}
      />

      {/* Main Sidebar Navigation */}
      <SidebarNavigation
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        onOpenAdmission={() => {
          setSelectedCourseForAdmission('diniyat');
          setIsAdmissionOpen(true);
        }}
        onOpenZakat={() => setIsZakatOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
      />
    </div>
  );
};

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <MainContent />
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
