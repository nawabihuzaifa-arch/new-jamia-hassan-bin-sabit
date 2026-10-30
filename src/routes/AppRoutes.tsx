import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from '@/pages/HomePage';
import { BooksManagementPage } from '@/pages/BooksManagementPage';
import { AttendancePage } from '@/pages/AttendancePage';
import { OnlineBoardPage } from '@/pages/OnlineBoardPage';
import { LoginPage } from '@/pages/LoginPage';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export const AppRoutes: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-amber-500 selection:text-white">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books" element={<BooksManagementPage />} />
          <Route path="/portal/books-management" element={<BooksManagementPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/online-board" element={<OnlineBoardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

