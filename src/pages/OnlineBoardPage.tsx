// ====================================================================
// JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
// Page: Online Interactive Teaching Board
// Exclusively restricted to Online Faculty and Enrolled Students
// ====================================================================

import React, { useState, useEffect } from 'react';
import { 
  Globe2, 
  ShieldAlert, 
  Lock, 
  Layers, 
  ArrowLeft, 
  Building2 
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ClassRoom, OnlineLesson } from '../types/database';
import { OnlineBoardService, BoardAccessVerificationResult } from '../services/online-board.service';
import { OnlineTeachingBoard } from '../components/board/OnlineTeachingBoard';
import { Link } from 'react-router-dom';

export const OnlineBoardPage: React.FC = () => {
  const { user } = useAuth();

  // Active online class
  const onlineClass: ClassRoom = {
    id: 'class-online-arabic-1',
    level_id: 'l-arabic-1',
    academic_year_id: 'ay-2026',
    name_en: 'Arabic Language (Online Cohort Alpha)',
    name_ur: 'عربی زبان (آن لائن کوہورٹ الف)',
    virtual_meeting_url: 'https://meet.jhasan.edu/arabic-alpha',
    max_capacity: 50,
    is_online: true,
    created_at: new Date().toISOString(),
  };

  const [lesson, setLesson] = useState<OnlineLesson | null>(null);
  const [access, setAccess] = useState<BoardAccessVerificationResult>({
    authorized: false,
    canEdit: false,
    isOnlineDepartment: true,
    role: user?.role || 'student',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    // Verify access
    const authResult = OnlineBoardService.verifyBoardAccess(
      user.role,
      user.id,
      onlineClass.id,
      onlineClass.is_online
    );
    setAccess(authResult);

    if (authResult.authorized) {
      OnlineBoardService.getActiveLesson(onlineClass.id).then(activeLesson => {
        setLesson(activeLesson);
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> صفحہ اول پر واپس جائیں (Back to Home)
          </Link>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Online Department Dedicated Infrastructure</span>
          </div>
        </div>

        {/* Access Verification Denied Notice */}
        {!access.authorized ? (
          <div className="bg-white rounded-2xl shadow-md border border-red-200 p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-4">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900 font-urdu">
                دسترسی ممنوع — غیر مجاز شعبہ یا کردار
              </h2>
              <h3 className="text-sm font-semibold text-slate-700">
                Access Denied: Exclusive Online Department Feature
              </h3>
            </div>

            <div className="p-4 bg-red-50 text-red-800 rounded-xl text-xs sm:text-sm border border-red-100 text-left space-y-2">
              <p className="font-semibold">{access.error}</p>
              <div className="text-slate-600 text-xs border-t border-red-200 pt-2 space-y-1">
                <div>• <strong>Current User Role:</strong> <span className="capitalize">{user?.role.replace('_', ' ')}</span></div>
                <div>• <strong>Department Rule:</strong> The Online Interactive Teaching Board is strictly isolated to the Online Department. Physical Campus classrooms utilize traditional chalkboards and interactive LED displays.</div>
                <div>• <strong>Faculty Rule:</strong> Only the assigned Online Teacher and enrolled Online Students may connect to this interactive live lecture board.</div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
              >
                مرکزی پورٹل پر جائیں (Return to Central Portal)
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div className="bg-white rounded-xl p-12 text-center text-slate-500">
            تختہ تحریر اور آن لائن سیشن لوڈ کیا جا رہا ہے... (Connecting to live session...)
          </div>
        ) : lesson ? (
          <OnlineTeachingBoard lesson={lesson} canEdit={access.canEdit} />
        ) : (
          <div className="bg-white rounded-xl p-12 text-center text-slate-500 border border-slate-200">
            اس وقت کوئی لائیو سبق جاری نہیں ہے۔ (No active live lesson found for this class.)
          </div>
        )}
      </div>
    </div>
  );
};

