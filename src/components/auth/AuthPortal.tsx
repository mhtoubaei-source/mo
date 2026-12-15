import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCMS } from '../../context/CMSContext';
import { useToast } from '../shared/ToastProvider';
import { apiRequest } from '../../services/api';
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, UserPlus, ArrowRight } from 'lucide-react';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export const AuthPortal: React.FC = () => {
  const { user, requiresBootstrap, hasEnvPasscode, login, register, bootstrapAdmin } = useAuth();
  const { identity, setWorkspaceArea } = useCMS();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await bootstrapAdmin(fullName, email, password, passcode || undefined);
      showToast('حساب مدیر ارشد سامانه با موفقیت ایجاد و فعال شد.', 'success');
      setWorkspaceArea('cms');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در راه‌اندازی مدیر ارشد');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const signedIn = await login(email, password);
      showToast(`خوش آمدید، ${signedIn.fullName}`, 'success');
      if (signedIn.permissions.manageIdentity || signedIn.permissions.managePeople) {
        setWorkspaceArea('cms');
      } else {
        setWorkspaceArea('research');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ورود ناموفق بود');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await register(fullName, email, password);
      showToast('ثبت‌نام با موفقیت انجام شد. نقش پژوهشگر برای شما فعال گردید.', 'success');
      setWorkspaceArea('research');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ثبت‌نام ناموفق بود');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      showToast(res.message, 'info');
      setMode('reset');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در درخواست بازیابی');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: resetToken, newPassword: password }),
      });
      showToast('رمز عبور با موفقیت تغییر یافت. اکنون می‌توانید وارد شوید.', 'success');
      setMode('login');
      setPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در بازیابی رمز عبور');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      showToast('رمز عبور شما با موفقیت بروزرسانی شد و سایر نشست‌ها لغو گردید.', 'success');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'خطا در تغییر رمز عبور');
    } finally {
      setSubmitting(false);
    }
  };

  if (user) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] py-12 px-4 font-['Vazirmatn']" dir="rtl">
        <div className="max-w-xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#142B4A] text-white flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-lg text-[#142B4A]">امنیت حساب کاربری</h2>
                <p className="text-xs text-gray-500">{user.fullName} ({user.email})</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setWorkspaceArea('public')}
              className="text-xs text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
            >
              بازگشت <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs space-y-2">
            <div>
              <span className="font-semibold text-gray-700">نقش‌های فعال سرور: </span>
              <span className="text-[#142B4A] font-bold">{user.roles.join('، ')}</span>
            </div>
            <div>
              <span className="font-semibold text-gray-700">وضعیت تأیید ایمیل: </span>
              <span>{user.emailVerified ? 'تأیید شده' : 'در انتظار تأیید'}</span>
            </div>
          </div>

          {errorMsg && (
            <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <h3 className="font-bold text-sm text-[#142B4A]">تغییر رمز عبور</h3>
            <div className="space-y-1.5">
              <label htmlFor="cur-pwd" className="text-xs font-semibold text-gray-700">رمز عبور فعلی</label>
              <input
                id="cur-pwd"
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                required
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="new-pwd" className="text-xs font-semibold text-gray-700">
                رمز عبور جدید (حداقل ۱۰ کاراکتر شامل حروف بزرگ، کوچک و عدد)
              </label>
              <input
                id="new-pwd"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#142B4A] hover:bg-[#244A70] text-white py-2.5 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'در حال ثبت...' : 'بروزرسانی رمز عبور'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-center py-12 px-4 font-['Vazirmatn']" dir="rtl">
      <div className="max-w-md w-full mx-auto bg-white rounded-2xl border border-gray-200 shadow-lg p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={identity.logoUrl}
              alt={identity.shortName}
              className="w-11 h-11 rounded-xl object-contain border border-gray-200 p-1"
            />
            <div>
              <h1 className="font-bold text-base text-[#142B4A]">{identity.shortName}</h1>
              <p className="text-[11px] text-gray-500">درگاه احراز هویت امن سامانه پژوهشگاه</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWorkspaceArea('public')}
            className="text-xs text-blue-600 hover:underline cursor-pointer"
          >
            سایت عمومی
          </button>
        </div>

        {errorMsg && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl leading-relaxed">
            {errorMsg}
          </div>
        )}

        {requiresBootstrap ? (
          <form onSubmit={handleBootstrap} className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                راه‌اندازی اولیه مدیر ارشد سامانه (Super Admin)
              </div>
              <p className="leading-relaxed">
                هنوز هیچ مدیر ارشدی در پایگاه داده ثبت نشده است. اولین حساب مدیریتی را با یک رمز عبور قوی ایجاد کنید؛ پس از ثبت، این فرم به‌صورت خودکار قفل می‌شود.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="boot-name" className="text-xs font-semibold text-gray-700">نام و نام خانوادگی</label>
              <input
                id="boot-name"
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="boot-email" className="text-xs font-semibold text-gray-700">ایمیل سازمانی</label>
              <input
                id="boot-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                dir="ltr"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-left"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="boot-pwd" className="text-xs font-semibold text-gray-700">
                رمز عبور قوی (حداقل ۱۰ کاراکتر، حروف بزرگ و کوچک و عدد)
              </label>
              <div className="relative">
                <input
                  id="boot-pwd"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  dir="ltr"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="نمایش یا مخفی‌سازی رمز عبور"
                  className="absolute left-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {hasEnvPasscode && (
              <div className="space-y-1.5">
                <label htmlFor="boot-code" className="text-xs font-semibold text-gray-700">
                  کد مجوز راه‌اندازی سرور (ADMIN_BOOTSTRAP_PASSCODE)
                </label>
                <input
                  id="boot-code"
                  type="password"
                  value={passcode}
                  onChange={e => setPasscode(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#142B4A] hover:bg-[#244A70] text-white py-3 rounded-xl text-xs font-semibold shadow cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'در حال ایجاد مدیر ارشد...' : 'ایجاد حساب مدیر ارشد و ورود'}
            </button>
          </form>
        ) : (
          <>
            {/* Mode Tabs */}
            <div className="flex bg-gray-100 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => { setMode('login'); setErrorMsg(null); }}
                className={`flex-1 py-2 rounded-lg transition cursor-pointer ${mode === 'login' ? 'bg-white text-[#142B4A] shadow-sm' : 'text-gray-500'}`}
              >
                ورود
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setErrorMsg(null); }}
                className={`flex-1 py-2 rounded-lg transition cursor-pointer ${mode === 'register' ? 'bg-white text-[#142B4A] shadow-sm' : 'text-gray-500'}`}
              >
                ثبت‌نام پژوهشگر
              </button>
            </div>

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="text-xs font-semibold text-gray-700">ایمیل</label>
                  <div className="relative">
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                      dir="ltr"
                      className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-left"
                    />
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="login-pwd" className="text-xs font-semibold text-gray-700">رمز عبور</label>
                  <div className="relative">
                    <input
                      id="login-pwd"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      dir="ltr"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-left"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="نمایش یا مخفی‌سازی رمز عبور"
                      className="absolute left-3 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-xs text-blue-600 hover:underline cursor-pointer"
                  >
                    رمز عبور خود را فراموش کرده‌اید؟
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#142B4A] hover:bg-[#244A70] text-white py-3 rounded-xl text-xs font-semibold shadow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  {submitting ? 'در حال بررسی...' : 'ورود به سامانه'}
                </button>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="reg-name" className="text-xs font-semibold text-gray-700">نام و نام خانوادگی</label>
                  <input
                    id="reg-name"
                    type="text"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="reg-email" className="text-xs font-semibold text-gray-700">ایمیل</label>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    dir="ltr"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-left"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="reg-pwd" className="text-xs font-semibold text-gray-700">
                    رمز عبور (حداقل ۱۰ کاراکتر، حروف بزرگ و کوچک و عدد)
                  </label>
                  <div className="relative">
                    <input
                      id="reg-pwd"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      dir="ltr"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-left"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="نمایش یا مخفی‌سازی رمز عبور"
                      className="absolute left-3 top-2.5 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl text-xs font-semibold shadow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  {submitting ? 'در حال ثبت‌نام...' : 'ثبت‌نام حساب پژوهشگر'}
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <p className="text-xs text-gray-600 leading-relaxed">
                  ایمیل خود را وارد کنید تا دستورالعمل بازیابی رمز عبور در صورت وجود حساب ارسال شود.
                </p>
                <div className="space-y-1.5">
                  <label htmlFor="forgot-email" className="text-xs font-semibold text-gray-700">ایمیل</label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    dir="ltr"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-left"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#142B4A] hover:bg-[#244A70] text-white py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  ارسال درخواست بازیابی
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-xs text-gray-500 hover:underline cursor-pointer"
                >
                  بازگشت به ورود
                </button>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="reset-tok" className="text-xs font-semibold text-gray-700">کد بازیابی</label>
                  <input
                    id="reset-tok"
                    type="text"
                    value={resetToken}
                    onChange={e => setResetToken(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="reset-pwd" className="text-xs font-semibold text-gray-700">رمز عبور جدید</label>
                  <input
                    id="reset-pwd"
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#142B4A] hover:bg-[#244A70] text-white py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  تأیید و تغییر رمز عبور
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};
