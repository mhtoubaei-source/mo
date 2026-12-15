import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import type { MenuItem } from '../../types/cms';
import { Menu as MenuIcon, Plus, Edit2, Trash2, X, Save } from 'lucide-react';

export const MenuManager: React.FC = () => {
  const { menus, saveMenu, deleteMenu } = useCMS();
  const { showToast, confirmAction } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const [form, setForm] = useState<MenuItem>({
    id: '',
    title: '',
    path: '/',
    isEnabled: true,
    displayOrder: menus.length + 1,
    isExternal: false,
    targetGroup: 'public',
  });

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      id: '',
      title: '',
      path: '/',
      isEnabled: true,
      displayOrder: menus.length + 1,
      isExternal: false,
      targetGroup: 'public',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (m: MenuItem) => {
    setEditingItem(m);
    setForm(m);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveMenu(form, !editingItem);
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره منو', 'error');
    }
  };

  const handleDelete = async (m: MenuItem) => {
    const ok = await confirmAction({
      title: 'حذف آیتم منو',
      message: `آیا از حذف آیتم «${m.title}» مطمئن هستید؟ کنترل مجوزهای امنیتی مسیرها مستقل از منو انجام می‌شود.`,
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteMenu(m.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در حذف منو', 'error');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <MenuIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۶ مدیریت منوها و مسیرهای سایت</h3>
              <p className="text-xs text-gray-500">مدیریت مستقل منوهای عمومی و پنل کاربری با ذخیره واقعی در پایگاه داده.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="bg-[#142B4A] hover:bg-[#244A70] text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            افزودن آیتم منو جدید
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
              <tr>
                <th className="py-3 px-4">عنوان منو</th>
                <th className="py-3 px-4">مسیر (Path)</th>
                <th className="py-3 px-4">گروه هدف</th>
                <th className="py-3 px-4">ترتیب</th>
                <th className="py-3 px-4">وضعیت</th>
                <th className="py-3 px-4 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {menus.map(m => (
                <tr key={m.id} className="hover:bg-gray-50/50 transition">
                  <td className="py-3 px-4 font-bold text-gray-900">{m.title}</td>
                  <td className="py-3 px-4 font-mono text-blue-600" dir="ltr">{m.path}</td>
                  <td className="py-3 px-4">
                    <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full font-medium">
                      {m.targetGroup === 'public' ? 'سایت عمومی' : m.targetGroup === 'user_panel' ? 'پنل کاربری' : 'هر دو'}
                    </span>
                  </td>
                  <td className="py-3 px-4">{m.displayOrder}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${m.isEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-200 text-gray-700'}`}>
                      {m.isEnabled ? 'فعال' : 'غیرفعال'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center space-x-2 space-x-reverse">
                    <button type="button" onClick={() => handleOpenEdit(m)} className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 cursor-pointer">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => void handleDelete(m)} className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative">
            <button type="button" onClick={() => setModalOpen(false)} className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#142B4A]">{editingItem ? 'ویرایش آیتم منو' : 'افزودن منو جدید'}</h3>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">عنوان منو</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">مسیر لینک (Path یا URL)</label>
                <input
                  type="text"
                  value={form.path}
                  onChange={e => setForm({ ...form, path: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">گروه هدف منو</label>
                <select
                  value={form.targetGroup}
                  onChange={e => setForm({ ...form, targetGroup: e.target.value as MenuItem['targetGroup'] })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                >
                  <option value="public">سایت عمومی</option>
                  <option value="user_panel">پنل کاربری</option>
                  <option value="both">هر دو</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">ترتیب نمایش</label>
                <input
                  type="number"
                  value={form.displayOrder}
                  onChange={e => setForm({ ...form, displayOrder: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
                />
              </div>

              <label className="flex items-center gap-3 pt-2 font-semibold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isEnabled}
                  onChange={e => setForm({ ...form, isEnabled: e.target.checked })}
                  className="w-4 h-4 rounded text-[#142B4A]"
                />
                منو فعال و قابل نمایش باشد
              </label>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-semibold cursor-pointer">
                  انصراف
                </button>
                <button type="submit" className="bg-[#142B4A] hover:bg-[#244A70] text-white px-5 py-2.5 rounded-xl font-semibold shadow flex items-center gap-2 cursor-pointer">
                  <Save className="w-4 h-4" /> ذخیره منو
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
