import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  Announcement,
  AppearanceSettings,
  CustomLabels,
  HomepageConfig,
  InstitutionalIdentity,
  MediaAsset,
  MediaCategory,
  MenuItem,
  PersonProfile,
  PublicSitePayload,
  ResearchCenter,
  SiteSection,
  VersionSnapshot,
} from '../types/cms';
import {
  initialAnnouncements,
  initialAppearance,
  initialHomepageConfig,
  initialIdentity,
  initialMenus,
  initialPeople,
  initialResearchCenters,
  initialSections,
} from '../data/initialData';
import { apiRequest } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from '../components/shared/ToastProvider';

export type WorkspaceArea = 'public' | 'auth' | 'cms' | 'research' | 'admin';

interface WorkspaceResponse {
  identity: InstitutionalIdentity;
  people: PersonProfile[];
  researchCenters: ResearchCenter[];
  sections: SiteSection[];
  homepage: HomepageConfig;
  menus: MenuItem[];
  announcements: Announcement[];
  appearance: AppearanceSettings;
  customLabels: CustomLabels;
  snapshots: VersionSnapshot[];
}

interface CMSContextType {
  loading: boolean;
  identity: InstitutionalIdentity;
  updateIdentity: (newIdentity: InstitutionalIdentity) => Promise<void>;
  people: PersonProfile[];
  addPerson: (person: Omit<PersonProfile, 'id'>) => Promise<void>;
  updatePerson: (id: string, updates: Omit<PersonProfile, 'id'>) => Promise<void>;
  deletePerson: (id: string) => Promise<void>;
  researchCenters: ResearchCenter[];
  sections: SiteSection[];
  updateSection: (id: string, updates: Partial<SiteSection>) => Promise<void>;
  reorderSections: (newOrderIds: string[]) => Promise<void>;
  homepage: HomepageConfig;
  updateHomepage: (updates: HomepageConfig) => Promise<void>;
  mediaAssets: MediaAsset[];
  uploadMediaFile: (params: {
    file: File;
    displayName: string;
    category: MediaCategory;
    altText: string;
    isPrivate: boolean;
  }) => Promise<MediaAsset | null>;
  deleteMediaAsset: (id: string) => Promise<void>;
  menus: MenuItem[];
  saveMenu: (menu: MenuItem, isNew?: boolean) => Promise<void>;
  deleteMenu: (id: string) => Promise<void>;
  announcements: Announcement[];
  saveAnnouncement: (announcement: Announcement | Omit<Announcement, 'id'>) => Promise<void>;
  appearance: AppearanceSettings;
  updateAppearance: (updates: AppearanceSettings) => Promise<void>;
  customLabels: CustomLabels;
  updateLabel: (key: string, value: string) => Promise<void>;
  snapshots: VersionSnapshot[];
  activePublishedVersion: number | null;
  createDraftSnapshot: (summary: string) => Promise<void>;
  publishChanges: (summary?: string) => Promise<void>;
  rollbackSnapshot: (snapshotId: string) => Promise<void>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  workspaceArea: WorkspaceArea;
  setWorkspaceArea: (area: WorkspaceArea) => void;
  reloadData: () => Promise<void>;
}

const CMSContext = createContext<CMSContextType | undefined>(undefined);

