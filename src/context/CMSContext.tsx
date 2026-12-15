import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  InstitutionalIdentity, 
  PersonProfile, 
  ResearchCenter, 
  SiteSection, 
  HomepageConfig, 
  MediaAsset, 
  MenuItem, 
  Announcement, 
  AppearanceSettings, 
  CustomLabels, 
  AuditLogEntry, 
  VersionSnapshot,
  UserRole,
  CMSPermissions
} from '../types/cms';
import { 
  initialIdentity, 
  initialPeople, 
  initialResearchCenters, 
  initialSections, 
  initialHomepageConfig, 
  initialMediaAssets, 
  initialMenus, 
  initialAnnouncements, 
  initialAppearance, 
  initialAuditLogs, 
  initialSnapshots 
} from '../data/initialData';

interface CMSContextType {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  permissions: CMSPermissions;
  identity: InstitutionalIdentity;
  updateIdentity: (newIdentity: Partial<InstitutionalIdentity>) => void;
  people: PersonProfile[];
  addPerson: (person: Omit<PersonProfile, 'id'>) => void;
  updatePerson: (id: string, updates: Partial<PersonProfile>) => void;
  deletePerson: (id: string) => void;
  researchCenters: ResearchCenter[];
  sections: SiteSection[];
  updateSection: (id: string, updates: Partial<SiteSection>) => void;
  reorderSections: (newOrderIds: string[]) => void;
  homepage: HomepageConfig;
  updateHomepage: (updates: Partial<HomepageConfig>) => void;
  mediaAssets: MediaAsset[];
  uploadMediaAsset: (asset: Omit<MediaAsset, 'id' | 'uploadedAt'>) => void;
  deleteMediaAsset: (id: string) => void;
  menus: MenuItem[];
  saveMenu: (menu: MenuItem) => void;
  deleteMenu: (id: string) => void;
  announcements: Announcement[];
  saveAnnouncement: (announcement: Announcement | Omit<Announcement, 'id'>) => void;
  deleteAnnouncement: (id: string) => void;
  appearance: AppearanceSettings;
  updateAppearance: (updates: Partial<AppearanceSettings>) => void;
  customLabels: CustomLabels;
  updateLabel: (key: string, value: string) => void;
  auditLogs: AuditLogEntry[];
  snapshots: VersionSnapshot[];
  createDraftSnapshot: (summary: string) => void;
  publishChanges: () => void;
  rollbackSnapshot: (snapshotId: string) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isPublicView: boolean;
  setIsPublicView: (val: boolean) => void;
  previewMode: boolean;
  setPreviewMode: (val: boolean) => void;
}

const CMSContext = createContext<CMSContextType | undefined>(undefined);

