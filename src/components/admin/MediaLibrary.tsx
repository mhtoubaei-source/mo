import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { Image, Upload, Trash2, Search, FileText, CheckCircle2 } from 'lucide-react';

export const MediaLibrary: React.FC = () => {
  const { mediaAssets, uploadMediaAsset, deleteMediaAsset } = useCMS();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const [uploadForm, setUploadForm] = useState({
    displayName: '',
    category: 'profiles' as any,
    url: '',
    altText: '',
    isPrivate: false
  });

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.url || !uploadForm.displayName) {
      alert('لطفاً عنوان و آدرس تصویر را وارد نمایید.');
      return;
    }
    uploadMediaAsset({
      name: uploadForm.displayName.replace(/\s+/g, '-').toLowerCase() + '.jpg',
      url: uploadForm.url,
      category: uploadForm.category,
      displayName: uploadForm.displayName,
      fileSize: '۵۱۲ کیلوبایت',
      mimeType: 'image/jpeg',
      altText: uploadForm.altText || uploadForm.displayName,
      isPrivate: uploadForm.isPrivate
    });
    setUploadForm({ displayName: '', category: 'profiles', url: '', altText: '', isPrivate: false });
    alert('فایل رسانه با موفقیت در کتابخانه بارگذاری شد.');
  };

  const filteredMedia = mediaAssets.filter(m => {
    const matchesSearch = m.displayName.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategory === 'all' || m.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Image className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۵ کتابخانه رسانه و تصاویر (Media Library)</h3>
              <p className="text-xs text-gray-500">بارگذاری امن تصاویر، مدیریت Alt Text، دسته‌بندی و کنترل دسترسی عمومی یا خصوصی فایل‌ها.</p>
            </div>
          </div>
        </div>

        {/* Upload Simulation Form */}
        <form onSubmit={handleUploadSubmit} className="bg-gray-50 p-5 rounded-2xl border border-gray-200 space-y-4">
          <h4 className="font-bold text-sm text-[#142B4A] flex items-center gap-2">
            <Upload className="w-4 h-4 text-amber-600" />
            افزودن تصویر یا فایل جدید
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">نام نمایشی فایل</label>
              <input
                type="text"
                placeholder="مثلا لوگوی جدید مؤسسه"
                value={uploadForm.displayName}
                onChange={e => setUploadForm({ ...uploadForm, displayName: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">دسته‌بندی</label>
              <select
                value={uploadForm.category}
                onChange={e => setUploadForm({ ...uploadForm, category: e.target.value as any })}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
              >
                <option value="profiles">پروفایل افراد</option>
                <option value="logos">لوگوها و نمادها</option>
                <option value="centers">پژوهشکده‌ها</option>
                <option value="articles">مقالات و نشریه</option>
                <option value="headers">هدر و بنر</option>
                <option value="documents">اسناد خصوصی</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">آدرس URL تصویر</label>
              <input
                type="text"
                placeholder="https://..."
                value={uploadForm.url}
                onChange={e => setUploadForm({ ...uploadForm, url: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">متن جایگزین (Alt Text)</label>
              <input
                type="text"
                placeholder="توضیح تصویر برای سئو"
                value={uploadForm.altText}
                onChange={e => setUploadForm({ ...uploadForm, altText: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
              />
            </div>
          </div>
          <div className="flex justify-between items-center pt-2">
            <div className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                id="isPrivate"
                checked={uploadForm.isPrivate}
                onChange={e => setUploadForm({ ...uploadForm, isPrivate: e.target.checked })}
                className="w-4 h-4 rounded text-[#142B4A]"
              />
              <label htmlFor="isPrivate" className="font-semibold text-gray-700">ذخیره در پوشه خصوصی (نیازمند احراز هویت)</label>
            </div>
            <button
              type="submit"
              className="bg-[#142B4A] hover:bg-[#244A70] text-white px-5 py-2 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              بارگذاری فایل
            </button>
          </div>
        </form>

        {/* Filter and Search */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-2">
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              placeholder="جستجو در رسانه‌ها..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-xl"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" />
          </div>

          <div className="flex gap-2">
            {['all', 'profiles', 'logos', 'centers', 'headers'].map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${selectedCategory === cat ? 'bg-[#142B4A] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {cat === 'all' ? 'همه' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Media Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredMedia.map(item => (
            <div key={item.id} className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="relative h-40 rounded-xl overflow-hidden bg-white border border-gray-100">
                  <img src={item.url} alt={item.altText} className="w-full h-full object-cover" />
                  {item.isPrivate && (
                    <span className="absolute top-2 right-2 bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full font-semibold shadow">
                      خصوصی
                    </span>
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-xs text-[#142B4A] truncate">{item.displayName}</h4>
                  <p className="text-[11px] text-gray-500">{item.fileSize} • {item.uploadedAt}</p>
                </div>
              </div>
              <div className="pt-2 border-t border-gray-200 flex justify-between items-center text-xs">
                <span className="text-gray-400 text-[10px]">{item.category}</span>
                <button
                  onClick={() => { if (confirm('آیا از حذف این فایل اطمینان دارید؟')) deleteMediaAsset(item.id); }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="حذف فایل"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
