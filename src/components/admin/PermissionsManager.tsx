import React from 'react';
import { useCMS } from '../../context/CMSContext';
import { UserRole } from '../../types/cms';
import { ShieldCheck, UserCheck, Lock } from 'lucide-react';

const rolesList: { id: UserRole; label: string; description: string }[] = [
  { id: 'super_admin', label: 'مدیر ارشد سیستم (Super Admin)', description: 'دسترسی کامل به تمامی بخش‌های CMS، تنظیمات، انتشار و مدیریت کاربران.' },
  { id: 'identity_manager', label: 'مدیر هویت مؤسسه', description: 'دسترسی انحصاری به مدیریت مشخصات مؤسسه، نام، لوگو و اطلاعات تماس.' },
  { id: 'people_manager', label: 'مدیر افراد و اعضای علمی', description: 'دسترسی به افزودن، ویرایش و مدیریت پروفایل اساتید و پژوهشگران.' },
  { id: 'sections_manager', label: 'مدیر بخش‌های سایت', description: 'دسترسی به مدیریت ۱۳ بخش عمومی سایت و ترتیب نمایش آن‌ها.' },
  { id: 'announcement_manager', label: 'مدیر اطلاعیه‌ها و فراخوان‌ها', description: 'دسترسی به انتشار اطلاعیه‌ها و فراخوان‌های پژوهشی.' },
  { id: 'content_editor', label: 'کارشناس ویرایش محتوا', description: 'دسترسی به ایجاد پیش‌نویس‌ها بدون امکان انتشار نهایی بدون تأیید.' }
];

export const PermissionsManager: React.FC = () => {
  const { currentRole, setCurrentRole, permissions } = useCMS();

  return (
    <div className="space-y-6 animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۱۲ سطح دسترسی و نقش‌های مجزای CMS (RBAC)</h3>
            <p className="text-xs text-gray-500">انتخاب نقش فعال برای تست و بررسی مجوزهای دسترسی مستقل سرور و کلاینت.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {rolesList.map(role => {
            const isSelected = currentRole === role.id;
            return (
              <div
                key={role.id}
                onClick={() => setCurrentRole(role.id)}
                className={`p-5 rounded-2xl border transition cursor-pointer flex flex-col justify-between space-y-3 ${
                  isSelected 
                    ? 'border-[#142B4A] bg-blue-50/40 shadow-sm ring-2 ring-[#142B4A]/20' 
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[#142B4A]">{role.label}</h4>
                    {isSelected && <span className="bg-[#142B4A] text-white text-[10px] px-2.5 py-1 rounded-full font-semibold">نقش فعال کنونی</span>}
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">{role.description}</p>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                  <span className="text-gray-500">وضعیت دسترسی</span>
                  <span className={`font-semibold ${isSelected ? 'text-emerald-600' : 'text-gray-400'}`}>
                    {isSelected ? 'تأییدشده و فعال' : 'غیرفعال'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Current Permissions Status Box */}
        <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200 space-y-4">
          <h4 className="font-bold text-sm text-[#142B4A] flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-600" />
            مجوزهای فعال برای نقش: {currentRole}
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {Object.entries(permissions).map(([key, allowed]) => (
              <div key={key} className={`p-3 rounded-xl border flex items-center justify-between ${allowed ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-gray-100 border-gray-200 text-gray-400'}`}>
                <span>{key}</span>
                <span className="font-bold">{allowed ? 'مجاز' : 'ممنوع'}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};
