import React, { useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useAuth } from '../../context/AuthContext';
import type { PersonProfile } from '../../types/cms';
import {
  Building2,
  Search,
  Phone,
  Mail,
  MapPin,
  ArrowLeft,
  ShieldCheck,
  Menu as MenuIcon,
  X,
  LogIn,
  BookOpen,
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
    setWorkspaceArea,
    appearance,
  } = useCMS();
  const { user, logout } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeModalPerson, setActiveModalPerson] = useState<PersonProfile | null>(null);

  const publicMenus = menus.filter(m => m.isEnabled && (m.targetGroup === 'public' || m.targetGroup === 'both'));

  const orderedSections = [...sections].sort((a, b) => {
    const indexA = homepage.sectionOrder.indexOf(a.id);
    const indexB = homepage.sectionOrder.indexOf(b.id);
    if (indexA === -1 && indexB === -1) return a.displayOrder - b.displayOrder;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPeople = people.filter(p => {
    if (!p.isActive) return false;
    const catMatch = selectedCategory === 'all' || p.category === selectedCategory;
    if (!normalizedQuery) return catMatch;
    return (
      catMatch &&
      (p.fullName.toLowerCase().includes(normalizedQuery) ||
        p.specialty.toLowerCase().includes(normalizedQuery) ||
        p.organizationalRole.toLowerCase().includes(normalizedQuery))
    );
  });

  const filteredCenters = normalizedQuery
    ? researchCenters.filter(
        c =>
          c.title.toLowerCase().includes(normalizedQuery) ||
          c.description.toLowerCase().includes(normalizedQuery)
      )
    : researchCenters;

  const filteredAnnouncements = normalizedQuery
    ? announcements.filter(
        a =>
          a.title.toLowerCase().includes(normalizedQuery) ||
          a.content.toLowerCase().includes(normalizedQuery)
      )
    : announcements;

  const hasCmsRole = Boolean(
    user?.permissions.manageIdentity ||
      user?.permissions.managePeople ||
      user?.permissions.manageSections ||
      user?.permissions.manageHomepage ||
      user?.permissions.manageMedia ||
      user?.permissions.manageMenus ||
      user?.permissions.manageAnnouncements ||
      user?.permissions.manageAppearance ||
      user?.permissions.manageUsersAndRoles
  );

  return (
    <div
      className="min-h-screen bg-[#F5F7FA] text-[#263445] font-['Vazirmatn'] flex flex-col"
      dir="rtl"
    >
      {/* Top Portal Bar */}
      <div className="bg-[#142B4A] text-white text-xs py-2 px-4 flex flex-wrap justify-between items-center gap-2 shadow-inner">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>{identity.siteTitle}</span>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="text-gray-300 hidden sm:inline">کاربر: {user.fullName}</span>
              <button
                type="button"
                onClick={() => setWorkspaceArea('research')}
                className="bg-emerald-600 hover:bg-emerald-700 px-3 py-1 rounded text-white font-medium transition flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                سامانه پژوهشی
              </button>
              {hasCmsRole && (
                <button
                  type="button"
                  onClick={() => setWorkspaceArea('cms')}
                  className="bg-white/15 hover:bg-white/25 px-3 py-1 rounded text-white font-medium transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  پنل مدیریت (CMS)
                </button>
              )}
              <button
                type="button"
                onClick={() => void logout()}
                className="bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded text-gray-200 transition cursor-pointer"
              >
                خروج
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setWorkspaceArea('auth')}
              className="bg-white/15 hover:bg-white/25 px-3 py-1 rounded text-white font-medium transition flex items-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              ورود / ثبت‌نام در سامانه
            </button>
          )}
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={identity.logoUrl}
              alt={identity.shortName}
              className="w-12 h-12 object-contain rounded-lg border border-gray-100 p-1"
            />
            <div>
              <h1 className="font-bold text-base sm:text-lg text-[#142B4A] leading-tight">{identity.fullName}</h1>
              <p className="text-xs text-gray-500 line-clamp-1">{identity.siteSubtitle}</p>
            </div>
          </div>

          <nav aria-label="منوی اصلی سایت" className="hidden md:flex items-center gap-6">
            {publicMenus.map(menu => (
              <a
                key={menu.id}
                href={`#${menu.path.replace(/^\//, '') || 'top'}`}
                className="text-sm font-medium text-gray-700 hover:text-[#142B4A] transition py-2 border-b-2 border-transparent hover:border-[#142B4A]"
              >
                {menu.title}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {homepage.enableGlobalSearch && (
              <div className="relative hidden lg:block w-52">
                <input
                  type="text"
                  placeholder="جستجو در اساتید و مراکز..."
                  aria-label="جستجوی سراسری"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-100 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              </div>
            )}
            <button
              type="button"
              onClick={() => setWorkspaceArea(user ? 'research' : 'auth')}
              className="bg-[#142B4A] hover:bg-[#244A70] text-white px-4 py-2 rounded-lg text-xs font-semibold shadow transition cursor-pointer"
            >
              {user ? 'کارتابل پژوهشی' : 'ورود پژوهشگران'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-gray-700 hover:text-[#142B4A]"
              aria-label="منوی موبایل"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-gray-200 px-4 pt-2 pb-4 space-y-2">
            {publicMenus.map(menu => (
              <a
                key={menu.id}
                href={`#${menu.path.replace(/^\//, '') || 'top'}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-gray-700 hover:text-[#142B4A]"
              >
                {menu.title}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Hero Banner */}
      <section
        id="top"
        className="relative text-white py-20 px-4 overflow-hidden"
        style={{ backgroundColor: appearance.primaryColor || '#142B4A' }}
      >
        <div className="absolute inset-0 z-0 opacity-25">
          <img src={homepage.backgroundImageUrl} alt="تصویر پس‌زمینه مؤسسه" className="w-full h-full object-cover" />
        </div>
        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-6">
          <span className="inline-block bg-emerald-500/20 text-emerald-300 px-4 py-1.5 rounded-full text-xs font-medium border border-emerald-500/30">
            {identity.shortName} • پورتال رسمی پژوهشگاه
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">{homepage.headline}</h2>
          <p className="text-gray-200 text-sm sm:text-base max-w-3xl mx-auto leading-relaxed">{homepage.subheadline}</p>
          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <a
              href="#announcements"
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

      <main className="flex-1">
        {orderedSections.map(section => {
          if (!section.isEnabled || appearance.visibleSections[section.id] === false) return null;

          switch (section.key) {
            case 'introduction':
              return (
                <section key={section.id} id="about" className="py-16 px-4 bg-white border-b border-gray-100">
                  <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    <div className="space-y-6">
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">معرفی مؤسسه</span>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#142B4A]">{section.title}</h3>
                      <p className="text-sm sm:text-base text-gray-600 leading-relaxed">{identity.introduction}</p>
                      <p className="text-sm text-gray-500">{section.textContent}</p>
                    </div>
                    <div className="relative">
                      <img
                        src={section.imageUrl}
                        alt={section.title}
                        className="rounded-2xl shadow-xl w-full h-[360px] object-cover border border-gray-100"
                      />
                    </div>
                  </div>
                </section>
              );

            case 'research_centers':
              return (
                <section key={section.id} id="centers" className="py-16 px-4 bg-[#F5F7FA]">
                  <div className="max-w-7xl mx-auto space-y-12">
                    <div className="text-center space-y-3">
                      <span className="text-xs font-bold text-blue-600">پژوهشکده‌ها</span>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#142B4A]">{section.title}</h3>
                      <p className="text-sm text-gray-600 max-w-2xl mx-auto">{section.subtitle}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      {filteredCenters.map(center => (
                        <div
                          key={center.id}
                          className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition flex flex-col"
                        >
                          <img src={center.imageUrl} alt={center.title} className="w-full h-48 object-cover" />
                          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                            <div className="space-y-2">
                              <span className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded font-semibold">{center.code}</span>
                              <h4 className="font-bold text-lg text-[#142B4A]">{center.title}</h4>
                              <p className="text-xs text-gray-600 leading-relaxed">{center.description}</p>
                            </div>
                            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                              <span>{center.membersCount} عضو ثبت‌شده</span>
                              <button
                                type="button"
                                onClick={() => setWorkspaceArea(user ? 'research' : 'auth')}
                                className="text-blue-600 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                پروژه‌ها و ارسال مقاله <ArrowLeft className="w-3.5 h-3.5" />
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
                <section key={section.id} id="people" className="py-16 px-4 bg-white">
                  <div className="max-w-7xl mx-auto space-y-10">
                    <div className="text-center space-y-3">
                      <span className="text-xs font-bold text-blue-600">اعضای علمی</span>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#142B4A]">{section.title}</h3>
                      <p className="text-sm text-gray-600 max-w-2xl mx-auto">{section.subtitle}</p>

                      <div className="flex flex-wrap justify-center gap-2 pt-4">
                        {[
                          { id: 'all', label: 'همه اعضا' },
                          { id: 'directors', label: 'مدیران و رؤسا' },
                          { id: 'faculty', label: 'هیئت علمی' },
                          { id: 'researchers', label: 'پژوهشگران' },
                        ].map(cat => (
                          <button
                            key={cat.id}
                            type="button"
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
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => setActiveModalPerson(person)}
                          className="bg-[#F5F7FA] rounded-2xl p-5 border border-gray-200 hover:shadow-lg transition cursor-pointer flex flex-col items-center text-center space-y-4"
                        >
                          <img
                            src={person.avatarUrl}
                            alt={person.fullName}
                            className="w-24 h-24 rounded-full object-cover border-2 border-white shadow"
                          />
                          <div className="space-y-1">
                            <h4 className="font-bold text-base text-[#142B4A]">{person.fullName}</h4>
                            <p className="text-xs text-blue-600 font-medium">{person.organizationalRole}</p>
                            <p className="text-xs text-gray-500">{person.academicTitle}</p>
                          </div>
                          <p className="text-xs text-gray-600 line-clamp-2">{person.shortBio}</p>
                          <span className="pt-2 border-t border-gray-200 w-full text-xs text-blue-600 font-semibold">
                            مشاهده رزومه و پروفایل
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              );

            case 'announcements':
              return (
                <section key={section.id} id="announcements" className="py-16 px-4 bg-[#F5F7FA]">
                  <div className="max-w-7xl mx-auto space-y-10">
                    <div className="text-center space-y-3">
                      <span className="text-xs font-bold text-blue-600">رویدادها و فراخوان‌ها</span>
                      <h3 className="text-2xl sm:text-3xl font-bold text-[#142B4A]">{section.title}</h3>
                      <p className="text-sm text-gray-600">{section.subtitle}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {filteredAnnouncements.map(item => (
                        <div
                          key={item.id}
                          className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between space-y-4"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span
                                className={`text-xs px-3 py-1 rounded-full font-medium ${
                                  item.type === 'call' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {item.type === 'call' ? 'فراخوان پژوهشی' : 'اطلاعیه رسمی'}
                              </span>
                              <span className="text-xs text-gray-400">
                                {item.startDate} تا {item.endDate}
                              </span>
                            </div>
                            <h4 className="text-lg font-bold text-[#142B4A]">{item.title}</h4>
                            <p className="text-xs text-gray-600 leading-relaxed">{item.content}</p>
                          </div>
                          {item.type === 'call' && (
                            <button
                              type="button"
                              onClick={() => setWorkspaceArea(user ? 'research' : 'auth')}
                              className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 self-start cursor-pointer"
                            >
                              ارسال طرح پژوهشی در سامانه <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      <footer id="contact" className="bg-[#142B4A] text-white pt-12 pb-8 px-4 border-t border-gray-800">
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
                <li key={m.id}>
                  <a href={`#${m.path.replace(/^\//, '') || 'top'}`} className="hover:text-white transition">
                    {m.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <h5 className="font-semibold text-sm text-emerald-400">اطلاعات تماس</h5>
            <ul className="space-y-2 text-xs text-gray-300">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{identity.contactAddress}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{identity.phoneNumber}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{identity.officialEmail}</span>
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <h5 className="font-semibold text-sm text-emerald-400">شبکه‌های اجتماعی</h5>
            <div className="flex flex-wrap gap-2 text-gray-300">
              {identity.socialLinks.telegram && (
                <a href={identity.socialLinks.telegram} target="_blank" rel="noreferrer" className="hover:text-white bg-white/10 px-3 py-1.5 rounded-lg text-xs">
                  تلگرام
                </a>
              )}
              {identity.socialLinks.linkedin && (
                <a href={identity.socialLinks.linkedin} target="_blank" rel="noreferrer" className="hover:text-white bg-white/10 px-3 py-1.5 rounded-lg text-xs">
                  لینکدین
                </a>
              )}
              {identity.socialLinks.researchgate && (
                <a href={identity.socialLinks.researchgate} target="_blank" rel="noreferrer" className="hover:text-white bg-white/10 px-3 py-1.5 rounded-lg text-xs">
                  ریسرچ‌گیت
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 text-center text-xs text-gray-400">{identity.copyrightText}</div>
      </footer>

      {activeModalPerson && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setActiveModalPerson(null)}
              className="absolute left-4 top-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full cursor-pointer"
              aria-label="بستن پنجره"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-4">
              <img
                src={activeModalPerson.avatarUrl}
                alt={activeModalPerson.fullName}
                className="w-20 h-20 rounded-full object-cover border-2 border-blue-600 shadow"
              />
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
              {activeModalPerson.showEmail && activeModalPerson.email && (
                <div><strong className="text-gray-900 font-semibold">ایمیل سازمانی:</strong> {activeModalPerson.email}</div>
              )}
            </div>
            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModalPerson(null)}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                بستن پنجره
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
