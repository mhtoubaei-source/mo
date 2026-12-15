import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import type { SiteSection } from '../../types/cms';
import { Layers, Eye, EyeOff, Edit2, X, Save, ArrowUp, ArrowDown } from 'lucide-react';

export const SectionsManager: React.FC = () => {
  const { sections, updateSection, reorderSections } = useCMS();
  const { showToast } = useToast();
  const [editingSection, setEditingSection] = useState<SiteSection | null>(null);
  const [form, setForm] = useState<Partial<SiteSection>>({});

  const handleOpenEdit = (sec: SiteSection) => {
    setEditingSection(sec);
    setForm(sec);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    try {
      await updateSection(editingSection.id, {
        isEnabled: form.isEnabled,
        title: form.title,
        subtitle: form.subtitle,
        description: form.description,
        imageUrl: form.imageUrl,
        textContent: form.textContent,
        itemCount: form.itemCount,
        readMoreLink: form.readMoreLink,
        targetAudience: form.targetAudience,
      });
      setEditingSection(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ویرایش بخش', 'error');
    }
  };

  const moveSection = async (index: number, direction: 'up' | 'down') => {
    const newOrder = [...sections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;

    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIndex];
    newOrder[targetIndex] = temp;

    try {
      await reorderSections(newOrder.map(s => s.id));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر ترتیب بخش‌ها', 'error');
    }
  };

  const toggleVisibility = async (sec: SiteSection) => {
    try {
      await updateSection(sec.id, { isEnabled: !sec.isEnabled });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر وضعیت نمایش', 'error');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۳ مدیریت بخش‌های مختلف سایت (۱۳ بخش جامع)</h3>
            <p className="text-xs text-gray-500">فعال/غیرفعال کردن، ویرایش عنوان، زیرعنوان، تصویر و ترتیب نمایش بخش‌های عمومی سایت.</p>
          </div>
        </div>

        <div className="space-y-4">
          {sections.map((sec, idx) => (
            <div key={sec.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded font-mono">#{idx + 1}</span>
                  <h4 className="font-bold text-sm text-[#142B4A]">{sec.name}</h4>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      sec.isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {sec.isEnabled ? 'فعال' : 'غیرفعال'}
                  </span>
                </div>
                <p className="text-xs text-blue-600 font-semibold">{sec.title}</p>
                <p className="text-xs text-gray-500 line-clamp-1">{sec.description}</p>
              </div>

              <div className="flex items-center gap-2 self-end md:self-center">
                <div className="flex items-center gap-1 border border-gray-300 rounded-lg bg-white p-1">
                  <button
                    type="button"
                    onClick={() => void moveSection(idx, 'up')}
                    disabled={idx === 0}
                    className="p-1 hover:bg-gray-100 rounded disabled:opacity-30 cursor-pointer"
                    title="انتقال به بالا"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveSection(idx, 'down')}
                    disabled={idx === sections.length - 1}
                    className="p-1 hover:bg-gray-100 rounded disabled:opacity-30 cursor-pointer"
                    title="انتقال به پایین"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void toggleVisibility(sec)}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                    sec.isEnabled ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                  aria-label="تغییر وضعیت نمایش"
                >
                  {sec.isEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenEdit(sec)}
                  className="bg-[#142B4A] text-white px-3.5 py-2 rounded-xl text-xs font-semibold hover:bg-[#244A70] transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  ویرایش محتوا
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editingSection && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setEditingSection(null)}
              className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full cursor-pointer"
              aria-label="بستن"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#142B4A]">ویرایش بخش: {editingSection.name}</h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">عنوان اصلی بخش</label>
                <input
                  type="text"
                  value={form.title ?? ''}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">زیرعنوان</label>
                <input
                  type="text"
                  value={form.subtitle ?? ''}
                  onChange={e => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">توضیحات کوتاه</label>
                <textarea
                  rows={2}
                  value={form.description ?? ''}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">محتوای متنی کامل</label>
                <textarea
                  rows={3}
                  value={form.textContent ?? ''}
                  onChange={e => setForm({ ...form, textContent: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">آدرس تصویر بخش</label>
                <input
                  type="text"
                  value={form.imageUrl ?? ''}
                  onChange={e => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                />
              </div>

              <label className="flex items-center gap-3 pt-2 font-semibold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isEnabled ?? true}
                  onChange={e => setForm({ ...form, isEnabled: e.target.checked })}
                  className="w-4 h-4 rounded text-[#142B4A]"
                />
                نمایش این بخش در صفحه عمومی سایت
              </label>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingSection(null)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-semibold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="bg-[#142B4A] hover:bg-[#244A70] text-white px-5 py-2.5 rounded-xl font-semibold shadow flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> ذخیره تغییرات بخش
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
