import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import type { Announcement } from '../../types/cms';
import { Bell, Plus, Edit2, Archive, X, Save, Calendar } from 'lucide-react';

export const AnnouncementsManager: React.FC = () => {
  const { announcements, saveAnnouncement } = useCMS();
  const { showToast, confirmAction } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Announcement | null>(null);

  const [form, setForm] = useState<Omit<Announcement, 'id'>>({
    type: 'announcement',
    title: '',
    content: '',
    imageUrl: '',
    startDate: '1405/09/14',
    endDate: '1405/12/29',
    status: 'published',
    isActiveCall: false,
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      type: 'announcement',
      title: '',
      content: '',
      imageUrl: '',
      startDate: '1405/09/14',
      endDate: '1405/12/29',
      status: 'published',
      isActiveCall: false,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (item: Announcement) => {
    setEditingItem(item);
    setForm({
      type: item.type,
      title: item.title,
      content: item.content,
      imageUrl: item.imageUrl ?? '',
      startDate: item.startDate,
      endDate: item.endDate,
      status: item.status,
      isActiveCall: item.isActiveCall ?? false,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingItem) {
        await saveAnnouncement({ ...form, id: editingItem.id });
      } else {
        await saveAnnouncement(form);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره اطلاعیه', 'error');
    }
  };

  const handleArchive = async (item: Announcement) => {
    const ok = await confirmAction({
      title: 'بایگانی اطلاعیه',
      message: `طبق سیاست نگهداری اسناد، اطلاعیه‌های قدیمی حذف نمی‌شوند و در آرشیو قرار می‌گیرند. «${item.title}» بایگانی شود؟`,
    });
    if (!ok) return;
    try {
      await saveAnnouncement({ ...item, status: 'archived', isActiveCall: false });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در بایگانی', 'error');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۷ مدیریت اطلاعیه‌ها و فراخوان‌های پژوهشی</h3>
              <p className="text-xs text-gray-500">انتشار، پیش‌نویس، زمان‌بندی و بایگانی اطلاعیه‌ها بدون حذف تاریخچه.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="bg-[#142B4A] hover:bg-[#244A70] text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            افزودن اطلاعیه / فراخوان جدید
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {announcements.map(item => (
            <div key={item.id} className="bg-gray-50 p-5 rounded-2xl border border-gray-200 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-3 py-1 rounded-full font-semibold ${item.type === 'call' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                    {item.type === 'call' ? 'فراخوان پژوهشی' : 'اطلاعیه رسمی'}
                  </span>
                  <span className="text-xs text-gray-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {item.startDate} تا {item.endDate}
                  </span>
                </div>
                <h4 className="font-bold text-base text-[#142B4A]">{item.title}</h4>
                <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">{item.content}</p>
              </div>

              <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
                <span
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                    item.status === 'published'
                      ? 'bg-emerald-100 text-emerald-800'
                      : item.status === 'archived'
                        ? 'bg-gray-200 text-gray-700'
                        : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {item.status === 'published'
                    ? 'منتشرشده'
                    : item.status === 'archived'
                      ? 'بایگانی‌شده'
                      : item.status === 'scheduled'
                        ? 'زمان‌بندی‌شده'
                        : 'پیش‌نویس'}
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handleOpenEdit(item)} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 cursor-pointer" title="ویرایش">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {item.status !== 'archived' && (
                    <button type="button" onClick={() => void handleArchive(item)} className="p-2 bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 cursor-pointer" title="بایگانی">
                      <Archive className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button type="button" onClick={() => setModalOpen(false)} className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#142B4A]">{editingItem ? 'ویرایش اطلاعیه / فراخوان' : 'افزودن اطلاعیه / فراخوان جدید'}</h3>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">نوع محتوا</label>
                  <select
                    value={form.type}
                    onChange={e => setForm({ ...form, type: e.target.value as Announcement['type'] })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  >
                    <option value="announcement">اطلاعیه رسمی</option>
                    <option value="call">فراخوان پژوهشی</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">وضعیت انتشار</label>
                  <select
                    value={form.status}
                    onChange={e => setForm({ ...form, status: e.target.value as Announcement['status'] })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  >
                    <option value="published">انتشار عمومی</option>
                    <option value="draft">پیش‌نویس</option>
                    <option value="scheduled">زمان‌بندی‌شده</option>
                    <option value="archived">بایگانی</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">عنوان</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">متن کامل اطلاعیه یا فراخوان</label>
                <textarea
                  rows={4}
                  value={form.content}
                  onChange={e => setForm({ ...form, content: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">تاریخ شروع</label>
                  <input
                    type="text"
                    value={form.startDate}
                    onChange={e => setForm({ ...form, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">تاریخ پایان / مهلت</label>
                  <input
                    type="text"
                    value={form.endDate}
                    onChange={e => setForm({ ...form, endDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-semibold cursor-pointer">
                  انصراف
                </button>
                <button type="submit" className="bg-[#142B4A] hover:bg-[#244A70] text-white px-5 py-2.5 rounded-xl font-semibold shadow flex items-center gap-2 cursor-pointer">
                  <Save className="w-4 h-4" /> ذخیره اطلاعیه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
