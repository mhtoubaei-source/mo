import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { 
  Building2, 
  Users, 
  BookOpen, 
  Calendar, 
  Search, 
  Phone, 
  Mail, 
  MapPin, 
  ArrowLeft, 
  ShieldCheck, 
  FileText, 
  Award, 
  Globe, 
  Menu as MenuIcon, 
  X,
  ExternalLink,
  ChevronDown
} from 'lucide-react';

export const PublicSite: React.FC = () => {
  const { 
    identity, 
    sections, 
    homepage, 
    people, 
    researchCenters, 
    announcements, 
    menus, 
    setIsPublicView,
    appearance 
  } = useCMS();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeModalPerson, setActiveModalPerson] = useState<any>(null);

  // Filter public navigation menus
  const publicMenus = menus.filter(m => m.isEnabled && (m.targetGroup === 'public' || m.targetGroup === 'both'));

  // Sorted sections based on homepage sectionOrder
  const orderedSections = [...sections].sort((a, b) => {
    const indexA = homepage.sectionOrder.indexOf(a.id);
    const indexB = homepage.sectionOrder.indexOf(b.id);
    if (indexA === -1 && indexB === -1) return a.displayOrder - b.displayOrder;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });

  const filteredPeople = selectedCategory === 'all' 
    ? people.filter(p => p.isActive)
    : people.filter(p => p.isActive && p.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#263445] font-['Vazirmatn'] flex flex-col" dir="rtl">
      
      {/* Top CMS Switcher Bar */}
      <div className="bg-[#142B4A] text-white text-xs py-2 px-4 flex justify-between items-center shadow-inner">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>سامانه رسمی مؤسسه - حالت نمایش عمومی (سایت زنده)</span>
        </div>
        <button
          onClick={() => setIsPublicView(false)}
          className="bg-white/10 hover:bg-white/25 px-3 py-1 rounded text-white font-medium transition flex items-center gap-1.5 cursor-pointer"
        >
          <Building2 className="w-3.5 h-3.5" />
          ورود به پنل مدیریت محتوا (CMS)
        </button>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={identity.logoUrl} alt={identity.shortName} className="w-12 h-12 object-contain rounded-lg border border-gray-100 p-1" />
            <div>
              <h1 className="font-bold text-lg text-[#142B4A] leading-tight">{identity.fullName}</h1>
              <p className="text-xs text-gray-500">{identity.siteSubtitle}</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {publicMenus.map(menu => (
              <a
                key={menu.id}
                href={menu.path}
                className="text-sm font-medium text-gray-700 hover:text-[#142B4A] transition py-2 border-b-2 border-transparent hover:border-[#142B4A]"
              >
                {menu.title}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {homepage.enableGlobalSearch && (
              <div className="relative hidden lg:block w-48">
                <input
                  type="text"
                  placeholder="جستجو در مقالات و اساتید..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-100 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              </div>
            )}
            <a
              href="/user/dashboard"
              onClick={(e) => { e.preventDefault(); alert('ورود به سامانه کاربران و پژوهشگران'); }}
              className="bg-[#142B4A] hover:bg-[#244A70] text-white px-4 py-2 rounded-lg text-xs font-semibold shadow transition"
            >
              سامانه پژوهشگران
            </a>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-gray-700 hover:text-[#142B4A]"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-gray-200 px-4 pt-2 pb-4 space-y-2">
            {publicMenus.map(menu => (
              <a
                key={menu.id}
                href={menu.path}
                className="block py-2 text-sm font-medium text-gray-700 hover:text-[#142B4A]"
              >
                {menu.title}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Hero Banner Section */}
      <section className="relative bg-[#142B4A] text-white py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-25">
          <img src={homepage.backgroundImageUrl} alt="Hero Background" className="w-full h-full object-cover" />
        </div>
        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-6">
          <span className="inline-block bg-emerald-500/20 text-emerald-300 px-4 py-1.5 rounded-full text-xs font-medium border border-emerald-500/30">
            {identity.shortName} • سال ۱۴۰۵
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            {homepage.headline}
          </h2>
          <p className="text-gray-300 text-sm sm:text-base max-w-3xl mx-auto leading-relaxed">
            {homepage.subheadline}
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <a
              href={homepage.ctaLink}
              onClick={(e) => { e.preventDefault(); alert('هدایت به بخش فراخوان‌های پژوهشی فعال'); }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-semibold text-sm shadow-lg transition flex items-center gap-2"
            >
              {homepage.ctaText}
              <ArrowLeft className="w-4 h-4" />
            </a>
            <a
              href="#centers"
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-6 py-3 rounded-xl font-semibold text-sm transition"
            >
              آشنایی با پژوهشکده‌ها
            </a>
          </div>
        </div>
      </section>

      {/* Dynamic Sections Rendered according to Homepage Order and Appearance */}
      <main className="flex-1">
        {orderedSections.map((section) => {
          if (!section.isEnabled || appearance.visibleSections[section.id] === false) return null;

          switch (section.key) {
            case 'introduction':
              return (
                <section key={section.id} className="py-16 px-4 bg-white border-b border-gray-100">
                  <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    <div className="space-y-6">
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">معرفی مؤسسه</span>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#142B4A]">{section.title}</h3>
                      <p className="text-sm sm:text-base text-gray-600 leading-relaxed">{identity.introduction}</p>
                      <p className="text-sm text-gray-500">{section.textContent}</p>
                      <div className="grid grid-cols-2 gap-4 pt-4">
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                          <span className="block text-2xl font-bold text-[#142B4A]">۵۰۰+</span>
                          <span className="text-xs text-gray-500">مقاله ISI و علمی-پژوهشی</span>
                        </div>
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                          <span className="block text-2xl font-bold text-[#142B4A]">۱۵۰+</span>
                          <span className="text-xs text-gray-500">پژوهشگر و استاد برجسته</span>
                        </div>
                      </div>
                    </div>
                    <div className="relative">
                      <img src={section.imageUrl} alt={section.title} className="rounded-2xl shadow-xl w-full h-[380px] object-cover border border-gray-100" />
                    </div>
                  </div>
                </section>
              );

            case 'research_centers':
              return (
                <section key={section.id} id="centers" className="py-16 px-4 bg-[#F5F7FA]">
                  <div className="max-w-7xl mx-auto space-y-12">
                    <div className="text-center space-y-3">
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">پژوهشکده‌ها</span>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#142B4A]">{section.title}</h3>
                      <p className="text-sm text-gray-600 max-w-2xl mx-auto">{section.subtitle}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      {researchCenters.map(center => (
                        <div key={center.id} className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition flex flex-col">
                          <img src={center.imageUrl} alt={center.title} className="w-full h-48 object-cover" />
                          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                            <div className="space-y-2">
                              <span className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded font-semibold">{center.code}</span>
                              <h4 className="font-bold text-lg text-[#142B4A]">{center.title}</h4>
                              <p className="text-xs text-gray-600 leading-relaxed">{center.description}</p>
                            </div>
                            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                              <span>{center.membersCount} پژوهشگر فعال</span>
                              <button onClick={() => alert(`مشاهده جزئیات ${center.title}`)} className="text-blue-600 font-semibold hover:underline flex items-center gap-1">
                                اطلاعات بیشتر <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );

            case 'people_directory':
              return (
                <section key={section.id} className="py-16 px-4 bg-white">
                  <div className="max-w-7xl mx-auto space-y-10">
                    <div className="text-center space-y-3">
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">اعضای علمی</span>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#142B4A]">{section.title}</h3>
                      <p className="text-sm text-gray-600 max-w-2xl mx-auto">{section.subtitle}</p>

                      {/* Category filter pills */}
                      <div className="flex flex-wrap justify-center gap-2 pt-4">
                        {[
                          { id: 'all', label: 'همه اعضا' },
                          { id: 'directors', label: 'مدیران و رؤسا' },
                          { id: 'faculty', label: 'هیئت علمی' },
                          { id: 'researchers', label: 'پژوهشگران' }
                        ].map(cat => (
                          <button
                            key={cat.id}
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                              selectedCategory === cat.id 
                                ? 'bg-[#142B4A] text-white shadow' 
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {filteredPeople.map(person => (
                        <div 
                          key={person.id} 
                          onClick={() => setActiveModalPerson(person)}
                          className="bg-[#F5F7FA] rounded-2xl p-5 border border-gray-200 hover:shadow-lg transition cursor-pointer flex flex-col items-center text-center space-y-4"
                        >
                          <img src={person.avatarUrl} alt={person.fullName} className="w-24 h-24 rounded-full object-cover border-2 border-white shadow" />
                          <div className="space-y-1">
                            <h4 className="font-bold text-base text-[#142B4A]">{person.fullName}</h4>
                            <p className="text-xs text-blue-600 font-medium">{person.organizationalRole}</p>
                            <p className="text-xs text-gray-500">{person.academicTitle}</p>
                          </div>
                          <p className="text-xs text-gray-600 line-clamp-2">{person.shortBio}</p>
                          <div className="pt-2 border-t border-gray-200 w-full flex justify-center text-xs text-blue-600 font-semibold">
                            مشاهده رزومه و پروفایل
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );

            case 'announcements':
              return (
                <section key={section.id} className="py-16 px-4 bg-[#F5F7FA]">
                  <div className="max-w-7xl mx-auto space-y-10">
                    <div className="text-center space-y-3">
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">رویدادها و اخبار</span>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#142B4A]">{section.title}</h3>
                      <p className="text-sm text-gray-600">{section.subtitle}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {announcements.map(item => (
                        <div key={item.id} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between space-y-4">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className={`text-xs px-3 py-1 rounded-full font-medium ${item.type === 'call' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                                {item.type === 'call' ? 'فراخوان پژوهشی' : 'اطلاعیه رسمی'}
                              </span>
                              <span className="text-xs text-gray-400">تاریخ: {item.startDate}</span>
                            </div>
                            <h4 className="text-lg font-bold text-[#142B4A]">{item.title}</h4>
                            <p className="text-xs text-gray-600 leading-relaxed">{item.content}</p>
                          </div>
                          <button onClick={() => alert(`مشاهده کامل اطلاعیه: ${item.title}`)} className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 self-start">
                            ادامه مطلب و جزئیات <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              );

            default:
              return (
                <section key={section.id} className="py-12 px-4 bg-white border-b border-gray-100">
                  <div className="max-w-7xl mx-auto text-center space-y-3">
                    <h3 className="text-xl font-bold text-[#142B4A]">{section.title}</h3>
                    <p className="text-sm text-gray-600 max-w-xl mx-auto">{section.description}</p>
                    <p className="text-xs text-gray-400">{section.textContent}</p>
                  </div>
                </section>
              );
          }
        })}
      </main>

      {/* Footer */}
      <footer className="bg-[#142B4A] text-white pt-12 pb-8 px-4 border-t border-gray-800">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-gray-800">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img src={identity.logoUrl} alt={identity.shortName} className="w-10 h-10 object-contain rounded bg-white p-1" />
              <span className="font-bold text-base">{identity.shortName}</span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">{identity.footerText}</p>
          </div>
          <div className="space-y-3">
            <h5 className="font-semibold text-sm text-emerald-400">دسترسی سریع</h5>
            <ul className="space-y-2 text-xs text-gray-300">
              {publicMenus.slice(0, 5).map(m => (
                <li key={m.id}><a href={m.path} className="hover:text-white transition">{m.title}</a></li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <h5 className="font-semibold text-sm text-emerald-400">اطلاعات تماس</h5>
            <ul className="space-y-2 text-xs text-gray-300">
              <li className="flex items-start gap-2"><MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /><span>{identity.contactAddress}</span></li>
              <li className="flex items-center gap-2"><Phone className="w-4 h-4 text-emerald-400 shrink-0" /><span>{identity.phoneNumber}</span></li>
              <li className="flex items-center gap-2"><Mail className="w-4 h-4 text-emerald-400 shrink-0" /><span>{identity.officialEmail}</span></li>
            </ul>
          </div>
          <div className="space-y-3">
            <h5 className="font-semibold text-sm text-emerald-400">شبکه‌های اجتماعی</h5>
            <div className="flex gap-3 text-gray-300">
              {identity.socialLinks.telegram && <a href={identity.socialLinks.telegram} className="hover:text-white bg-white/10 p-2 rounded-lg text-xs">تلگرام</a>}
              {identity.socialLinks.linkedin && <a href={identity.socialLinks.linkedin} className="hover:text-white bg-white/10 p-2 rounded-lg text-xs">لینکدین</a>}
              {identity.socialLinks.researchgate && <a href={identity.socialLinks.researchgate} className="hover:text-white bg-white/10 p-2 rounded-lg text-xs">ریسرچ‌گیت</a>}
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 text-center text-xs text-gray-400">
          {identity.copyrightText}
        </div>
      </footer>

      {/* Person Profile Detail Modal */}
      {activeModalPerson && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <button onClick={() => setActiveModalPerson(null)} className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full">
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-4">
              <img src={activeModalPerson.avatarUrl} alt={activeModalPerson.fullName} className="w-20 h-20 rounded-full object-cover border-2 border-blue-600 shadow" />
              <div>
                <h3 className="text-xl font-bold text-[#142B4A]">{activeModalPerson.fullName}</h3>
                <p className="text-xs text-blue-600 font-semibold">{activeModalPerson.organizationalRole}</p>
                <p className="text-xs text-gray-500">{activeModalPerson.academicTitle}</p>
              </div>
            </div>
            <div className="space-y-3 text-xs text-gray-700">
              <div><strong className="text-gray-900 font-semibold">حوزه تخصصی:</strong> {activeModalPerson.specialty}</div>
              <div><strong className="text-gray-900 font-semibold">حوزه‌های پژوهشی:</strong> {activeModalPerson.researchInterests.join('، ')}</div>
              <div><strong className="text-gray-900 font-semibold">بیوگرافی کوتاه:</strong> {activeModalPerson.shortBio}</div>
              <div><strong className="text-gray-900 font-semibold">رزومه علمی:</strong> {activeModalPerson.cvSummary}</div>
              {activeModalPerson.showEmail && (
                <div><strong className="text-gray-900 font-semibold">ایمیل سازمانی:</strong> {activeModalPerson.email}</div>
              )}
            </div>
            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button onClick={() => setActiveModalPerson(null)} className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-5 py-2 rounded-xl text-xs font-semibold">
                بستن پنجره
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
