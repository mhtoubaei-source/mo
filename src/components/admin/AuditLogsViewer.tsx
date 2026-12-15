import React from 'react';
import { useCMS } from '../../context/CMSContext';
import { History, ShieldAlert, RotateCcw } from 'lucide-react';

export const AuditLogsViewer: React.FC = () => {
  const { auditLogs, snapshots, rollbackSnapshot, publishChanges, createDraftSnapshot } = useCMS();

  return (
    <div className="space-y-6 animate-in fade-in duration-200" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-[#142B4A]">۲۳.۱۰ و ۲۳.۱۱ تاریخچه تغییرات، نسخه‌ها و حسابرسی رویدادها (Audit Trail)</h3>
              <p className="text-xs text-gray-500">ثبت دقیق چه کسی، چه زمانی، چه تغییری داده است همراه با امکان بازگردانی نسخه‌ها (Rollback).</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => createDraftSnapshot('ثبت پیش‌نویس جدید توسط مدیر')}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl text-xs font-semibold transition"
            >
              ثبت پیش‌نویس جدید
            </button>
            <button
              onClick={publishChanges}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow transition"
            >
              انتشار نسخه نهایی
            </button>
          </div>
        </div>

        {/* Snapshots / Version History */}
        <div className="space-y-4">
          <h4 className="font-bold text-sm text-[#142B4A]">نسخه‌های ذخیره‌شده و پیش‌نویس‌ها</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {snapshots.map(snap => (
              <div key={snap.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 flex justify-between items-center text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${snap.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {snap.status === 'published' ? 'منتشرشده' : 'پیش‌نویس'}
                    </span>
                    <span className="text-gray-400">{snap.timestamp}</span>
                  </div>
                  <p className="font-bold text-gray-800">{snap.changesSummary}</p>
                  <p className="text-gray-500 text-[11px]">نویسنده: {snap.author}</p>
                </div>
                {snap.status !== 'published' && (
                  <button
                    onClick={() => rollbackSnapshot(snap.id)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 shadow"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    بازگردانی
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Audit Logs Table */}
        <div className="pt-6 border-t border-gray-200 space-y-4">
          <h4 className="font-bold text-sm text-[#142B4A]">فهرست حسابرسی رویدادها (Audit Log)</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-gray-50 text-gray-700 border-b border-gray-200">
                <tr>
                  <th className="py-3 px-4">کاربر / مدیر</th>
                  <th className="py-3 px-4">نقش</th>
                  <th className="py-3 px-4">عملیات</th>
                  <th className="py-3 px-4">بخش مربوطه</th>
                  <th className="py-3 px-4">تاریخ و ساعت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {auditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-gray-50/50 transition">
                    <td className="py-3 px-4 font-bold text-gray-900">{log.actorName}</td>
                    <td className="py-3 px-4 text-blue-600">{log.actorRole}</td>
                    <td className="py-3 px-4">
                      <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded font-mono">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{log.resourceType} ({log.resourceId})</td>
                    <td className="py-3 px-4 text-gray-400">{log.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
};
