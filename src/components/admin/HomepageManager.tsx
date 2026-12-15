import React, { useEffect, useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import { Layout, Save, Eye, GripVertical } from 'lucide-react';

export const HomepageManager: React.FC = () => {
  const { homepage, updateHomepage, sections, reorderSections, setWorkspaceArea } = useCMS();
  const { showToast } = useToast();
  const [form, setForm] = useState(homepage);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(homepage);
  }, [homepage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateHomepage(form);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره صفحه اصلی', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDropOnSection = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const currentOrder = [...sections.map(s => s.id)];
    const fromIdx = currentOrder.indexOf(draggedId);
    const toIdx = currentOrder.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    currentOrder.splice(fromIdx, 1);
    currentOrder.splice(toIdx, 0, draggedId);
    setDraggedId(null);
    try {
      await reorderSections(currentOrder);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر ترتیب', 'error');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Layout className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۴ مدیریت صفحه اصلی و چینش Drag & Drop</h3>
              <p className="text-xs text-gray-500">ویرایش تیترها، بنر هیرو، جستجوی سراسری و جابه‌جایی کشیدن و رها کردن بخش‌های صفحه اصلی.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWorkspaceArea('public')}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            مشاهده صفحه عمومی
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-700">تیتر اصلی هیرو (Headline)</label>
            <input
              type="text"
              value={form.headline}
              onChange={e => setForm({ ...form, headline: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-700">زیرتیتر توضیحی (Subheadline)</label>
            <textarea
              rows={3}
              value={form.subheadline}
              onChange={e => setForm({ ...form, subheadline: e.target.value })}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs"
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
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700">متن دکمه اقدام (CTA)</label>
                <input
                  type="text"
                  value={form.ctaText}
                  onChange={e => setForm({ ...form, ctaText: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-700">لینک مقصد دکمه</label>
                <input
                  type="text"
                  value={form.ctaLink}
                  onChange={e => setForm({ ...form, ctaLink: e.target.value })}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          <label className="flex items-center gap-3 pt-4 border-t border-gray-100 text-xs font-semibold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.enableGlobalSearch}
              onChange={e => setForm({ ...form, enableGlobalSearch: e.target.checked })}
              className="w-4 h-4 rounded text-[#142B4A]"
            />
            فعال‌سازی جستجوی سراسری در هدر سایت
          </label>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#142B4A] hover:bg-[#244A70] text-white px-6 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات صفحه اصلی'}
            </button>
          </div>
        </form>

        {/* Drag & Drop Section Ordering */}
        <div className="pt-6 border-t border-gray-200 space-y-3">
          <h4 className="font-bold text-sm text-[#142B4A]">چینش بخش‌های صفحه اصلی (Drag & Drop)</h4>
          <p className="text-xs text-gray-500">ردیف هر بخش را بکشید و روی موقعیت دلخواه رها کنید تا ترتیب صفحه اصلی تغییر یابد.</p>
          <div className="space-y-2">
            {sections.map((sec, idx) => (
              <div
                key={sec.id}
                draggable
                onDragStart={() => setDraggedId(sec.id)}
                onDragOver={e => e.preventDefault()}
                onDrop={() => void handleDropOnSection(sec.id)}
                className={`p-3 rounded-xl border flex items-center justify-between text-xs cursor-grab active:cursor-grabbing transition ${
                  draggedId === sec.id ? 'bg-blue-50 border-blue-400 opacity-70' : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <GripVertical className="w-4 h-4 text-gray-400" />
                  <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-gray-200">{idx + 1}</span>
                  <span className="font-bold text-[#142B4A]">{sec.name}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${sec.isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'}`}>
                  {sec.isEnabled ? 'فعال' : 'غیرفعال'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
