import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { SiteSection } from '../../types/cms';
import { Layers, Eye, EyeOff, Edit2, X, Save, ArrowUp, ArrowDown } from 'lucide-react';

export const SectionsManager: React.FC = () => {
  const { sections, updateSection, reorderSections } = useCMS();
  const [editingSection, setEditingSection] = useState<SiteSection | null>(null);
  const [form, setForm] = useState<Partial<SiteSection>>({});

  const handleOpenEdit = (sec: SiteSection) => {
    setEditingSection(sec);
    setForm(sec);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSection) {
      updateSection(editingSection.id, form);
      setEditingSection(null);
    }
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
    const newOrder = [...sections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;
    
    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIndex];
    newOrder[targetIndex] = temp;

    reorderSections(newOrder.map(s => s.id));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200" dir="rtl">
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
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${sec.isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'}`}>
                    {sec.isEnabled ? 'فعال' : 'غیرفعال'}
                  </span>
                </div>
                <p className="text-xs text-blue-600 font-semibold">{sec.title}</p>
                <p className="text-xs text-gray-500 line-clamp-1">{sec.description}</p>
              </div>

              <div className="flex items-center gap-2 self-end md:self-center">
                <div className="flex items-center gap-1 border border-gray-300 rounded-lg bg-white p-1">
                  <button 
                    onClick={() => moveSection(idx, 'up')} 
                    disabled={idx === 0}
                    className="p-1 hover:bg-gray-100 rounded disabled:opacity-30" 
                    title="انتقال به بالا"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => moveSection(idx, 'down')} 
                    disabled={idx === sections.length - 1}
                    className="p-1 hover:bg-gray-100 rounded disabled:opacity-30" 
                    title="انتقال به پایین"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={() => updateSection(sec.id, { isEnabled: !sec.isEnabled })}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center gap-1 transition ${sec.isEnabled ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                >
                  {sec.isEnabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => handleOpenEdit(sec)}
                  className="bg-[#142B4A] text-white px-3.5 py-2 rounded-xl text-xs font-semibold hover:bg-[#244A70] transition flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  ویرایش محتوا
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Section Modal */}
      {editingSection && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setEditingSection(null)} className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#142B4A]">ویرایش بخش: {editingSection.name}</h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">عنوان اصلی بخش</label>
                <input
                  type="text"
                  value={form.title || ''}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#142B4A]"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">زیرعنوان</label>
                <input
                  type="text"
                  value={form.subtitle || ''}
                  onChange={e => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#142B4A]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">توضیحات کوتاه</label>
                <textarea
                  rows={2}
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#142B4A]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">محتوای متنی کامل</label>
                <textarea
                  rows={3}
                  value={form.textContent || ''}
                  onChange={e => setForm({ ...form, textContent: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#142B4A]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">آدرس تصویر بخش</label>
                <input
                  type="text"
                  value={form.imageUrl || ''}
                  onChange={e => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#142B4A]"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="secEnabled"
                  checked={form.isEnabled ?? true}
                  onChange={e => setForm({ ...form, isEnabled: e.target.checked })}
                  className="w-4 h-4 rounded text-[#142B4A]"
                />
                <label htmlFor="secEnabled" className="font-semibold text-gray-700">نمایش این بخش در صفحه عمومی سایت</label>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingSection(null)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-semibold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="bg-[#142B4A] hover:bg-[#244A70] text-white px-5 py-2.5 rounded-xl font-semibold shadow flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  ذخیره تغییرات بخش
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
