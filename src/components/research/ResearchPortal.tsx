import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest, getAuthToken } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import type {
  EvaluationDecision,
  ResearchProject,
  ResearchStageNumber,
  ResearchSubmission,
  StageStatus,
} from '../../types/research';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  FolderKanban,
  Plus,
  Send,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';

const STAGES: { num: ResearchStageNumber; label: string }[] = [
  { num: 1, label: '۱. ثبت مقاله' },
  { num: 2, label: '۲. ارزیابی اول' },
  { num: 3, label: '۳. ارزیابی دوم' },
  { num: 4, label: '۴. ارزیابی سوم (اختیاری)' },
  { num: 5, label: '۵. نشست علمی' },
  { num: 6, label: '۶. انتشار مقاله' },
  { num: 7, label: '۷. تکمیل و خاتمه' },
];

interface DirectoryUser {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
}

export const ResearchPortal: React.FC = () => {
  const { user } = useAuth();
  const { researchCenters } = useCMS();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [submissions, setSubmissions] = useState<ResearchSubmission[]>([]);
  const [selectedSub, setSelectedSub] = useState<ResearchSubmission | null>(null);
  const [directoryUsers, setDirectoryUsers] = useState<DirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDeniedMsg, setAccessDeniedMsg] = useState<string | null>(null);

  // Create Project Modal
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projForm, setProjForm] = useState({
    centerId: 'rc-1',
    fiscalYear: '1405',
    title: '',
    description: '',
  });

  // Create Submission Form
  const [showSubForm, setShowSubForm] = useState(false);
  const [subForm, setSubForm] = useState({
    projectId: '',
    title: '',
    abstract: '',
    keywordsText: '',
  });
  const [manuscriptFile, setManuscriptFile] = useState<File | null>(null);

  // Reviewer Assignment Form
  const [assignForm, setAssignForm] = useState<{ reviewerUserId: string; evaluationRound: 1 | 2 | 3 }>({
    reviewerUserId: '',
    evaluationRound: 1,
  });

  // Evaluation Form
  const [evalForm, setEvalForm] = useState({
    assignmentId: '',
    score: 85,
    decision: 'approve' as EvaluationDecision,
    confidentialComments: '',
    authorFeedback: '',
  });

  // Stage Transition Form
  const [transitionForm, setTransitionForm] = useState<{
    targetStage: ResearchStageNumber;
    status: StageStatus;
    comments: string;
  }>({
    targetStage: 2,
    status: 'in_review',
    comments: '',
  });

  // Meeting Schedule Form
  const [meetingForm, setMeetingForm] = useState({
    scheduledAt: '1405/10/15 - ساعت ۱۰:۰۰',
    locationOrLink: 'سالن جلسات پژوهشکده مرکزی',
    agenda: '',
    decision: '',
  });

  const loadResearchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setAccessDeniedMsg(null);
    try {
      const projRes = await apiRequest<{ projects: ResearchProject[] }>('/api/research/projects');
      setProjects(projRes.projects);
      if (projRes.projects.length > 0 && !subForm.projectId) {
        setSubForm(prev => ({ ...prev, projectId: projRes.projects[0].id }));
      }

      const subRes = await apiRequest<{ submissions: ResearchSubmission[] }>('/api/research/submissions');
      setSubmissions(subRes.submissions);

      if (user.permissions.manageResearchWorkflow) {
        const dirRes = await apiRequest<{ users: DirectoryUser[] }>('/api/admin/directory');
        setDirectoryUsers(dirRes.users);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در دریافت داده‌های پژوهشی';
      setAccessDeniedMsg(msg);
    } finally {
      setLoading(false);
    }
  }, [user, subForm.projectId]);

  useEffect(() => {
    void loadResearchData();
  }, [loadResearchData]);

  const loadSubmissionDetail = async (id: string) => {
    try {
      const res = await apiRequest<{ submission: ResearchSubmission }>(`/api/research/submissions/${id}`);
      setSelectedSub(res.submission);
      const myPending = res.submission.assignments?.find(a => a.reviewerUserId === user?.id && a.status === 'pending');
      if (myPending) {
        setEvalForm(prev => ({ ...prev, assignmentId: myPending.id }));
      }
      setTransitionForm(prev => ({
        ...prev,
        targetStage: Math.min(7, res.submission.currentStage + 1) as ResearchStageNumber,
      }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در بارگذاری پرونده', 'error');
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/research/projects', {
        method: 'POST',
        body: JSON.stringify(projForm),
      });
      showToast('پروژه پژوهشی سالانه ایجاد شد.', 'success');
      setShowProjectForm(false);
      setProjForm({ centerId: 'rc-1', fiscalYear: '1405', title: '', description: '' });
      await loadResearchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ایجاد پروژه', 'error');
    }
  };

  const handleCreateSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let manuscriptMediaId: string | null = null;
      if (manuscriptFile) {
        const fd = new FormData();
        fd.append('file', manuscriptFile);
        fd.append('category', 'manuscripts');
        fd.append('displayName', `نسخه مقاله: ${subForm.title}`);
        fd.append('isPrivate', 'true');
        const up = await apiRequest<{ asset: { id: string } }>('/api/media/upload', {
          method: 'POST',
          body: fd,
        });
        manuscriptMediaId = up.asset.id;
      }

      const keywords = subForm.keywordsText
        .split(/[،,]/)
        .map(s => s.trim())
        .filter(Boolean);

      await apiRequest('/api/research/submissions', {
        method: 'POST',
        body: JSON.stringify({
          projectId: subForm.projectId,
          title: subForm.title,
          abstract: subForm.abstract,
          keywords,
          manuscriptMediaId,
        }),
      });
      showToast('مقاله با موفقیت ثبت شد و وارد مرحله اول گردید.', 'success');
      setShowSubForm(false);
      setSubForm({ projectId: projects[0]?.id ?? '', title: '', abstract: '', keywordsText: '' });
      setManuscriptFile(null);
      await loadResearchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت مقاله', 'error');
    }
  };

  const handleAssignReviewer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub || !assignForm.reviewerUserId) return;
    try {
      await apiRequest(`/api/research/submissions/${selectedSub.id}/assign-reviewer`, {
        method: 'POST',
        body: JSON.stringify(assignForm),
      });
      showToast('داور علمی با موفقیت منصوب شد و اعلان برای او ارسال گردید.', 'success');
      await loadSubmissionDetail(selectedSub.id);
      await loadResearchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در انتصاب داور', 'error');
    }
  };

  const handleSubmitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub || !evalForm.assignmentId) return;
    try {
      await apiRequest(`/api/research/submissions/${selectedSub.id}/evaluations`, {
        method: 'POST',
        body: JSON.stringify(evalForm),
      });
      showToast('گزارش ارزیابی علمی با موفقیت ثبت شد.', 'success');
      await loadSubmissionDetail(selectedSub.id);
      await loadResearchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت ارزیابی', 'error');
    }
  };

  const handleTransitionStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub) return;
    try {
      await apiRequest(`/api/research/submissions/${selectedSub.id}/transition`, {
        method: 'POST',
        body: JSON.stringify(transitionForm),
      });
      showToast('مرحله پرونده پژوهشی با موفقیت بروزرسانی شد.', 'success');
      setTransitionForm(prev => ({ ...prev, comments: '' }));
      await loadSubmissionDetail(selectedSub.id);
      await loadResearchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر مرحله', 'error');
    }
  };

  const handleScheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub) return;
    try {
      await apiRequest(`/api/research/submissions/${selectedSub.id}/meetings`, {
        method: 'POST',
        body: JSON.stringify(meetingForm),
      });
      showToast('نشست علمی زمان‌بندی و ثبت شد.', 'success');
      await loadSubmissionDetail(selectedSub.id);
      await loadResearchData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت نشست علمی', 'error');
    }
  };

  const handleDownloadManuscript = async (mediaId: string, fileName: string) => {
    try {
      const token = getAuthToken();
      const res = await fetch(`/api/media/private/${mediaId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        showToast('شما مجوز دریافت این فایل محرمانه را ندارید.', 'error');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'manuscript.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast('خطا در دانلود فایل', 'error');
    }
  };

  if (accessDeniedMsg) {
    return (
      <div className="max-w-3xl mx-auto my-10 bg-white p-8 rounded-2xl border border-red-200 text-center space-y-3" dir="rtl">
        <ShieldAlert className="w-10 h-10 text-red-500 mx-auto" />
        <h3 className="font-bold text-lg text-[#142B4A]">محدودیت دسترسی سمت سرور</h3>
        <p className="text-xs text-gray-600">{accessDeniedMsg}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8" dir="rtl">
      {/* Header Banner */}
      <div className="bg-gradient-to-l from-[#142B4A] to-[#244A70] text-white p-6 rounded-2xl shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-400" />
            سامانه هسته‌های علمی و گردش‌کار ۷ مرحله‌ای پژوهش
          </h2>
          <p className="text-xs text-gray-200">
            مدیریت پروژه‌های سالانه، ارسال مقاله (PDF محرمانه)، ارجاع داوری چندمرحله‌ای، نشست علمی و انتشار.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {user?.permissions.manageResearchWorkflow && (
            <button
              type="button"
              onClick={() => setShowProjectForm(!showProjectForm)}
              className="bg-white/15 hover:bg-white/25 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <FolderKanban className="w-4 h-4" />
              پروژه سالانه جدید
            </button>
          )}
          {user?.permissions.submitResearch && (
            <button
              type="button"
              onClick={() => setShowSubForm(!showSubForm)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ثبت مقاله جدید (مرحله ۱)
            </button>
          )}
        </div>
      </div>

      {/* Annual Projects Form */}
      {showProjectForm && (
        <form onSubmit={handleCreateProject} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-base text-[#142B4A]">ایجاد پروژه سالانه جدید (وابسته به هسته علمی دائمی)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">هسته علمی دائمی</label>
              <select
                value={projForm.centerId}
                onChange={e => setProjForm({ ...projForm, centerId: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
              >
                {researchCenters.map(rc => (
                  <option key={rc.id} value={rc.id}>{rc.title}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">سال مالی / تحصیلی</label>
              <input
                type="text"
                value={projForm.fiscalYear}
                onChange={e => setProjForm({ ...projForm, fiscalYear: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">عنوان پروژه سالانه</label>
              <input
                type="text"
                value={projForm.title}
                onChange={e => setProjForm({ ...projForm, title: e.target.value })}
                required
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl"
              />
            </div>
          </div>
          <textarea
            rows={2}
            placeholder="توضیحات محور پژوهشی..."
            value={projForm.description}
            onChange={e => setProjForm({ ...projForm, description: e.target.value })}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowProjectForm(false)} className="px-4 py-2 rounded-xl text-xs bg-gray-100">انصراف</button>
            <button type="submit" className="px-5 py-2 rounded-xl text-xs bg-[#142B4A] text-white font-semibold">ثبت پروژه سالانه</button>
          </div>
        </form>
      )}

      {/* Stage 1 Submission Form */}
      {showSubForm && (
        <form onSubmit={handleCreateSubmission} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-base text-[#142B4A]">مرحله ۱: ثبت مقاله / پیشنهاد پژوهشی جدید</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">پروژه سالانه مرتبط</label>
              <select
                value={subForm.projectId}
                onChange={e => setSubForm({ ...subForm, projectId: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.centerTitle} - {p.fiscalYear})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">عنوان مقاله</label>
              <input
                type="text"
                value={subForm.title}
                onChange={e => setSubForm({ ...subForm, title: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label className="font-semibold text-gray-700">چکیده علمی (حداقل ۲۰ کاراکتر)</label>
            <textarea
              rows={3}
              value={subForm.abstract}
              onChange={e => setSubForm({ ...subForm, abstract: e.target.value })}
              required
              className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">کلیدواژه‌ها (با کاما یا ویرگول جدا کنید)</label>
              <input
                type="text"
                placeholder="هوش مصنوعی، مدل زبانی، یادگیری عمیق"
                value={subForm.keywordsText}
                onChange={e => setSubForm({ ...subForm, keywordsText: e.target.value })}
                required
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-gray-700">فایل دست‌نوشته مقاله (PDF خصوصی، حداکثر ۱۵ مگابایت)</label>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={e => setManuscriptFile(e.target.files?.[0] ?? null)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowSubForm(false)} className="px-4 py-2 rounded-xl text-xs bg-gray-100">انصراف</button>
            <button type="submit" className="px-5 py-2 rounded-xl text-xs bg-emerald-600 text-white font-semibold flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5" /> ارسال و ثبت نهایی
            </button>
          </div>
        </form>
      )}

      {/* Submissions List & Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left List */}
        <div className="lg:col-span-1 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-4">
          <h3 className="font-bold text-sm text-[#142B4A]">پرونده‌های پژوهشی مجاز ({submissions.length})</h3>
          {loading ? (
            <div className="py-8 text-center text-xs text-gray-400">در حال بارگذاری...</div>
          ) : submissions.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">پرونده‌ای در محدوده دسترسی شما ثبت نشده است.</div>
          ) : (
            <div className="space-y-3">
              {submissions.map(sub => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => void loadSubmissionDetail(sub.id)}
                  className={`w-full text-right p-4 rounded-xl border transition space-y-2 cursor-pointer ${
                    selectedSub?.id === sub.id
                      ? 'border-[#142B4A] bg-blue-50/40 ring-2 ring-[#142B4A]/15'
                      : 'border-gray-200 bg-gray-50 hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="bg-[#142B4A] text-white px-2 py-0.5 rounded-full font-semibold">
                      مرحله {sub.currentStage} از ۷
                    </span>
                    <span className="text-gray-500">{sub.stageStatus}</span>
                  </div>
                  <h4 className="font-bold text-xs text-[#142B4A] line-clamp-2">{sub.title}</h4>
                  <p className="text-[11px] text-gray-500">نویسنده: {sub.authorName}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Detail & 7-Stage Pipeline */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          {!selectedSub ? (
            <div className="h-64 flex flex-col items-center justify-center text-xs text-gray-400 space-y-2">
              <FileText className="w-8 h-8 text-gray-300" />
              <p>یک پرونده پژوهشی را از فهرست سمت راست انتخاب کنید تا جزئیات مراحل ۷ گانه نمایش داده شود.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header */}
              <div className="border-b border-gray-100 pb-4 flex flex-col sm:flex-row justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] text-blue-600 font-semibold">{selectedSub.centerTitle} • {selectedSub.projectTitle}</span>
                  <h3 className="text-lg font-extrabold text-[#142B4A]">{selectedSub.title}</h3>
                  <p className="text-xs text-gray-500">پژوهشگر: {selectedSub.authorName}</p>
                </div>
                {selectedSub.manuscriptMediaId && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadManuscript(selectedSub.manuscriptMediaId!, selectedSub.manuscriptFileName ?? 'manuscript.pdf')}
                    className="self-start bg-gray-100 hover:bg-gray-200 text-[#142B4A] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> دریافت فایل محرمانه مقاله
                  </button>
                )}
              </div>

              {/* 7-Stage Progress Bar */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-gray-700">گردش‌کار ۷ مرحله‌ای ارزیابی و انتشار</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {STAGES.map(st => {
                    const done = selectedSub.currentStage > st.num;
                    const active = selectedSub.currentStage === st.num;
                    return (
                      <div
                        key={st.num}
                        className={`p-2.5 rounded-xl border text-center text-[11px] font-semibold ${
                          active
                            ? 'bg-[#142B4A] text-white border-[#142B4A]'
                            : done
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-gray-50 text-gray-400 border-gray-200'
                        }`}
                      >
                        {done && <CheckCircle2 className="w-3.5 h-3.5 mx-auto mb-1 text-emerald-600" />}
                        {st.label}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Abstract & Keywords */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs space-y-2">
                <div className="font-bold text-[#142B4A]">چکیده:</div>
                <p className="text-gray-600 leading-relaxed">{selectedSub.abstract}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedSub.keywords.map(k => (
                    <span key={k} className="bg-white border border-gray-200 px-2.5 py-0.5 rounded-full text-[11px] text-gray-700">
                      {k}
                    </span>
                  ))}
                </div>
              </div>

              {/* Research Admin Controls: Assign Reviewer, Stage Transition, Scientific Meeting */}
              {user?.permissions.manageResearchWorkflow && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                  <form onSubmit={handleAssignReviewer} className="bg-blue-50/40 p-4 rounded-xl border border-blue-200 space-y-3 text-xs">
                    <h5 className="font-bold text-[#142B4A] flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 text-blue-600" /> ارجاع به داور علمی
                    </h5>
                    <select
                      value={assignForm.reviewerUserId}
                      onChange={e => setAssignForm({ ...assignForm, reviewerUserId: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                    >
                      <option value="">انتخاب داور...</option>
                      {directoryUsers
                        .filter(u => u.id !== selectedSub.authorUserId)
                        .map(u => (
                          <option key={u.id} value={u.id}>
                            {u.fullName} ({u.roles.join(', ')})
                          </option>
                        ))}
                    </select>
                    <select
                      value={assignForm.evaluationRound}
                      onChange={e => setAssignForm({ ...assignForm, evaluationRound: Number(e.target.value) as 1 | 2 | 3 })}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                    >
                      <option value={1}>نوبت ارزیابی اول (مرحله ۲)</option>
                      <option value={2}>نوبت ارزیابی دوم (مرحله ۳)</option>
                      <option value={3}>نوبت ارزیابی سوم اختیاری (مرحله ۴)</option>
                    </select>
                    <button type="submit" className="w-full bg-[#142B4A] text-white py-2 rounded-lg font-semibold cursor-pointer">
                      ثبت حکم داوری
                    </button>
                  </form>

                  <form onSubmit={handleTransitionStage} className="bg-emerald-50/40 p-4 rounded-xl border border-emerald-200 space-y-3 text-xs">
                    <h5 className="font-bold text-[#142B4A] flex items-center gap-1.5">
                      <ClipboardCheck className="w-4 h-4 text-emerald-600" /> تغییر مرحله ۷ گانه
                    </h5>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={transitionForm.targetStage}
                        onChange={e => setTransitionForm({ ...transitionForm, targetStage: Number(e.target.value) as ResearchStageNumber })}
                        className="px-2 py-2 bg-white border border-gray-200 rounded-lg"
                      >
                        {STAGES.map(s => (
                          <option key={s.num} value={s.num}>{s.label}</option>
                        ))}
                      </select>
                      <select
                        value={transitionForm.status}
                        onChange={e => setTransitionForm({ ...transitionForm, status: e.target.value as StageStatus })}
                        className="px-2 py-2 bg-white border border-gray-200 rounded-lg"
                      >
                        <option value="in_review">در حال بررسی</option>
                        <option value="revision_requested">نیازمند اصلاح</option>
                        <option value="approved">تأیید شده</option>
                        <option value="scheduled">نشست زمان‌بندی‌شده</option>
                        <option value="published">منتشرشده</option>
                        <option value="completed">تکمیل و خاتمه</option>
                        <option value="rejected">رد شده</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      placeholder="توضیحات تغییر مرحله..."
                      value={transitionForm.comments}
                      onChange={e => setTransitionForm({ ...transitionForm, comments: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                    />
                    <button type="submit" className="w-full bg-emerald-600 text-white py-2 rounded-lg font-semibold cursor-pointer">
                      اعمال انتقال مرحله
                    </button>
                  </form>

                  <form onSubmit={handleScheduleMeeting} className="md:col-span-2 bg-amber-50/40 p-4 rounded-xl border border-amber-200 space-y-3 text-xs">
                    <h5 className="font-bold text-[#142B4A] flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-amber-600" /> مرحله ۵: زمان‌بندی نشست علمی
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={meetingForm.scheduledAt}
                        onChange={e => setMeetingForm({ ...meetingForm, scheduledAt: e.target.value })}
                        placeholder="تاریخ و ساعت نشست"
                        required
                        className="px-3 py-2 bg-white border border-gray-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={meetingForm.locationOrLink}
                        onChange={e => setMeetingForm({ ...meetingForm, locationOrLink: e.target.value })}
                        placeholder="مکان یا لینک جلسه آنلاین"
                        required
                        className="px-3 py-2 bg-white border border-gray-200 rounded-lg"
                      />
                    </div>
                    <input
                      type="text"
                      value={meetingForm.agenda}
                      onChange={e => setMeetingForm({ ...meetingForm, agenda: e.target.value })}
                      placeholder="دستور جلسه و محورهای دفاع علمی..."
                      required
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                    />
                    <button type="submit" className="bg-amber-600 text-white px-4 py-2 rounded-lg font-semibold cursor-pointer">
                      ثبت و اطلاع‌رسانی نشست علمی
                    </button>
                  </form>
                </div>
              )}

              {/* Reviewer Evaluation Form (when assigned) */}
              {evalForm.assignmentId && (
                <form onSubmit={handleSubmitEvaluation} className="bg-purple-50/40 p-4 rounded-xl border border-purple-200 space-y-3 text-xs">
                  <h5 className="font-bold text-[#142B4A]">ثبت گزارش ارزیابی داور</h5>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold">امتیاز (۰ تا ۱۰۰)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={evalForm.score}
                        onChange={e => setEvalForm({ ...evalForm, score: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold">رأی داور</label>
                      <select
                        value={evalForm.decision}
                        onChange={e => setEvalForm({ ...evalForm, decision: e.target.value as EvaluationDecision })}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                      >
                        <option value="approve">تأیید</option>
                        <option value="minor_revision">اصلاح جزئی</option>
                        <option value="major_revision">اصلاح کلی</option>
                        <option value="reject">عدم پذیرش</option>
                      </select>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="توضیحات محرمانه برای کمیته علمی (هرگز به نویسنده نمایش داده نمی‌شود)..."
                    value={evalForm.confidentialComments}
                    onChange={e => setEvalForm({ ...evalForm, confidentialComments: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    placeholder="بازخورد علمی قابل ارائه به نویسنده..."
                    value={evalForm.authorFeedback}
                    onChange={e => setEvalForm({ ...evalForm, authorFeedback: e.target.value })}
                    required
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg"
                  />
                  <button type="submit" className="bg-purple-700 text-white px-4 py-2 rounded-lg font-semibold cursor-pointer">
                    ارسال نهایی ارزیابی
                  </button>
                </form>
              )}

              {/* Evaluations List */}
              {selectedSub.evaluations && selectedSub.evaluations.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="font-bold text-xs text-[#142B4A]">گزارش‌های ارزیابی ثبت‌شده</h4>
                  {selectedSub.evaluations.map(ev => (
                    <div key={ev.id} className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs space-y-1.5">
                      <div className="flex justify-between font-bold text-[#142B4A]">
                        <span>{ev.reviewerName} • نوبت {ev.round}</span>
                        <span>امتیاز: {ev.score} ({ev.decision})</span>
                      </div>
                      <p className="text-gray-700"><strong className="text-gray-900">بازخورد به پژوهشگر:</strong> {ev.authorFeedback}</p>
                      {ev.confidentialComments && (
                        <p className="text-red-700 bg-red-50 p-2 rounded-lg">
                          <strong>یادداشت محرمانه داور:</strong> {ev.confidentialComments}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Stage History Timeline */}
              {selectedSub.history && selectedSub.history.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <h4 className="font-bold text-xs text-[#142B4A]">تاریخچه کامل مراحل پرونده</h4>
                  <div className="space-y-2">
                    {selectedSub.history.map(h => (
                      <div key={h.id} className="flex items-center justify-between text-[11px] bg-gray-50 px-3 py-2 rounded-lg border border-gray-100">
                        <div>
                          <span className="font-bold text-[#142B4A]">مرحله {h.stage} ({h.status})</span>
                          <span className="text-gray-600 mx-2">— {h.comments}</span>
                          <span className="text-gray-400">({h.actorName})</span>
                        </div>
                        <span className="text-gray-400">{new Date(h.createdAt).toLocaleString('fa-IR')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
