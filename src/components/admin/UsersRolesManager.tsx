import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../shared/ToastProvider';
import type { AccountStatus, AuthUser, SystemRole } from '../../types/auth';
import { ShieldCheck, UserCheck, Lock, AlertTriangle } from 'lucide-react';

const ROLE_LABELS: { slug: SystemRole; label: string }[] = [
  { slug: 'researcher', label: 'پژوهشگر' },
  { slug: 'academic_supervisor', label: 'استاد راهبر' },
  { slug: 'reviewer', label: 'داور علمی' },
  { slug: 'content_manager', label: 'مدیر محتوا (CMS)' },
  { slug: 'research_admin', label: 'مدیر پژوهش' },
  { slug: 'system_admin', label: 'مدیر سیستم' },
  { slug: 'super_admin', label: 'مدیر ارشد (Super Admin)' },
];

export const UsersRolesManager: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { showToast, confirmAction } = useToast();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ users: AuthUser[] }>('/api/admin/users');
      setUsers(res.users);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در دریافت فهرست کاربران', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const toggleRole = async (targetUser: AuthUser, roleSlug: SystemRole) => {
    if (targetUser.id === currentUser?.id) {
      showToast('تغییر نقش حساب کاربری خودتان طبق سیاست امنیتی مجاز نیست.', 'error');
      return;
    }

    const hasRole = targetUser.roles.includes(roleSlug);
    const action = hasRole ? 'revoke' : 'grant';

    const ok = await confirmAction({
      title: action === 'grant' ? 'اعطای نقش کاربری' : 'لغو نقش کاربری',
      message: `آیا مطمئن هستید که می‌خواهید نقش «${roleSlug}» را برای ${targetUser.fullName} ${action === 'grant' ? 'فعال' : 'لغو'} کنید؟ این عملیات در گزارش حسابرسی ثبت می‌شود.`,
      destructive: action === 'revoke',
    });
    if (!ok) return;

    try {
      await apiRequest(`/api/admin/users/${targetUser.id}/roles`, {
        method: 'POST',
        body: JSON.stringify({ roleSlug, action }),
      });
      showToast('تغییر نقش در سرور ثبت و اعمال شد.', 'success');
      await fetchUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر نقش', 'error');
    }
  };

  const changeStatus = async (targetUser: AuthUser, status: AccountStatus) => {
    if (targetUser.id === currentUser?.id) {
      showToast('تغییر وضعیت حساب خودتان مجاز نیست.', 'error');
      return;
    }
    try {
      await apiRequest(`/api/admin/users/${targetUser.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast('وضعیت حساب کاربری بروزرسانی شد.', 'success');
      await fetchUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر وضعیت حساب', 'error');
    }
  };

  if (!currentUser?.permissions.manageUsersAndRoles) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-red-200 text-center space-y-3" dir="rtl">
        <AlertTriangle className="w-8 h-8 text-red-500 mx-auto" />
        <h3 className="font-bold text-base text-[#142B4A]">دسترسی محدود شده توسط سرور</h3>
        <p className="text-xs text-gray-600">مدیریت حساب‌های کاربری و نقش‌ها فقط برای نقش‌های مدیر سیستم و مدیر ارشد مجاز است.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-[#142B4A]">مدیریت کاربران و کنترل دسترسی (RBAC سمت سرور)</h3>
            <p className="text-xs text-gray-500">تخصیص چندنقشی، مسدودسازی حساب و جداسازی دسترسی‌های CMS از پرونده‌های محرمانه پژوهشی.</p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0 text-blue-700" />
          <span>سیاست امنیتی فعال: کاربران مجاز به تغییر نقش خود نیستند و هر تغییر نقش به‌صورت تغییرناپذیر در Audit Log ثبت می‌شود.</span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-gray-500">در حال بارگذاری اطلاعات کاربران...</div>
        ) : (
          <div className="space-y-4">
            {users.map(u => (
              <div key={u.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-[#142B4A]" />
                      <span className="font-bold text-sm text-[#142B4A]">{u.fullName}</span>
                      {u.id === currentUser.id && (
                        <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-semibold">حساب شما</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5" dir="ltr">{u.email}</p>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor={`status-${u.id}`} className="text-gray-600">وضعیت:</label>
                    <select
                      id={`status-${u.id}`}
                      value={u.status}
                      disabled={u.id === currentUser.id}
                      onChange={e => void changeStatus(u, e.target.value as AccountStatus)}
                      className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs disabled:opacity-50"
                    >
                      <option value="active">فعال</option>
                      <option value="pending_verification">در انتظار تأیید</option>
                      <option value="suspended">مسدود / غیرفعال</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ROLE_LABELS.map(r => {
                    const active = u.roles.includes(r.slug);
                    return (
                      <button
                        key={r.slug}
                        type="button"
                        disabled={u.id === currentUser.id}
                        onClick={() => void toggleRole(u, r.slug)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer disabled:opacity-50 ${
                          active
                            ? 'bg-[#142B4A] text-white border-[#142B4A]'
                            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