export const CMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRole, setCurrentRole] = useState<UserRole>('super_admin');
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isPublicView, setIsPublicView] = useState<boolean>(false);
  const [previewMode, setPreviewMode] = useState<boolean>(false);

  // Persistent state initialized from localStorage if available
  const [identity, setIdentity] = useState<InstitutionalIdentity>(() => {
    const saved = localStorage.getItem('sina_cms_identity');
    return saved ? JSON.parse(saved) : initialIdentity;
  });

  const [people, setPeople] = useState<PersonProfile[]>(() => {
    const saved = localStorage.getItem('sina_cms_people');
    return saved ? JSON.parse(saved) : initialPeople;
  });

  const [researchCenters] = useState<ResearchCenter[]>(() => {
    const saved = localStorage.getItem('sina_cms_centers');
    return saved ? JSON.parse(saved) : initialResearchCenters;
  });

  const [sections, setSections] = useState<SiteSection[]>(() => {
    const saved = localStorage.getItem('sina_cms_sections');
    return saved ? JSON.parse(saved) : initialSections;
  });

  const [homepage, setHomepage] = useState<HomepageConfig>(() => {
    const saved = localStorage.getItem('sina_cms_homepage');
    return saved ? JSON.parse(saved) : initialHomepageConfig;
  });

  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(() => {
    const saved = localStorage.getItem('sina_cms_media');
    return saved ? JSON.parse(saved) : initialMediaAssets;
  });

  const [menus, setMenus] = useState<MenuItem[]>(() => {
    const saved = localStorage.getItem('sina_cms_menus');
    return saved ? JSON.parse(saved) : initialMenus;
  });

  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    const saved = localStorage.getItem('sina_cms_announcements');
    return saved ? JSON.parse(saved) : initialAnnouncements;
  });

  const [appearance, setAppearance] = useState<AppearanceSettings>(() => {
    const saved = localStorage.getItem('sina_cms_appearance');
    return saved ? JSON.parse(saved) : initialAppearance;
  });

  const [customLabels, setCustomLabels] = useState<CustomLabels>(() => {
    const saved = localStorage.getItem('sina_cms_labels');
    return saved ? JSON.parse(saved) : {};
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const saved = localStorage.getItem('sina_cms_logs');
    return saved ? JSON.parse(saved) : initialAuditLogs;
  });

  const [snapshots, setSnapshots] = useState<VersionSnapshot[]>(() => {
    const saved = localStorage.getItem('sina_cms_snapshots');
    return saved ? JSON.parse(saved) : initialSnapshots;
  });

  // Save to localStorage whenever state changes
  useEffect(() => {
    localStorage.setItem('sina_cms_identity', JSON.stringify(identity));
    localStorage.setItem('sina_cms_people', JSON.stringify(people));
    localStorage.setItem('sina_cms_sections', JSON.stringify(sections));
    localStorage.setItem('sina_cms_homepage', JSON.stringify(homepage));
    localStorage.setItem('sina_cms_media', JSON.stringify(mediaAssets));
    localStorage.setItem('sina_cms_menus', JSON.stringify(menus));
    localStorage.setItem('sina_cms_announcements', JSON.stringify(announcements));
    localStorage.setItem('sina_cms_appearance', JSON.stringify(appearance));
    localStorage.setItem('sina_cms_labels', JSON.stringify(customLabels));
    localStorage.setItem('sina_cms_logs', JSON.stringify(auditLogs));
    localStorage.setItem('sina_cms_snapshots', JSON.stringify(snapshots));
  }, [identity, people, sections, homepage, mediaAssets, menus, announcements, appearance, customLabels, auditLogs, snapshots]);

  // Compute permissions based on role
  const getPermissions = (role: UserRole): CMSPermissions => {
    if (role === 'super_admin') {
      return {
        manageIdentity: true,
        managePeople: true,
        manageSections: true,
        manageHomepage: true,
        manageMedia: true,
        manageMenus: true,
        manageAnnouncements: true,
        manageAppearance: true,
        manageSeo: true,
        publishContent: true,
        rollbackContent: true
      };
    }
    return {
      manageIdentity: role === 'identity_manager',
      managePeople: role === 'people_manager',
      manageSections: role === 'sections_manager',
      manageHomepage: role === 'homepage_manager',
      manageMedia: role === 'media_manager',
      manageMenus: role === 'menu_manager',
      manageAnnouncements: role === 'announcement_manager',
      manageAppearance: role === 'appearance_manager',
      manageSeo: role === 'seo_manager',
      publishContent: role === 'content_editor',
      rollbackContent: false
    };
  };

  const permissions = getPermissions(currentRole);

  const addAuditLog = (action: AuditLogEntry['action'], resourceType: string, resourceId: string, oldVal?: string, newVal?: string) => {
    const newLog: AuditLogEntry = {
      id: 'log-' + Date.now(),
      actorName: currentRole === 'super_admin' ? 'مدیر ارشد سیستم' : `مدیر (${currentRole})`,
      actorRole: currentRole,
      action,
      resourceType,
      resourceId,
      oldValue: oldVal,
      newValue: newVal,
      timestamp: new Date().toLocaleString('fa-IR'),
      isPublished: true
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const updateIdentity = (newIdentity: Partial<InstitutionalIdentity>) => {
    if (!permissions.manageIdentity && currentRole !== 'super_admin') {
      alert('شما دسترسی لازم برای ویرایش هویت مؤسسه را ندارید.');
      return;
    }
    setIdentity(prev => {
      const updated = { ...prev, ...newIdentity };
      addAuditLog('update', 'identity', 'institutional-identity', JSON.stringify(prev), JSON.stringify(updated));
      return updated;
    });
  };

  const addPerson = (person: Omit<PersonProfile, 'id'>) => {
    if (!permissions.managePeople && currentRole !== 'super_admin') {
      alert('شما دسترسی لازم برای افزودن فرد جدید را ندارید.');
      return;
    }
    const newPerson: PersonProfile = {
      ...person,
      id: 'p-' + Date.now()
    };
    setPeople(prev => [...prev, newPerson]);
    addAuditLog('create', 'person', newPerson.id, undefined, newPerson.fullName);
  };

  const updatePerson = (id: string, updates: Partial<PersonProfile>) => {
    if (!permissions.managePeople && currentRole !== 'super_admin') {
      alert('شما دسترسی لازم برای ویرایش اطلاعات اشخاص را ندارید.');
      return;
    }
    setPeople(prev => prev.map(p => {
      if (p.id === id) {
        const updated = { ...p, ...updates };
        addAuditLog('update', 'person', id, p.fullName, updated.fullName);
        return updated;
      }
      return p;
    }));
  };

  const deletePerson = (id: string) => {
    if (!permissions.managePeople && currentRole !== 'super_admin') {
      alert('شما دسترسی لازم برای حذف فرد را ندارید.');
      return;
    }
    const target = people.find(p => p.id === id);
    setPeople(prev => prev.filter(p => p.id !== id));
    addAuditLog('delete', 'person', id, target?.fullName, undefined);
  };

  const updateSection = (id: string, updates: Partial<SiteSection>) => {
    if (!permissions.manageSections && currentRole !== 'super_admin') {
      alert('شما دسترسی لازم برای ویرایش بخش‌های سایت را ندارید.');
      return;
    }
    setSections(prev => prev.map(s => {
      if (s.id === id) {
        const updated = { ...s, ...updates };
        addAuditLog('update', 'section', id, s.title, updated.title);
        return updated;
      }
      return s;
    }));
  };

  const reorderSections = (newOrderIds: string[]) => {
    if (!permissions.manageSections && currentRole !== 'super_admin') {
      alert('دسترسی تغییر ترتیب بخش‌ها را ندارید.');
      return;
    }
    setSections(prev => {
      const map = new Map(prev.map(s => [s.id, s]));
      const reordered = newOrderIds.map((id, index) => {
        const sec = map.get(id);
        if (sec) return { ...sec, displayOrder: index + 1 };
        return null;
      }).filter(Boolean) as SiteSection[];
      
      // append any missing sections
      prev.forEach(s => {
        if (!newOrderIds.includes(s.id)) {
          reordered.push({ ...s, displayOrder: reordered.length + 1 });
        }
      });
      addAuditLog('update', 'sections_order', 'homepage-sections', undefined, 'تغییر ترتیب بخش‌های صفحه');
      return reordered;
    });
    setHomepage(prev => ({ ...prev, sectionOrder: newOrderIds }));
  };

  const updateHomepage = (updates: Partial<HomepageConfig>) => {
    if (!permissions.manageHomepage && currentRole !== 'super_admin') {
      alert('شما دسترسی مدیریت صفحه اصلی را ندارید.');
      return;
    }
    setHomepage(prev => {
      const updated = { ...prev, ...updates };
      addAuditLog('update', 'homepage', 'homepage-config', undefined, 'بروزرسانی تنظیمات صفحه اصلی');
      return updated;
    });
  };

  const uploadMediaAsset = (asset: Omit<MediaAsset, 'id' | 'uploadedAt'>) => {
    if (!permissions.manageMedia && currentRole !== 'super_admin') {
      alert('شما دسترسی لازم برای بارگذاری رسانه را ندارید.');
      return;
    }
    const newAsset: MediaAsset = {
      ...asset,
      id: 'media-' + Date.now(),
      uploadedAt: new Date().toLocaleDateString('fa-IR'),
      uploaderName: currentRole
    };
    setMediaAssets(prev => [newAsset, ...prev]);
    addAuditLog('create', 'media', newAsset.id, undefined, newAsset.displayName);
  };

  const deleteMediaAsset = (id: string) => {
    if (!permissions.manageMedia && currentRole !== 'super_admin') {
      alert('دسترسی حذف رسانه را ندارید.');
      return;
    }
    setMediaAssets(prev => prev.filter(m => m.id !== id));
    addAuditLog('delete', 'media', id, undefined, undefined);
  };

  const saveMenu = (menu: MenuItem) => {
    if (!permissions.manageMenus && currentRole !== 'super_admin') {
      alert('دسترسی مدیریت منوها را ندارید.');
      return;
    }
    setMenus(prev => {
      const exists = prev.some(m => m.id === menu.id);
      if (exists) {
        addAuditLog('update', 'menu', menu.id, undefined, menu.title);
        return prev.map(m => m.id === menu.id ? menu : m);
      } else {
        const newM = { ...menu, id: 'm-' + Date.now() };
        addAuditLog('create', 'menu', newM.id, undefined, newM.title);
        return [...prev, newM];
      }
    });
  };

  const deleteMenu = (id: string) => {
    if (!permissions.manageMenus && currentRole !== 'super_admin') {
      alert('دسترسی حذف منو را ندارید.');
      return;
    }
    setMenus(prev => prev.filter(m => m.id !== id));
    addAuditLog('delete', 'menu', id, undefined, undefined);
  };

  const saveAnnouncement = (announcement: Announcement | Omit<Announcement, 'id'>) => {
    if (!permissions.manageAnnouncements && currentRole !== 'super_admin') {
      alert('دسترسی مدیریت اطلاعیه‌ها و فراخوان‌ها را ندارید.');
      return;
    }
    setAnnouncements(prev => {
      if ('id' in announcement && announcement.id) {
        addAuditLog('update', 'announcement', announcement.id, undefined, announcement.title);
        return prev.map(a => a.id === announcement.id ? announcement as Announcement : a);
      } else {
        const newA: Announcement = {
          ...(announcement as Omit<Announcement, 'id'>),
          id: 'ann-' + Date.now()
        };
        addAuditLog('create', 'announcement', newA.id, undefined, newA.title);
        return [newA, ...prev];
      }
    });
  };

  const deleteAnnouncement = (id: string) => {
    if (!permissions.manageAnnouncements && currentRole !== 'super_admin') {
      alert('دسترسی حذف اطلاعیه را ندارید.');
      return;
    }
    setAnnouncements(prev => prev.filter(a => a.id !== id));
    addAuditLog('delete', 'announcement', id, undefined, undefined);
  };

  const updateAppearance = (updates: Partial<AppearanceSettings>) => {
    if (!permissions.manageAppearance && currentRole !== 'super_admin') {
      alert('دسترسی تنظیمات ظاهری را ندارید.');
      return;
    }
    setAppearance(prev => {
      const updated = { ...prev, ...updates };
      addAuditLog('update', 'appearance', 'appearance-config', undefined, 'بروزرسانی ظاهر و استایل');
      return updated;
    });
  };

  const updateLabel = (key: string, value: string) => {
    setCustomLabels(prev => ({ ...prev, [key]: value }));
    addAuditLog('update', 'label', key, customLabels[key], value);
  };

  const createDraftSnapshot = (summary: string) => {
    const newSnapshot: VersionSnapshot = {
      id: 'snap-' + Date.now(),
      timestamp: new Date().toLocaleString('fa-IR'),
      author: currentRole,
      changesSummary: summary,
      identity,
      sections,
      homepage,
      menus,
      appearance,
      status: 'draft'
    };
    setSnapshots(prev => [newSnapshot, ...prev]);
    addAuditLog('create', 'snapshot', newSnapshot.id, undefined, summary);
    alert('پیش‌نویس نسخه جدید با موفقیت ذخیره شد.');
  };

  const publishChanges = () => {
    if (!permissions.publishContent && currentRole !== 'super_admin') {
      alert('شما دسترسی لازم برای انتشار تغییرات را ندارید.');
      return;
    }
    const newSnapshot: VersionSnapshot = {
      id: 'snap-' + Date.now(),
      timestamp: new Date().toLocaleString('fa-IR'),
      author: currentRole,
      changesSummary: 'انتشار عمومی تغییرات جدید محتوایی',
      identity,
      sections,
      homepage,
      menus,
      appearance,
      status: 'published'
    };
    setSnapshots(prev => [newSnapshot, ...prev]);
    addAuditLog('publish', 'cms_state', 'global-publish', undefined, 'انتشار نسخه جدید روی سایت');
    alert('تغییرات با موفقیت روی سایت عمومی منتشر شد.');
  };

  const rollbackSnapshot = (snapshotId: string) => {
    if (!permissions.rollbackContent && currentRole !== 'super_admin') {
      alert('شما دسترسی لازم برای بازگردانی نسخه‌های قبلی را ندارید.');
      return;
    }
    const target = snapshots.find(s => s.id === snapshotId);
    if (!target) return;

    if (confirm(`آیا مایلید سامانه را به نسخه مورخ ${target.timestamp} (${target.changesSummary}) بازگردانی کنید؟`)) {
      setIdentity(target.identity);
      setSections(target.sections);
      setHomepage(target.homepage);
      setMenus(target.menus);
      setAppearance(target.appearance);
      addAuditLog('rollback', 'cms_state', snapshotId, undefined, `بازگردانی به نسخه ${target.timestamp}`);
      alert('بازگردانی نسخه با موفقیت انجام شد.');
    }
  };

  return (
    <CMSContext.Provider value={{
      currentRole,
      setCurrentRole,
      permissions,
      identity,
      updateIdentity,
      people,
      addPerson,
      updatePerson,
      deletePerson,
      researchCenters,
      sections,
      updateSection,
      reorderSections,
      homepage,
      updateHomepage,
      mediaAssets,
      uploadMediaAsset,
      deleteMediaAsset,
      menus,
      saveMenu,
      deleteMenu,
      announcements,
      saveAnnouncement,
      deleteAnnouncement,
      appearance,
      updateAppearance,
      customLabels,
      updateLabel,
      auditLogs,
      snapshots,
      createDraftSnapshot,
      publishChanges,
      rollbackSnapshot,
      activeTab,
      setActiveTab,
      isPublicView,
      setIsPublicView,
      previewMode,
      setPreviewMode
    }}>
      {children}
    </CMSContext.Provider>
  );
};

export const useCMS = () => {
  const context = useContext(CMSContext);
  if (!context) throw new Error('useCMS must be used within CMSProvider');
  return context;
};
