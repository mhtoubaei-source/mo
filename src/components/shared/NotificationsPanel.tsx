import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest } from '../../services/api';
import type { NotificationItem } from '../../types/research';
import { useAuth } from '../../context/AuthContext';

export const NotificationsPanel: React.FC = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{ notifications: NotificationItem[] }>('/api/research/notifications');
      setItems(res.notifications);
    } catch {
      // Ignore transient poll errors
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  if (!user) return null;

  const unreadCount = items.filter(i => !i.isRead).length;

  const markAsRead = async (id: string) => {
    await apiRequest(`/api/research/notifications/${id}/read`, { method: 'PATCH' });
    setItems(prev => prev.map(i => (i.id === id ? { ...i, isRead: true } : i)));
  };

  const markAllRead = async () => {
    await apiRequest('/api/research/notifications/read-all', { method: 'POST' });
    setItems(prev => prev.map(i => ({ ...i, isRead: true })));
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          if (!open) void loadNotifications();
        }}
        aria-label="اعلان‌های سامانه"
        className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-emerald-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute left-0 mt-2 w-80 bg-white text-[#263445] rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden"
          dir="rtl"
        >
          <div className="p-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
            <span className="font-bold text-xs text-[#142B4A]">اعلان‌های سیستم ({unreadCount} خوانده‌نشده)</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" /> خواندن همه
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
            {items.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">اعلانی ثبت نشده است.</div>
            ) : (
              items.map(item => (
                <div
                  key={item.id}
                  onClick={() => !item.isRead && void markAsRead(item.id)}
                  className={`p-3.5 text-xs space-y-1 transition ${
                    item.isRead ? 'bg-white text-gray-500' : 'bg-blue-50/40 text-gray-800 cursor-pointer hover:bg-blue-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#142B4A]">{item.title}</span>
                    {!item.isRead && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                  </div>
                  <p className="text-[11px] leading-relaxed">{item.message}</p>
                  <span className="block text-[10px] text-gray-400">
                    {new Date(item.createdAt).toLocaleString('fa-IR')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
