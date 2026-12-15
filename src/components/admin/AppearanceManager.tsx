import React, { useEffect, useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import type { AppearanceSettings } from '../../types/cms';
import { Palette, Save, Globe } from 'lucide-react';

export const AppearanceManager: React.FC = () => {
  const { appearance, updateAppearance, customLabels, updateLabel } = useCMS();
  const { showToast } = useToast();
  const [form, setForm] = useState(appearance);
  const [newLabelKey, setNewLabelKey] = useState('');
  const [newLabelVal, setNewLabelVal] = useState('');

  useEffect(() => {
    setForm(appearance);
  }, [appearance]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateAppearance(form);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات ظاهری', 'error');
    }
  };

  const handleAddLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabelKey || !newLabelVal) return;
    try {
      await updateLabel(newLabelKey, newLabelVal);
      setNewLabelKey('');
      setNewLabelVal('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت برچسب', 'error');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۸ و ۲۳.۹ مدیریت ظاهر، طراحی، SEO و برچسب‌ها</h3>
            <p className="text-xs text-gray-500">انتخاب رنگ سازمانی، فونت تاییدشده، عناوین متا، Open Graph و برچسب‌های سفارشی.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">رنگ اصلی سازمانی</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={e => setForm({ ...form, primaryColor: e.target.value })}
                  className="w-12 h-10 rounded-xl cursor-pointer border border-gray-200"
                />
                <input
                  type="text"
                  value={form.primaryColor}
                  onChange={e => setForm({ ...form, primaryColor: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">فونت رسمی سامانه</label>
              <select
                value={form.fontFamily}
                onChange={e => setForm({ ...form, fontFamily: e.target.value as AppearanceSettings['fontFamily'] })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              >
                <option value="Vazirmatn">وزیرمتن (Vazirmatn - پیش‌فرض استاندارد)</option>
                <option value="Sahel">ساحل (Sahel)</option>
                <option value="Shabnam">شبنم (Shabnam)</option>
              </select>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-gray-100">
            <h4 className="font-bold text-sm text-[#142B4A] flex items-center gap-2">
              <Globe className="w-4 h-4 text-teal-600" />
              تنظیمات سئو (SEO) و Open Graph
            </h4>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">عنوان سئو صفحات</label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={e => setForm({ ...form, seoTitle: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-700">توضیحات متا</label>
              <textarea
                rows={2}
                value={form.seoDescription}
                onChange={e => setForm({ ...form, seoDescription: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              type="submit"
              className="bg-[#142B4A] hover:bg-[#244A70] text-white px-6 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              ذخیره تنظیمات ظاهر و سئو
            </button>
          </div>
        </form>

        <div className="pt-6 border-t border-gray-200 space-y-4">
          <h4 className="font-bold text-sm text-[#142B4A]">۲۳.۹ مدیریت برچسب‌ها و عناوین سفارشی</h4>
          <form onSubmit={handleAddLabel} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="کلید فنی (مثلا btn_submit)"
              value={newLabelKey}
              onChange={e => setNewLabelKey(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs flex-1"
            />
            <input
              type="text"
              placeholder="مقدار نمایشی جدید (مثلا ثبت نهایی پیشنهاد)"
              value={newLabelVal}
              onChange={e => setNewLabelVal(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs flex-1"
            />
            <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer">
              افزودن برچسب
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
            {Object.entries(customLabels).map(([k, v]) => (
              <div key={k} className="bg-gray-50 p-3 rounded-xl border border-gray-200 flex justify-between text-xs">
                <span className="font-mono text-gray-500">{k}</span>
                <span className="font-bold text-[#142B4A]">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
