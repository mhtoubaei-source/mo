import React from 'react';
import { useCMS } from '../../context/CMSContext';
import { useAuth } from '../../context/AuthContext';
import { DashboardOverview } from './DashboardOverview';
import { IdentityManager } from './IdentityManager';
import { PeopleManager } from './PeopleManager';
import { SectionsManager } from './SectionsManager';
import { HomepageManager } from './HomepageManager';
import { MediaLibrary } from './MediaLibrary';
import { MenuManager } from './MenuManager';
import { AnnouncementsManager } from './AnnouncementsManager';
import { AppearanceManager } from './AppearanceManager';
import { AuditLogsViewer } from './AuditLogsViewer';
import { UsersRolesManager } from './UsersRolesManager';
import { NotificationsPanel } from '../shared/NotificationsPanel';
import {
  LayoutDashboard,
  Building2,
  Users,
  Layers,
  Layout,
  Image,
  Menu as MenuIcon,
  Bell,
  Palette,
  History,
  ShieldCheck,
  Globe,
  LogOut,
  Sparkles,
  BookOpen,
} from 'lucide-react';

export const AdminLayout: React.FC = () => {
  const { activeTab, setActiveTab, identity, setWorkspaceArea, publishChanges } = useCMS();
  const { user, logout } = useAuth();

  if (!user) {
    return null;
  }

  const p = user.permissions;
  const menuItems = [
    { id: 'dashboard', label: 'داشبورد مدیریت', icon: LayoutDashboard, visible: true },
    { id: 'identity', label: '۲۳.۱ هویت مؤسسه', icon: Building2, visible: p.manageIdentity },
    { id: 'people', label: '۲۳.۲ اعضای علمی', icon: Users, visible: p.managePeople },
    { id: 'sections', label: '۲۳.۳ بخش‌های سایت', icon: Layers, visible: p.manageSections },
    { id: 'homepage', label: '۲۳.۴ صفحه اصلی', icon: Layout, visible: p.manageHomepage },
    { id: 'media', label: '۲۳.۵ کتابخانه رسانه', icon: Image, visible: p.manageMedia },
    { id: 'menus', label: '۲۳.۶ منوها و مسیرها', icon: MenuIcon, visible: p.manageMenus },
    { id: 'announcements', label: '۲۳.۷ اطلاعیه‌ها', icon: Bell, visible: p.manageAnnouncements },
    { id: 'appearance', label: '۲۳.۸ و ۲۳.۹ ظاهر و سئو', icon: Palette, visible: p.manageAppearance },
    { id: 'history', label: '۲۳.۱۰ تاریخچه و رویدادها', icon: History, visible: p.publishContent || p.viewAuditLogs },
    { id: 'users', label: 'کاربران و سطوح دسترسی', icon: ShieldCheck, visible: p.manageUsersAndRoles },
  ].filter(item => item.visible);

  const handleSignOut = async () => {
    await logout();
    setWorkspaceArea('public');
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#263445] font-['Vazirmatn'] flex flex-col" dir="rtl">
      <header className="bg-[#142B4A] text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={identity.logoUrl}
              alt={identity.shortName}
              className="w-10 h-10 rounded-lg bg-white p-1 object-contain"
            />
            <div>
              <h1 className="font-bold text-base sm:text-lg">پنل مدیریت محتوا و سامانه (CMS)</h1>
              <p className="text-xs text-gray-300 hidden sm:block">{identity.fullName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationsPanel />

            <button
              type="button"
              onClick={() => setWorkspaceArea('research')}
              className="bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border border-white/20"
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden md:inline">سامانه پژوهشی</span>
            </button>

            <button
              type="button"
              onClick={() => setWorkspaceArea('public')}
              className="bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border border-white/20"
            >
              <Globe className="w-4 h-4" />
              <span className="hidden md:inline">سایت عمومی</span>
            </button>

            {p.publishContent && (
              <button
                type="button"
                onClick={() => void publishChanges()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow transition flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span className="hidden sm:inline">انتشار</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="bg-red-500/20 hover:bg-red-500/30 text-red-100 px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
              title="خروج از حساب کاربری"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1 space-y-4">
          <nav aria-label="منوی مدیریت محتوا" className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-1.5">
            <div className="px-3 py-2 text-xs font-bold text-gray-400">ماژول‌های مجاز</div>
            {menuItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isActive ? 'bg-[#142B4A] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-gray-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="bg-gradient-to-br from-blue-900 to-[#142B4A] text-white p-4 rounded-2xl space-y-2">
            <span className="text-[11px] bg-white/10 text-emerald-300 px-2.5 py-0.5 rounded font-medium inline-block">
              حساب فعال: {user.fullName}
            </span>
            <p className="text-[11px] text-gray-200">نقش‌ها: {user.roles.join('، ')}</p>
            <button
              type="button"
              onClick={() => setWorkspaceArea('auth')}
              className="text-[11px] text-emerald-300 hover:underline cursor-pointer"
            >
              تنظیمات امنیتی و تغییر رمز عبور
            </button>
          </div>
        </aside>

        <main className="lg:col-span-3">
          {activeTab === 'dashboard' && <DashboardOverview />}
          {activeTab === 'identity' && <IdentityManager />}
          {activeTab === 'people' && <PeopleManager />}
          {activeTab === 'sections' && <SectionsManager />}
          {activeTab === 'homepage' && <HomepageManager />}
          {activeTab === 'media' && <MediaLibrary />}
          {activeTab === 'menus' && <MenuManager />}
          {activeTab === 'announcements' && <AnnouncementsManager />}
          {activeTab === 'appearance' && <AppearanceManager />}
          {activeTab === 'history' && <AuditLogsViewer />}
          {activeTab === 'users' && <UsersRolesManager />}
        </main>
      </div>
    </div>
  );
};