export const CMSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [workspaceArea, setWorkspaceArea] = useState<WorkspaceArea>('public');

  const [identity, setIdentity] = useState<InstitutionalIdentity>(initialIdentity);
  const [people, setPeople] = useState<PersonProfile[]>(initialPeople);
  const [researchCenters, setResearchCenters] = useState<ResearchCenter[]>(
    initialResearchCenters.map(c => ({ ...c, isActive: true }))
  );
  const [sections, setSections] = useState<SiteSection[]>(initialSections);
  const [homepage, setHomepage] = useState<HomepageConfig>(initialHomepageConfig);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>(initialMenus);
  const [announcements, setAnnouncements] = useState<Announcement[]>(initialAnnouncements);
  const [appearance, setAppearance] = useState<AppearanceSettings>(initialAppearance);
  const [customLabels, setCustomLabels] = useState<CustomLabels>({});
  const [snapshots, setSnapshots] = useState<VersionSnapshot[]>([]);
  const [activePublishedVersion, setActivePublishedVersion] = useState<number | null>(1);

  const hasCmsAccess = Boolean(
    user?.permissions.manageIdentity ||
      user?.permissions.managePeople ||
      user?.permissions.manageSections ||
      user?.permissions.manageHomepage ||
      user?.permissions.manageMedia ||
      user?.permissions.manageMenus ||
      user?.permissions.manageAnnouncements ||
      user?.permissions.manageAppearance
  );

  const reloadData = useCallback(async () => {
    setLoading(true);
    try {
      const pub = await apiRequest<PublicSitePayload>('/api/public/site');
      setIdentity(pub.identity);
      setPeople(pub.people);
      setResearchCenters(pub.researchCenters);
      setSections(pub.sections);
      setHomepage(pub.homepage);
      setMenus(pub.menus);
      setAnnouncements(pub.announcements);
      setAppearance(pub.appearance);
      setCustomLabels(pub.customLabels);
      setActivePublishedVersion(pub.activePublishedVersion);

      if (user && hasCmsAccess) {
        const ws = await apiRequest<WorkspaceResponse>('/api/cms/workspace');
        setIdentity(ws.identity);
        setPeople(ws.people);
        setResearchCenters(ws.researchCenters);
        setSections(ws.sections);
        setHomepage(ws.homepage);
        setMenus(ws.menus);
        setAnnouncements(ws.announcements);
        setAppearance(ws.appearance);
        setCustomLabels(ws.customLabels);
        setSnapshots(ws.snapshots);
      }

      if (user) {
        const mediaRes = await apiRequest<{ assets: MediaAsset[] }>('/api/media');
        setMediaAssets(mediaRes.assets);
      } else {
        setMediaAssets([]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در دریافت اطلاعات از سرور';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [user, hasCmsAccess, showToast]);

  useEffect(() => {
    void reloadData();
  }, [reloadData]);

  const updateIdentity = async (newIdentity: InstitutionalIdentity) => {
    await apiRequest('/api/cms/identity', {
      method: 'PUT',
      body: JSON.stringify(newIdentity),
    });
    setIdentity(newIdentity);
    showToast('تغییرات هویت مؤسسه در پیش‌نویس کاری ذخیره شد (برای نمایش عمومی دکمه انتشار را بزنید).', 'success');
  };

  const addPerson = async (person: Omit<PersonProfile, 'id'>) => {
    await apiRequest('/api/cms/people', {
      method: 'POST',
      body: JSON.stringify(person),
    });
    await reloadData();
    showToast('پروفایل عضو علمی با موفقیت ثبت شد.', 'success');
  };

  const updatePerson = async (id: string, updates: Omit<PersonProfile, 'id'>) => {
    await apiRequest(`/api/cms/people/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    await reloadData();
    showToast('مشخصات عضو علمی بروزرسانی شد.', 'success');
  };

  const deletePerson = async (id: string) => {
    await apiRequest(`/api/cms/people/${id}`, { method: 'DELETE' });
    await reloadData();
    showToast('پروفایل عضو علمی حذف شد.', 'info');
  };

  const updateSection = async (id: string, updates: Partial<SiteSection>) => {
    await apiRequest(`/api/cms/sections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    await reloadData();
    showToast('بخش سایت بروزرسانی شد.', 'success');
  };

  const reorderSections = async (newOrderIds: string[]) => {
    await apiRequest('/api/cms/sections-reorder', {
      method: 'PUT',
      body: JSON.stringify({ orderedIds: newOrderIds }),
    });
    await reloadData();
    showToast('ترتیب بخش‌های صفحه ذخیره شد.', 'success');
  };

  const updateHomepage = async (updates: HomepageConfig) => {
    await apiRequest('/api/cms/homepage', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    setHomepage(updates);
    showToast('تنظیمات صفحه اصلی ذخیره شد.', 'success');
  };

  const uploadMediaFile = async (params: {
    file: File;
    displayName: string;
    category: MediaCategory;
    altText: string;
    isPrivate: boolean;
  }): Promise<MediaAsset | null> => {
    const formData = new FormData();
    formData.append('file', params.file);
    formData.append('displayName', params.displayName);
    formData.append('category', params.category);
    formData.append('altText', params.altText);
    formData.append('isPrivate', String(params.isPrivate));

    const res = await apiRequest<{ asset: MediaAsset }>('/api/media/upload', {
      method: 'POST',
      body: formData,
    });
    await reloadData();
    showToast('فایل با موفقیت در فضای ذخیره‌سازی سرور آپلود شد.', 'success');
    return res.asset;
  };

  const deleteMediaAsset = async (id: string) => {
    await apiRequest(`/api/media/${id}`, { method: 'DELETE' });
    await reloadData();
    showToast('فایل با موفقیت حذف شد.', 'info');
  };

  const saveMenu = async (menu: MenuItem, isNew = false) => {
    if (isNew) {
      await apiRequest('/api/cms/menus', {
        method: 'POST',
        body: JSON.stringify(menu),
      });
    } else {
      await apiRequest(`/api/cms/menus/${menu.id}`, {
        method: 'PUT',
        body: JSON.stringify(menu),
      });
    }
    await reloadData();
    showToast('منو با موفقیت ذخیره شد.', 'success');
  };

  const deleteMenu = async (id: string) => {
    await apiRequest(`/api/cms/menus/${id}`, { method: 'DELETE' });
    await reloadData();
    showToast('آیتم منو حذف شد.', 'info');
  };

  const saveAnnouncement = async (announcement: Announcement | Omit<Announcement, 'id'>) => {
    if ('id' in announcement && announcement.id) {
      await apiRequest(`/api/cms/announcements/${announcement.id}`, {
        method: 'PUT',
        body: JSON.stringify(announcement),
      });
    } else {
      await apiRequest('/api/cms/announcements', {
        method: 'POST',
        body: JSON.stringify(announcement),
      });
    }
    await reloadData();
    showToast('اطلاعیه / فراخوان با موفقیت ذخیره شد.', 'success');
  };

  const updateAppearance = async (updates: AppearanceSettings) => {
    await apiRequest('/api/cms/appearance', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    setAppearance(updates);
    showToast('تنظیمات ظاهری و سئو ذخیره شد.', 'success');
  };

  const updateLabel = async (key: string, value: string) => {
    await apiRequest('/api/cms/labels', {
      method: 'PUT',
      body: JSON.stringify({ key, value }),
    });
    setCustomLabels(prev => ({ ...prev, [key]: value }));
    showToast('برچسب سفارشی ذخیره شد.', 'success');
  };

  const createDraftSnapshot = async (summary: string) => {
    await apiRequest('/api/cms/snapshots/draft', {
      method: 'POST',
      body: JSON.stringify({ summary }),
    });
    await reloadData();
    showToast('نسخه پیش‌نویس جدید در پایگاه داده ثبت شد.', 'success');
  };

  const publishChanges = async (summary?: string) => {
    const res = await apiRequest<{ versionNumber: number }>('/api/cms/publish', {
      method: 'POST',
      body: JSON.stringify({ summary }),
    });
    await reloadData();
    showToast(`نسخه شماره ${res.versionNumber} با موفقیت روی سایت عمومی منتشر شد.`, 'success');
  };

  const rollbackSnapshot = async (snapshotId: string) => {
    const res = await apiRequest<{ restoredVersion: number }>(`/api/cms/snapshots/${snapshotId}/rollback`, {
      method: 'POST',
    });
    await reloadData();
    showToast(`سامانه با موفقیت به نسخه شماره ${res.restoredVersion} بازگردانی شد.`, 'success');
  };

  return (
    <CMSContext.Provider
      value={{
        loading,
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
        uploadMediaFile,
        deleteMediaAsset,
        menus,
        saveMenu,
        deleteMenu,
        announcements,
        saveAnnouncement,
        appearance,
        updateAppearance,
        customLabels,
        updateLabel,
        snapshots,
        activePublishedVersion,
        createDraftSnapshot,
        publishChanges,
        rollbackSnapshot,
        activeTab,
        setActiveTab,
        workspaceArea,
        setWorkspaceArea,
        reloadData,
      }}
    >
      {children}
    </CMSContext.Provider>
  );
};

export const useCMS = (): CMSContextType => {
  const context = useContext(CMSContext);
  if (!context) throw new Error('useCMS must be used within CMSProvider');
  return context;
};
