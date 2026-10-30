// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Page: Attendance & WhatsApp Parent Notifications
// ====================================================================

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  CheckCircle, 
  XCircle, 
  MessageSquare, 
  Building2, 
  Globe2, 
  ShieldAlert 
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ClassRoom } from '../types/database';
import { AttendanceService } from '../services/attendance.service';
import { AttendanceSheet } from '../components/attendance/AttendanceSheet';

export const AttendancePage: React.FC = () => {
  const { user } = useAuth();

  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<'all' | 'campus' | 'online'>('all');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClasses = async () => {
      if (!user) return;
      setLoading(true);
      const userClasses = await AttendanceService.getClassesForUser(user.role, user.id);
      setClasses(userClasses);
      if (userClasses.length > 0) {
        setSelectedClassId(userClasses[0].id);
      }
      setLoading(false);
    };

    fetchClasses();
  }, [user]);

  const filteredClasses = classes.filter(c => {
    if (selectedDepartment === 'campus') return !c.is_online;
    if (selectedDepartment === 'online') return c.is_online;
    return true;
  });

  const activeClass = classes.find(c => c.id === selectedClassId) || filteredClasses[0];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-md border border-emerald-900/50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold tracking-wide uppercase">
                <MessageSquare className="w-4 h-4" />
                <span>نظامِ حاضری و واٹس ایپ اطلاعات • Attendance & WhatsApp Alerts</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold font-urdu mt-1 text-emerald-100">
                جامعہ حسّان بن ثابتؓ — یومیہ حاضری و براہ راست رابطہ برائے سرپرست
              </h1>
              <p className="text-slate-300 text-sm mt-1 max-w-2xl">
                Real Meta WhatsApp Business Cloud API integration. Only verified class teachers can dispatch student arrival and departure notifications to consented parents.
              </p>
            </div>

            {/* Current Active Role Pill */}
            <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/20 text-xs">
              <div className="text-emerald-300 font-medium">موجودہ کردار (Current Role):</div>
              <div className="text-white font-semibold capitalize mt-0.5">
                {user?.role.replace('_', ' ')}
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className="text-xs text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" /> کل طلبہ (Enrolled)
              </div>
              <div className="text-xl font-bold text-white mt-1">40</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className="text-xs text-slate-300 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> حاضر (Present)
              </div>
              <div className="text-xl font-bold text-emerald-400 mt-1">38</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className="text-xs text-slate-300 flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5 text-red-400" /> غیر حاضر (Absent)
              </div>
              <div className="text-xl font-bold text-red-400 mt-1">2</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className="text-xs text-slate-300 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-sky-400" /> واٹس ایپ الرٹس (Dispatched)
              </div>
              <div className="text-xl font-bold text-sky-400 mt-1">38 / 40</div>
            </div>
          </div>
        </div>

        {/* Department Filters & Class Selection */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Department Tabs */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedDepartment('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                selectedDepartment === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              تمام شعبہ جات (All Departments)
            </button>
            <button
              onClick={() => setSelectedDepartment('campus')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all ${
                selectedDepartment === 'campus'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" /> کیمپس (Campus)
            </button>
            <button
              onClick={() => setSelectedDepartment('online')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all ${
                selectedDepartment === 'online'
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" /> آن لائن (Online)
            </button>
          </div>

          {/* Class Selector */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              منتخب جماعت (Select Class):
            </label>
            <select
              value={activeClass?.id || ''}
              onChange={e => setSelectedClassId(e.target.value)}
              className="text-xs font-medium border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {filteredClasses.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name_en} — {c.name_ur}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Attendance Sheet */}
        {loading ? (
          <div className="bg-white rounded-xl p-12 text-center text-slate-500">
            حاضری کی تفصیلات حاصل کی جا رہی ہیں... (Loading Class Roster...)
          </div>
        ) : activeClass ? (
          <AttendanceSheet selectedClass={activeClass} />
        ) : (
          <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-slate-200">
            <ShieldAlert className="w-8 h-8 text-amber-500 mx-auto mb-2" />
            آپ کے لیے کوئی جماعت مختص نہیں ہے۔ (No classes available for your role.)
          </div>
        )}
      </div>
    </div>
  );
};

