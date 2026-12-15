import React from 'react';
import { useCMS } from '../../context/CMSContext';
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
import { PermissionsManager } from './PermissionsManager';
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
  Sparkles
} from 'lucide-react';

export const AdminLayout: React.FC = () => {
  const { activeTab, setActiveTab, identity, currentRole, setCurrentRole, setIsPublicView, publishChanges } = useCMS();

  const menuItems = [
    { id: 'dashboard', label: 'داشبورد مدیریت', icon: LayoutDashboard },
    { id: 'identity', label: '۲۳.۱ هویت مؤسسه', icon: Building2 },
    { id: 'people', label: '۲۳.۲ اعضای علمی', icon: Users },
    { id: 'sections', label: '۲۳.۳ بخش‌های سایت', icon: Layers },
    { id: 'homepage', label: '۲۳.۴ صفحه اصلی', icon: Layout },
    { id: 'media', label: '۲۳.۵ کتابخانه رسانه', icon: Image },
    { id: 'menus', label: '۲۳.۶ منوها و مسیرها', icon: MenuIcon },
    { id: 'announcements', label: '۲۳.۷ اطلاعیه‌ها', icon: Bell },
    { id: 'appearance', label: '۲۳.۸ و ۲۳.۹ ظاهر و سئو', icon: Palette },
    { id: 'history', label: '۲۳.۱۰ تاریخچه و رویدادها', icon: History },
    { id: 'permissions', label: '۲۳.۱۲ سطوح دسترسی', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#263445] font-['Vazirmatn'] flex flex-col" dir="rtl">
      
      {/* Top Header */}
      <header className="bg-[#142B4A] text-white sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={identity.logoUrl} alt={identity.shortName} className="w-10 h-10 rounded-lg bg-white p-1 object-contain" />
            <div>
              <h1 className="font-bold text-base sm:text-lg">پنل جامع مدیریت محتوا (CMS)</h1>
              <p className="text-xs text-gray-300">{identity.fullName}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsPublicView(true)}
              className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer border border-white/20"
            >
              <Globe className="w-4 h-4" />
              مشاهده سایت عمومی
            </button>
            <button
              onClick={publishChanges}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              انتشار تغییرات
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-1 space-y-2">
          <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-2">
            <div className="px-3 py-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
              ماژول‌های CMS
            </div>
            {menuItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isActive 
                      ? 'bg-[#142B4A] text-white shadow-sm' 
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-gray-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-gradient-to-br from-blue-900 to-[#142B4A] text-white p-4 rounded-2xl space-y-3">
            <span className="text-[11px] bg-white/10 text-emerald-300 px-2.5 py-0.5 rounded font-medium">وضعیت امنیتی</span>
            <p className="text-xs text-gray-200">کنترل تمام عملیات تحت مجوزهای سرور و RBAC فعال است.</p>
          </div>
        </aside>

        {/* Content Area */}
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
          {activeTab === 'permissions' && <PermissionsManager />}
        </main>

      </div>
    </div>
  );
};
