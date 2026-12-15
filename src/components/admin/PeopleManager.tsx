import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import type { PersonCategory, PersonProfile } from '../../types/cms';
import { Users, Plus, Edit2, Trash2, X, Save, Upload } from 'lucide-react';

const categoryLabels: Record<PersonCategory, string> = {
  directors: 'مدیران مؤسسه',
  faculty: 'اعضای هیئت علمی',
  supervisors: 'استادان راهبر',
  evaluators: 'استادان ارزیاب',
  researchers: 'پژوهشگران',
  core_members: 'عضو هسته‌های علمی',
  research_assistants: 'همکاران پژوهشی',
};

export const PeopleManager: React.FC = () => {
  const { people, addPerson, updatePerson, deletePerson, researchCenters, uploadMediaFile } = useCMS();
  const { showToast, confirmAction } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<PersonProfile | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [form, setForm] = useState<Omit<PersonProfile, 'id'>>({
    fullName: '',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    academicTitle: '',
    organizationalRole: '',
    specialty: '',
    researchInterests: ['هوش مصنوعی'],
    shortBio: '',
    cvSummary: '',
    email: '',
    showEmail: false,
    academicPageUrl: '',
    researchCenterIds: ['rc-1'],
    category: 'researchers',
    isActive: true,
    displayOrder: 1,
  });

  const handleOpenAdd = () => {
    setEditingPerson(null);
    setForm({
      fullName: '',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      academicTitle: '',
      organizationalRole: '',
      specialty: '',
      researchInterests: ['هوش مصنوعی'],
      shortBio: '',
      cvSummary: '',
      email: '',
      showEmail: false,
      academicPageUrl: '',
      researchCenterIds: researchCenters[0] ? [researchCenters[0].id] : [],
      category: 'researchers',
      isActive: true,
      displayOrder: people.length + 1,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (p: PersonProfile) => {
    setEditingPerson(p);
    setForm({
      fullName: p.fullName,
      avatarUrl: p.avatarUrl,
      academicTitle: p.academicTitle,
      organizationalRole: p.organizationalRole,
      specialty: p.specialty,
      researchInterests: p.researchInterests,
      shortBio: p.shortBio,
      cvSummary: p.cvSummary,
      email: p.email,
      showEmail: p.showEmail,
      academicPageUrl: p.academicPageUrl ?? '',
      researchCenterIds: p.researchCenterIds,
      category: p.category,
      isActive: p.isActive,
      displayOrder: p.displayOrder,
    });
    setModalOpen(true);
  };

  const handleAvatarUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const asset = await uploadMediaFile({
        file,
        displayName: `تصویر پروفایل ${form.fullName || file.name}`,
        category: 'profiles',
        altText: `عکس پروفایل ${form.fullName}`,
        isPrivate: false,
      });
      if (asset) {
        setForm(prev => ({ ...prev, avatarUrl: asset.url }));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در آپلود عکس پروفایل', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPerson) {
        await updatePerson(editingPerson.id, form);
      } else {
        await addPerson(form);
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات عضو', 'error');
    }
  };

  const handleDelete = async (p: PersonProfile) => {
    const ok = await confirmAction({
      title: 'حذف پروفایل عمومی',
      message: `آیا از حذف پروفایل «${p.fullName}» اطمینان دارید؟ حساب کاربری و احراز هویت او تغییر نمی‌کند.`,
      destructive: true,
    });
    if (!ok) return;
    try {
      await deletePerson(p.id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در حذف پروفایل', 'error');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۲ مدیریت اعضای علمی و پژوهشگران</h3>
              <p className="text-xs text-gray-500">تفکیک پروفایل عمومی از حساب کاربری، بارگذاری تصویر و اتصال به هسته‌های علمی.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="bg-[#142B4A] hover:bg-[#244A70] text-white px-4 py-2.5 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            افزودن فرد جدید
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
              <tr>
                <th className="py-3 px-4">پروفایل</th>
                <th className="py-3 px-4">نام و نام خانوادگی</th>
                <th className="py-3 px-4">سمت سازمانی / عنوان</th>
                <th className="py-3 px-4">دسته علمی</th>
                <th className="py-3 px-4">هسته مرتبط</th>
                <th className="py-3 px-4">وضعیت عمومی</th>
                <th className="py-3 px-4 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {people.map(p => {
                const center = researchCenters.find(rc => p.researchCenterIds.includes(rc.id));
                return (
                  <tr key={p.id} className="hover:bg-gray-50/50 transition">
                    <td className="py-3 px-4">
                      <img src={p.avatarUrl} alt={p.fullName} className="w-10 h-10 rounded-full object-cover border border-gray-200" />
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900">{p.fullName}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-blue-600">{p.organizationalRole}</span>
                      <span className="block text-gray-400 text-[11px]">{p.academicTitle}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full font-medium">
                        {categoryLabels[p.category]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{center ? center.title : 'عمومی'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {p.isActive ? 'فعال و نمایشی' : 'غیرفعال'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center space-x-2 space-x-reverse">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(p)}
                        className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition cursor-pointer"
                        title="ویرایش"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(p)}
                        className="p-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition cursor-pointer"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full cursor-pointer"
              aria-label="بستن"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#142B4A]">
              {editingPerson ? 'ویرایش مشخصات عضو علمی' : 'افزودن عضو علمی جدید'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="flex items-center gap-4 bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <img src={form.avatarUrl} alt={form.fullName} className="w-16 h-16 rounded-full object-cover border border-gray-300" />
                <div className="space-y-1.5 flex-1">
                  <label className="font-semibold text-gray-700 block">آپلود مستقیم عکس پروفایل (JPG, PNG, WEBP)</label>
                  <label className="inline-flex items-center gap-1.5 bg-[#142B4A] text-white px-3.5 py-2 rounded-xl cursor-pointer hover:bg-[#244A70]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'در حال آپلود...' : 'انتخاب فایل تصویر'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={e => void handleAvatarUpload(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">نام و نام خانوادگی</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={e => setForm({ ...form, fullName: e.target.value })}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">آدرس URL تصویر پروفایل</label>
                  <input
                    type="text"
                    value={form.avatarUrl}
                    onChange={e => setForm({ ...form, avatarUrl: e.target.value })}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">عنوان علمی</label>
                  <input
                    type="text"
                    value={form.academicTitle}
                    onChange={e => setForm({ ...form, academicTitle: e.target.value })}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">سمت سازمانی</label>
                  <input
                    type="text"
                    value={form.organizationalRole}
                    onChange={e => setForm({ ...form, organizationalRole: e.target.value })}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">دسته‌بندی افراد</label>
                  <select
                    value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value as PersonCategory })}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                  >
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">هسته علمی مرتبط</label>
                  <select
                    value={form.researchCenterIds[0] ?? ''}
                    onChange={e => setForm({ ...form, researchCenterIds: e.target.value ? [e.target.value] : [] })}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                  >
                    {researchCenters.map(rc => (
                      <option key={rc.id} value={rc.id}>{rc.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">بیوگرافی کوتاه</label>
                <textarea
                  rows={2}
                  value={form.shortBio}
                  onChange={e => setForm({ ...form, shortBio: e.target.value })}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-gray-700">رزومه علمی خلاصه</label>
                <textarea
                  rows={2}
                  value={form.cvSummary}
                  onChange={e => setForm({ ...form, cvSummary: e.target.value })}
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-gray-700">ایمیل سازمانی عمومی</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl"
                  />
                </div>
                <div className="flex items-center gap-3 pt-6">
                  <input
                    type="checkbox"
                    id="showEmail"
                    checked={form.showEmail}
                    onChange={e => setForm({ ...form, showEmail: e.target.checked })}
                    className="w-4 h-4 rounded text-[#142B4A]"
                  />
                  <label htmlFor="showEmail" className="font-semibold text-gray-700">نمایش عمومی ایمیل در سایت</label>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={form.isActive}
                  onChange={e => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-[#142B4A]"
                />
                <label htmlFor="isActive" className="font-semibold text-gray-700">نمایش فعال در سایت عمومی</label>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-xl font-semibold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="bg-[#142B4A] hover:bg-[#244A70] text-white px-5 py-2 rounded-xl font-semibold shadow flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> ذخیره اطلاعات فرد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
