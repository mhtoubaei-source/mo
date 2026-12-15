import React from 'react';
import { useCMS } from '../../context/CMSContext';
import { useAuth } from '../../context/AuthContext';
import { Building2, Users, Layers, Image, Bell, Clock, Sparkles } from 'lucide-react';

export const DashboardOverview: React.FC = () => {
  const {
    identity,
    people,
    sections,
    mediaAssets,
    announcements,
    activePublishedVersion,
    setActiveTab,
    createDraftSnapshot,
    publishChanges,
  } = useCMS();
  const { user } = useAuth();

  return (
    <div className="space-y-8" dir="rtl">
      <div className="bg-gradient-to-r from-[#142B4A] to-[#244A70] rounded-2xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-emerald-500/20 text-emerald-300 text-xs px-3 py-1 rounded-full font-medium border border-emerald-500/30">
              کاربر احراز هویت‌شده: {user?.fullName}
            </span>
            <span className="bg-white/10 text-white text-xs px-3 py-1 rounded-full font-medium">
              نسخه منتشرشده فعال: {activePublishedVersion ? `v${activePublishedVersion}` : 'نامشخص'}
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold">{identity.fullName}</h2>
          <p className="text-gray-300 text-xs sm:text-sm max-w-2xl">
            تمامی تغییرات محتوایی در پایگاه داده سرور ذخیره شده و تنها پس از انتشار رسمی در وب‌سایت عمومی نمایش داده می‌شوند.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void createDraftSnapshot('ذخیره پیش‌نویس دستی از داشبورد')}
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition border border-white/20 flex items-center gap-2 cursor-pointer"
          >
            <Clock className="w-4 h-4" />
            ذخیره پیش‌نویس
          </button>
          {user?.permissions.publishContent && (
            <button
              type="button"
              onClick={() => void publishChanges()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              انتشار تغییرات روی سایت
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('people')}
          className="text-right bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between text-blue-600">
            <Users className="w-6 h-6" />
            <span className="text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">اعضای علمی</span>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-[#142B4A]">{people.length}</span>
            <p className="text-xs text-gray-500 mt-1">استاد، پژوهشگر و مدیر</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sections')}
          className="text-right bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between text-emerald-600">
            <Layers className="w-6 h-6" />
            <span className="text-xs font-bold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">بخش‌های سایت</span>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-[#142B4A]">
              {sections.filter(s => s.isEnabled).length} / {sections.length}
            </span>
            <p className="text-xs text-gray-500 mt-1">بخش فعال عمومی</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('media')}
          className="text-right bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between text-amber-600">
            <Image className="w-6 h-6" />
            <span className="text-xs font-bold bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">کتابخانه رسانه</span>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-[#142B4A]">{mediaAssets.length}</span>
            <p className="text-xs text-gray-500 mt-1">فایل ذخیره‌شده در سرور</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('announcements')}
          className="text-right bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between text-purple-600">
            <Bell className="w-6 h-6" />
            <span className="text-xs font-bold bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full">اطلاعیه‌ها</span>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-[#142B4A]">{announcements.length}</span>
            <p className="text-xs text-gray-500 mt-1">فراخوان و اطلاعیه ثبت‌شده</p>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('identity')}
          className="text-right bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:border-[#142B4A] transition cursor-pointer space-y-4"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base text-[#142B4A]">۲۳.۱ هویت و مشخصات مؤسسه</h3>
            <p className="text-xs text-gray-500">مدیریت نام مؤسسه، لوگو، اطلاعات تماس، ایمیل رسمی و پاورقی.</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('people')}
          className="text-right bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:border-[#142B4A] transition cursor-pointer space-y-4"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base text-[#142B4A]">۲۳.۲ مدیریت اعضای علمی</h3>
            <p className="text-xs text-gray-500">افزودن استادان، آپلود عکس پروفایل و انتصاب به هسته‌های علمی.</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('homepage')}
          className="text-right bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:border-[#142B4A] transition cursor-pointer space-y-4"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-base text-[#142B4A]">۲۳.۳ و ۲۳.۴ مدیریت صفحه اصلی</h3>
            <p className="text-xs text-gray-500">چینش Drag & Drop بخش‌ها، تیترها و انتشار نسخه رسمی.</p>
          </div>
        </button>
      </div>
    </div>
  );
};
