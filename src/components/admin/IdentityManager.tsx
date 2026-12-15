import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { Building2, Save, Globe, Phone, Mail, MapPin } from 'lucide-react';

export const IdentityManager: React.FC = () => {
  const { identity, updateIdentity } = useCMS();
  const [form, setForm] = useState(identity);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateIdentity(form);
    alert('مشخصات هویت مؤسسه با موفقیت بروزرسانی شد.');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۱ مدیریت هویت و مشخصات مؤسسه</h3>
            <p className="text-xs text-gray-500">تغییر نام مؤسسه، شعار، لوگو، اطلاعات تماس و پاورقی بدون نیاز به تغییر کد.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">نام کامل مؤسسه</label>
              <input
                type="text"
                value={form.fullName}
                onChange={e => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">نام اختصاری</label>
              <input
                type="text"
                value={form.shortName}
                onChange={e => setForm({ ...form, shortName: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">عنوان اصلی سایت</label>
              <input
                type="text"
                value={form.siteTitle}
                onChange={e => setForm({ ...form, siteTitle: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">شعار یا زیرعنوان سایت</label>
              <input
                type="text"
                value={form.siteSubtitle}
                onChange={e => setForm({ ...form, siteSubtitle: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">آدرس URL لوگوی اصلی</label>
              <input
                type="text"
                value={form.logoUrl}
                onChange={e => setForm({ ...form, logoUrl: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">آدرس URL تصویر هدر سایت</label>
              <input
                type="text"
                value={form.headerImageUrl}
                onChange={e => setForm({ ...form, headerImageUrl: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-700">توضیحات معرفی مؤسسه</label>
            <textarea
              rows={4}
              value={form.introduction}
              onChange={e => setForm({ ...form, introduction: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">نشانی پستی</label>
              <input
                type="text"
                value={form.contactAddress}
                onChange={e => setForm({ ...form, contactAddress: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">ایمیل رسمی</label>
              <input
                type="email"
                value={form.officialEmail}
                onChange={e => setForm({ ...form, officialEmail: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">شماره تلفن</label>
              <input
                type="text"
                value={form.phoneNumber}
                onChange={e => setForm({ ...form, phoneNumber: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">متن فوتر</label>
              <input
                type="text"
                value={form.footerText}
                onChange={e => setForm({ ...form, footerText: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">متن حقوق انتشار (کپی‌رایت)</label>
              <input
                type="text"
                value={form.copyrightText}
                onChange={e => setForm({ ...form, copyrightText: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              type="submit"
              className="bg-[#142B4A] hover:bg-[#244A70] text-white px-6 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              ذخیره تغییرات هویت مؤسسه
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
