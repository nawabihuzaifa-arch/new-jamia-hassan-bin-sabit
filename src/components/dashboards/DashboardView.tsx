import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { PresidentDashboard } from './PresidentDashboard';
import { NazimDashboard } from './NazimDashboard';
import { LegacyNazimNotice } from './LegacyNazimNotice';
import { TeacherDashboard } from './TeacherDashboard';
import { StudentDashboard } from './StudentDashboard';
import { AlimaSection } from './AlimaSection';
import { AccountantDashboard } from './AccountantDashboard';
import { ParentDashboard } from './ParentDashboard';
import { ShieldCheck, User } from 'lucide-react';

interface DashboardViewProps {
  onNavigateToTab?: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateToTab }) => {
  const { role, profile } = useAuth();
  const { direction, fontClass, pickText } = useLanguage();

  if (!role) {
    return (
      <div dir={direction} className={`max-w-4xl mx-auto py-16 text-center space-y-4 ${fontClass}`}>
        <User className="w-12 h-12 text-slate-400 mx-auto" />
        <h3 className={`text-xl font-bold ${fontClass} text-slate-800`}>
          {pickText(
            'Authentication Required',
            'प्रमाणीकरण आवश्यक है',
            'ڈیش بورڈ کیلئے لاگ ان درکار ہے'
          )}
        </h3>
        <p className="text-xs text-slate-500">
          {pickText(
            'Please log in to view your role dashboard.',
            'अपना डैशबोर्ड देखने के लिए कृपया पोर्टल में लॉगिन करें।',
            'براہ کرم اوپر موجود "پورٹل لاگ ان" بٹن پر کلک کریں۔'
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {role === 'president' && <PresidentDashboard onNavigateToTab={onNavigateToTab} />}
      {role === 'nazim_e_taleemaat' && <NazimDashboard />}
      {role === 'admin' && <LegacyNazimNotice legacyRole="admin" />}
      {role === 'accountant' && <AccountantDashboard />}
      {role === 'teacher' && <TeacherDashboard />}
      {role === 'student' && <StudentDashboard />}
      {role === 'alima' && <AlimaSection />}
      {role === 'parent' && <ParentDashboard />}
    </div>
  );
};
