import React, { useCallback, useEffect, useState } from 'react';
import { useCMS } from '../../context/CMSContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../shared/ToastProvider';
import { apiRequest } from '../../services/api';
import type { AuditLogEntry } from '../../types/cms';
import { History, RotateCcw, Lock } from 'lucide-react';

export const AuditLogsViewer: React.FC = () => {
  const { snapshots, rollbackSnapshot, publishChanges, createDraftSnapshot } = useCMS();
  const { user } = useAuth();
  const { showToast, confirmAction } = useToast();
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [logsForbidden, setLogsForbidden] = useState(false);

  const loadAuditLogs = useCallback(async () => {
    if (!user?.permissions.viewAuditLogs) {
      setLogsForbidden(true);
      return;
    }
    try {
      const res = await apiRequest<{ logs: AuditLogEntry[] }>('/api/admin/audit-logs');
      setAuditLogs(res.logs);
      setLogsForbidden(false);
    } catch {
      setLogsForbidden(true);
    }
  }, [user]);

  useEffect(() => {
    void loadAuditLogs();
  }, [loadAuditLogs]);

  const handleRollback = async (snapId: string, versionNumber: number) => {
    const ok = await confirmAction({
      title: `بازگردانی به نسخه ${versionNumber}`,
      message: `آیا مطمئن هستید که می‌خواهید کل وضعیت محتوایی سایت را به نسخه شماره ${versionNumber} بازگردانی و منتشر کنید؟`,
      destructive: true,
    });
    if (!ok) return;
    try {
      await rollbackSnapshot(snapId);
      await loadAuditLogs();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در بازگردانی نسخه', 'error');
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۱۰ و ۲۳.۱۱ تاریخچه نسخه‌ها و رویدادهای تغییرناپذیر (Audit Trail)</h3>
              <p className="text-xs text-gray-500">ثبت دقیق رویدادها در سرور و مدیریت انتشار و بازگردانی (Rollback) واقعی نسخه‌ها.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void createDraftSnapshot('ذخیره پیش‌نویس دستی')}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              ثبت پیش‌نویس جدید
            </button>
            <button
              type="button"
              onClick={() => void publishChanges()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow transition cursor-pointer"
            >
              انتشار نسخه نهایی
            </button>
          </div>
        </div>

        {/* Snapshots / Version History */}
        <div className="space-y-4">
          <h4 className="font-bold text-sm text-[#142B4A]">نسخه‌های ذخیره‌شده پایگاه داده ({snapshots.length})</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {snapshots.map(snap => (
              <div key={snap.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex justify-between items-center text-xs gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#142B4A]">v{snap.versionNumber}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        snap.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : snap.status === 'draft'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {snap.status === 'published' ? 'منتشرشده' : snap.status === 'draft' ? 'پیش‌نویس' : 'بایگانی'}
                    </span>
                    <span className="text-gray-400">{new Date(snap.timestamp).toLocaleString('fa-IR')}</span>
                  </div>
                  <p className="font-bold text-gray-800">{snap.changesSummary}</p>
                  <p className="text-gray-500 text-[11px]">نویسنده: {snap.author}</p>
                </div>
                {snap.status !== 'published' && user?.permissions.rollbackContent && (
                  <button
                    type="button"
                    onClick={() => void handleRollback(snap.id, snap.versionNumber)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 shadow shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    بازگردانی
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Immutable Server Audit Logs */}
        <div className="pt-6 border-t border-gray-200 space-y-4">
          <h4 className="font-bold text-sm text-[#142B4A]">فهرست حسابرسی رویدادهای سرور (غیرقابل ویرایش و حذف)</h4>
          {logsForbidden ? (
            <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 text-xs text-gray-600 flex items-center gap-2">
              <Lock className="w-4 h-4 text-gray-500" />
              <span>مشاهده گزارش‌های حسابرسی امنیتی فقط برای مدیر سیستم و مدیر ارشد مجاز است.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4">کاربر</th>
                    <th className="py-3 px-4">عملیات</th>
                    <th className="py-3 px-4">بخش / شناسه</th>
                    <th className="py-3 px-4">نتیجه</th>
                    <th className="py-3 px-4">تاریخ و ساعت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {auditLogs.map(log => (
                    <tr key={log.id} className="hover:bg-gray-50/50 transition">
                      <td className="py-3 px-4 font-bold text-gray-900" dir="ltr">{log.actorEmail}</td>
                      <td className="py-3 px-4">
                        <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded font-mono">{log.action}</span>
                      </td>
                      <td className="py-3 px-4 text-gray-600">{log.resourceType} ({log.resourceId})</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            log.outcome === 'success'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.outcome === 'denied'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {log.outcome === 'success' ? 'موفق' : log.outcome === 'denied' ? 'مسدودشده' : 'خطا'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-gray-400">{new Date(log.timestamp).toLocaleString('fa-IR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
