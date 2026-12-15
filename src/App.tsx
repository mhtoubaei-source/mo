/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ToastProvider } from './components/shared/ToastProvider';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CMSProvider, useCMS } from './context/CMSContext';
import { PublicSite } from './components/public/PublicSite';
import { AdminLayout } from './components/admin/AdminLayout';
import { AuthPortal } from './components/auth/AuthPortal';
import { ResearchPortal } from './components/research/ResearchPortal';
import { NotificationsPanel } from './components/shared/NotificationsPanel';
import { Building2, Globe, LogOut, ShieldCheck } from 'lucide-react';

const ResearchShell: React.FC = () => {
  const { user, logout } = useAuth();
  const { identity, setWorkspaceArea } = useCMS();

  const hasCmsRole = Boolean(
    user?.permissions.manageIdentity ||
      user?.permissions.managePeople ||
      user?.permissions.manageSections ||
      user?.permissions.manageHomepage ||
      user?.permissions.manageMedia ||
      user?.permissions.manageMenus ||
      user?.permissions.manageAnnouncements ||
      user?.permissions.manageAppearance ||
      user?.permissions.manageUsersAndRoles
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#263445] font-['Vazirmatn'] flex flex-col" dir="rtl">
      <header className="bg-[#142B4A] text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={identity.logoUrl} alt={identity.shortName} className="w-9 h-9 rounded-lg bg-white p-1 object-contain" />
            <div>
              <h1 className="font-bold text-sm sm:text-base">کارتابل پژوهشی و داوری علمی</h1>
              <p className="text-[11px] text-gray-300 hidden sm:block">{user?.fullName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationsPanel />
            {hasCmsRole && (
              <button
                type="button"
                onClick={() => setWorkspaceArea('cms')}
                className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                <span className="hidden sm:inline">پنل CMS</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setWorkspaceArea('auth')}
              className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden sm:inline">امنیت حساب</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceArea('public')}
              className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">سایت عمومی</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void logout();
                setWorkspaceArea('public');
              }}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-100 px-2.5 py-1.5 rounded-xl text-xs cursor-pointer"
              aria-label="خروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <ResearchPortal />
      </main>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { workspaceArea, setWorkspaceArea } = useCMS();
  const { user, requiresBootstrap, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center font-['Vazirmatn'] text-xs text-gray-500" dir="rtl">
        در حال بارگذاری سامانه...
      </div>
    );
  }

  if (workspaceArea === 'auth') {
    return <AuthPortal />;
  }

  if (workspaceArea === 'cms') {
    if (!user) return <AuthPortal />;
    return <AdminLayout />;
  }

  if (workspaceArea === 'research') {
    if (!user) return <AuthPortal />;
    return <ResearchShell />;
  }

  if (requiresBootstrap && !user) {
    return (
      <>
        <div className="bg-amber-100 border-b border-amber-300 text-amber-950 text-xs py-2 px-4 text-center font-['Vazirmatn']" dir="rtl">
          توجه: مدیر ارشد سامانه هنوز راه‌اندازی نشده است.{' '}
          <button
            type="button"
            onClick={() => setWorkspaceArea('auth')}
            className="underline font-bold cursor-pointer"
          >
            برای ایجاد اولین حساب مدیر ارشد کلیک کنید
          </button>
        </div>
        <PublicSite />
      </>
    );
  }

  return <PublicSite />;
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CMSProvider>
          <AppContent />
        </CMSProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
