import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { Layout, Save, Sparkles, Eye } from 'lucide-react';

export const HomepageManager: React.FC = () => {
  const { homepage, updateHomepage, setIsPublicView } = useCMS();
  const [form, setForm] = useState(homepage);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateHomepage(form);
    alert('تنظیمات صفحه اصلی با موفقیت ذخیره شد.');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Layout className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۴ مدیریت محتوای صفحه اصلی</h3>
              <p className="text-xs text-gray-500">کنترل تیتر اصلی، زیرتیتر، تصویر پس‌زمینه هیرو، دکمه اقدام و فعال‌سازی جستجوی سراسری.</p>
            </div>
          </div>
          <button
            onClick={() => setIsPublicView(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            پیش‌نمایش زنده صفحه اصلی
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-700">تیتر اصلی هیرو (Headline)</label>
            <input
              type="text"
              value={form.headline}
              onChange={e => setForm({ ...form, headline: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-[#142B4A]"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-700">زیرتیتر توضیحی (Subheadline)</label>
            <textarea
              rows={3}
              value={form.subheadline}
              onChange={e => setForm({ ...form, subheadline: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-[#142B4A]"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">تصویر پس‌زمینه بخش هیرو (URL)</label>
              <input
                type="text"
                value={form.backgroundImageUrl}
                onChange={e => setForm({ ...form, backgroundImageUrl: e.target.value })}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-[#142B4A]"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700">متن دکمه اقدام (CTA)</label>
                <input
                  type="text"
                  value={form.ctaText}
                  onChange={e => setForm({ ...form, ctaText: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-[#142B4A]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700">لینک مقصد دکمه</label>
                <input
                  type="text"
                  value={form.ctaLink}
                  onChange={e => setForm({ ...form, ctaLink: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-[#142B4A]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
            <input
              type="checkbox"
              id="globalSearch"
              checked={form.enableGlobalSearch}
              onChange={e => setForm({ ...form, enableGlobalSearch: e.target.checked })}
              className="w-4 h-4 rounded text-[#142B4A]"
            />
            <label htmlFor="globalSearch" className="text-xs font-semibold text-gray-700">
              فعال‌سازی جستجوی سراسری در هدر سایت
            </label>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              type="submit"
              className="bg-[#142B4A] hover:bg-[#244A70] text-white px-6 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              ذخیره تنظیمات صفحه اصلی
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
