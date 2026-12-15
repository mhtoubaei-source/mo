import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import { apiRequest } from '../../services/api';
import type { MediaCategory } from '../../types/cms';
import { Image, Upload, Trash2, Search, Download, Lock } from 'lucide-react';

export const MediaLibrary: React.FC = () => {
  const { mediaAssets, uploadMediaFile, deleteMediaAsset } = useCMS();
  const { showToast, confirmAction } = useToast();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [category, setCategory] = useState<MediaCategory>('profiles');
  const [altText, setAltText] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('لطفاً یک فایل معتبر (JPG, PNG, WEBP یا PDF) انتخاب کنید.', 'error');
      return;
    }
    setUploading(true);
    try {
      await uploadMediaFile({
        file: selectedFile,
        displayName: displayName.trim() || selectedFile.name,
        category,
        altText: altText.trim() || displayName.trim() || selectedFile.name,
        isPrivate,
      });
      setSelectedFile(null);
      setDisplayName('');
      setAltText('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در بارگذاری فایل', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const ok = await confirmAction({
      title: 'حذف فایل از فضای ذخیره‌سازی',
      message: `آیا از حذف «${name}» اطمینان دارید؟ در صورت استفاده در پرونده‌های پژوهشی یا اطلاعیه‌ها، حذف مسدود می‌شود.`,
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteMediaAsset(id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'امکان حذف فایل وجود ندارد.', 'error');
    }
  };

  const handleDownloadPrivate = async (id: string) => {
    try {
      const res = await apiRequest<{ url: string }>(`/api/media/private/${id}/signed-url`, {
        method: 'POST',
      });
      const link = document.createElement('a');
      link.href = res.url;
      link.download = '';
      link.click();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در دریافت لینک امن دانلود', 'error');
    }
  };

  const filteredMedia = mediaAssets.filter(m => {
    const matchesSearch = m.displayName.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategory === 'all' || m.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Image className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۵ کتابخانه رسانه و امنیت فایل‌ها</h3>
              <p className="text-xs text-gray-500">آپلود واقعی با بررسی باینری فایل (Magic Bytes)، تفکیک فضای عمومی و خصوصی و لینک دانلود امضاشده.</p>
            </div>
          </div>
        </div>

        {/* Real Multipart Upload Form */}
        <form onSubmit={handleUploadSubmit} className="bg-gray-50 p-5 rounded-2xl border border-gray-200 space-y-4">
          <h4 className="font-bold text-sm text-[#142B4A] flex items-center gap-2">
            <Upload className="w-4 h-4 text-amber-600" />
            بارگذاری فایل جدید در سرور (حداکثر ۵ مگابایت برای تصاویر، ۱۵ مگابایت برای PDF)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1">
              <label htmlFor="media-file" className="font-semibold text-gray-700">انتخاب فایل</label>
              <input
                id="media-file"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                onChange={e => setSelectedFile(e.target.files?.[0] ?? null)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="media-name" className="font-semibold text-gray-700">نام نمایشی</label>
              <input
                id="media-name"
                type="text"
                placeholder="مثلاً لوگوی رسمی مؤسسه"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="media-cat" className="font-semibold text-gray-700">دسته‌بندی</label>
              <select
                id="media-cat"
                value={category}
                onChange={e => setCategory(e.target.value as MediaCategory)}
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
              <label htmlFor="media-alt" className="font-semibold text-gray-700">متن جایگزین (Alt Text)</label>
              <input
                id="media-alt"
                type="text"
                placeholder="توضیح تصویر برای دسترس‌پذیری"
                value={altText}
                onChange={e => setAltText(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={e => setIsPrivate(e.target.checked)}
                className="w-4 h-4 rounded text-[#142B4A]"
              />
              ذخیره در فضای خصوصی (دسترسی فقط با احراز هویت و لینک موقت امضاشده)
            </label>
            <button
              type="submit"
              disabled={uploading}
              className="bg-[#142B4A] hover:bg-[#244A70] text-white px-5 py-2 rounded-xl text-xs font-semibold shadow transition flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'در حال بررسی و آپلود...' : 'بارگذاری ایمن فایل'}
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

          <div className="flex flex-wrap gap-2">
            {['all', 'profiles', 'logos', 'centers', 'headers', 'documents', 'manuscripts'].map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  selectedCategory === cat ? 'bg-[#142B4A] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat === 'all' ? 'همه' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Media Grid */}
        {filteredMedia.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-2xl">
            فایلی برای نمایش وجود ندارد. فایل جدیدی بارگذاری کنید.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredMedia.map(item => (
              <div key={item.id} className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="relative h-40 rounded-xl overflow-hidden bg-white border border-gray-100 flex items-center justify-center">
                    {item.isPrivate ? (
                      <div className="text-center p-4 space-y-2">
                        <Lock className="w-8 h-8 text-red-500 mx-auto" />
                        <span className="block text-[11px] font-semibold text-gray-700">فایل محافظت‌شده خصوصی</span>
                        <span className="block text-[10px] text-gray-400">{item.mimeType}</span>
                      </div>
                    ) : item.mimeType.startsWith('image/') ? (
                      <img src={item.url} alt={item.altText} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs font-mono text-gray-500">{item.mimeType}</span>
                    )}
                    {item.isPrivate && (
                      <span className="absolute top-2 right-2 bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-full font-semibold shadow">
                        خصوصی
                      </span>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-[#142B4A] truncate">{item.displayName}</h4>
                    <p className="text-[11px] text-gray-500">
                      {item.fileSize} • {new Date(item.uploadedAt).toLocaleDateString('fa-IR')}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 flex justify-between items-center text-xs">
                  <span className="text-gray-400 text-[10px]">{item.category}</span>
                  <div className="flex items-center gap-1">
                    {item.isPrivate && (
                      <button
                        type="button"
                        onClick={() => void handleDownloadPrivate(item.id)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                        title="دانلود با لینک امضاشده"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id, item.displayName)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                      title="حذف فایل"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
