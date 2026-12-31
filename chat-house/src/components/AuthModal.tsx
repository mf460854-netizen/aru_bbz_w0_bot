import React, { useState } from 'react';
import { X, Mail, Lock, User as UserIcon, AtSign, Loader2, Phone, KeyRound } from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { useApp } from '../context/AppContext.tsx';
import { signInWithGooglePopup, sendFirebasePhoneOtp } from '../firebase.ts';
import { UnauthorizedDomainNotice } from './UnauthorizedDomainNotice.tsx';

interface AuthModalProps {
  onSuccess?: (displayName: string) => void;
}

type AuthMode = 'signup' | 'login' | 'phone' | 'google';

export const AuthModal: React.FC<AuthModalProps> = ({ onSuccess }) => {
  const { isAuthModalOpen, setIsAuthModalOpen, login, lang } = useApp();
  const bn = lang === 'bn';

  const [mode, setMode] = useState<AuthMode>('signup');
  const [phoneMethod, setPhoneMethod] = useState<'password' | 'otp'>('password');
  const [phoneSubMode, setPhoneSubMode] = useState<'login' | 'signup'>('signup');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState(false);

  if (!isAuthModalOpen) return null;

  const resetMessages = () => {
    setError('');
    setInfo('');
    setUnauthorizedDomain(false);
  };

  const handleGooglePopup = async () => {
    resetMessages();
    setGoogleLoading(true);
    try {
      const fbUser = await signInWithGooglePopup();
      if (!fbUser.email) {
        setError(bn ? 'গুগল অ্যাকাউন্টে ইমেইল পাওয়া যায়নি।' : 'No email returned from Google account.');
        return;
      }
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: fbUser.email,
          name: fbUser.displayName || fbUser.email.split('@')[0],
          avatarUrl: fbUser.photoURL || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Google authentication failed.');
      } else {
        login(data.token, data.user);
        onSuccess?.(data.user.displayName);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(bn ? 'গুগল সাইন-ইন বাতিল করা হয়েছে।' : 'Google sign-in was cancelled.');
      } else if (code === 'auth/popup-blocked') {
        setError(bn ? 'পপআপ ব্লক করা আছে। দয়া করে পপআপ অনুমতি দিন।' : 'Popup was blocked by your browser.');
      } else if (code === 'auth/unauthorized-domain') {
        setUnauthorizedDomain(true);
      } else {
        setError(bn ? 'গুগল সাইন-ইন সম্পন্ন করা যায়নি।' : 'Could not complete Google sign-in.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSendOtp = async () => {
    resetMessages();
    if (!phone.trim().startsWith('+')) {
      setError(
        bn
          ? 'কান্ট্রি কোডসহ ফোন নম্বর লিখুন (যেমন: +8801712345678)।'
          : 'Enter phone number with country code (e.g. +8801712345678).'
      );
      return;
    }
    setLoading(true);
    try {
      const result = await sendFirebasePhoneOtp(phone.trim(), 'ch-phone-recaptcha');
      setConfirmationResult(result);
      setInfo(bn ? 'আপনার ফোনে OTP কোড পাঠানো হয়েছে।' : 'OTP verification code sent to your phone.');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/operation-not-allowed') {
        setError(
          bn
            ? 'Firebase Console → Authentication → Sign-in method থেকে Phone চালু করুন। ততক্ষণ "Password" অপশন ব্যবহার করে লগইন করতে পারেন।'
            : 'Enable Phone Sign-In under Firebase Console → Authentication → Sign-in method. Meanwhile, you can use the Password option above.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setUnauthorizedDomain(true);
      } else if (code === 'auth/invalid-phone-number') {
        setError(bn ? 'সঠিক ফোন নম্বর দিন (উদা: +8801712345678)।' : 'Invalid phone number format (use +880...).');
      } else {
        setError(err instanceof Error ? err.message : 'Could not send OTP.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!confirmationResult || !otpCode.trim()) return;
    resetMessages();
    setLoading(true);
    try {
      const cred = await confirmationResult.confirm(otpCode.trim());
      const res = await fetch('/api/auth/phone/firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: cred.user.phoneNumber || phone.trim(),
          name: displayName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not complete phone verification.');
      } else {
        login(data.token, data.user);
        onSuccess?.(data.user.displayName);
      }
    } catch {
      setError(bn ? 'ভুল OTP কোড। আবার চেষ্টা করুন।' : 'Invalid OTP code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (mode === 'phone' && phoneMethod === 'otp') {
      if (confirmationResult) await handleVerifyOtp();
      else await handleSendOtp();
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        mode === 'signup'
          ? '/api/auth/signup'
          : mode === 'google'
          ? '/api/auth/google'
          : mode === 'phone'
          ? phoneSubMode === 'signup'
            ? '/api/auth/phone/signup'
            : '/api/auth/phone/login'
          : '/api/auth/login';

      const body =
        mode === 'signup'
          ? { email, password, username, displayName }
          : mode === 'google'
          ? { email, name: displayName || email.split('@')[0] }
          : mode === 'phone'
          ? phoneSubMode === 'signup'
            ? { phone, password, displayName, username }
            : { phone, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
      } else {
        login(data.token, data.user);
        onSuccess?.(data.user.displayName);
      }
    } catch {
      setError(bn ? 'সার্ভারে সংযোগ করা যায়নি।' : 'Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {mode === 'signup'
                ? bn ? 'নতুন অ্যাকাউন্ট তৈরি করুন' : 'Create Chat House Account'
                : mode === 'google'
                ? bn ? 'গুগল ইমেইল দিয়ে প্রবেশ করুন' : 'Continue with Google Email'
                : mode === 'phone'
                ? bn ? 'ফোন নম্বর দিয়ে লগইন করুন' : 'Continue with Phone Number'
                : bn ? 'চ্যাট হাউসে লগইন করুন' : 'Sign in to Chat House'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {bn
                ? 'প্রথম নিবন্ধিত ব্যবহারকারী স্বয়ংক্রিয়ভাবে প্ল্যাটফর্ম ওনার হবেন।'
                : 'The first registered user becomes the platform Owner.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Invisible Recaptcha container for Firebase SMS OTP */}
        <div id="ch-phone-recaptcha" />

        <div className="px-6 pt-5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'signup', label: bn ? 'সাইন আপ' : 'Sign Up' },
                { id: 'login', label: bn ? 'লগইন' : 'Login' },
                { id: 'phone', label: bn ? 'ফোন' : 'Phone' },
                { id: 'google', label: 'Google' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  resetMessages();
                  setConfirmationResult(null);
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {unauthorizedDomain && (
            <UnauthorizedDomainNotice lang={lang} showEmailFallbackNote />
          )}

          {error && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg">
              {error}
            </div>
          )}

          {info && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg">
              {info}
            </div>
          )}

          {mode === 'google' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGooglePopup}
                disabled={googleLoading || loading}
                className="w-full py-2.5 px-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2.5 shadow-xs"
              >
                {googleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                )}
                <span>{bn ? 'Google দিয়ে সাইন ইন করুন' : 'Sign in with Google'}</span>
              </button>
              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                <span>{bn ? 'অথবা ইমেইল দিয়ে' : 'or use email'}</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          )}

          {mode === 'phone' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => { setPhoneMethod('password'); resetMessages(); }}
                  className={`flex-1 py-1.5 rounded-lg border font-medium transition-colors ${
                    phoneMethod === 'password'
                      ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {bn ? 'ফোন + পাসওয়ার্ড' : 'Phone + Password'}
                </button>
                <button
                  type="button"
                  onClick={() => { setPhoneMethod('otp'); resetMessages(); setConfirmationResult(null); }}
                  className={`flex-1 py-1.5 rounded-lg border font-medium transition-colors ${
                    phoneMethod === 'otp'
                      ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {bn ? 'SMS OTP (Firebase)' : 'SMS OTP (Firebase)'}
                </button>
              </div>

              {phoneMethod === 'password' && (
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setPhoneSubMode('signup')}
                    className={`underline-offset-4 ${phoneSubMode === 'signup' ? 'text-sky-600 font-semibold underline' : ''}`}
                  >
                    {bn ? 'নতুন অ্যাকাউন্ট' : 'Create Account'}
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setPhoneSubMode('login')}
                    className={`underline-offset-4 ${phoneSubMode === 'login' ? 'text-sky-600 font-semibold underline' : ''}`}
                  >
                    {bn ? 'আগেই অ্যাকাউন্ট আছে' : 'Existing Account'}
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {bn ? 'ফোন নম্বর' : 'Phone Number'}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+8801712345678"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {phoneMethod === 'otp' && confirmationResult && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {bn ? '৬-ডিজিট OTP কোড' : '6-Digit OTP Code'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full pl-9 pr-3 py-2 text-sm font-mono tracking-widest bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              {(phoneSubMode === 'signup' || (phoneMethod === 'otp' && confirmationResult)) && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {bn ? 'পূর্ণ নাম' : 'Display Name'}
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      required={phoneMethod === 'password' && phoneSubMode === 'signup'}
                      placeholder="Md Faruq"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              {phoneMethod === 'password' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {bn ? 'পাসওয়ার্ড' : 'Password'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {(mode === 'signup' || mode === 'google') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {bn ? 'পূর্ণ নাম' : 'Display Name'}
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required={mode === 'signup'}
                  placeholder="Md Faruq"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {bn ? 'ইউজারনেম' : 'Username'}
              </label>
              <div className="relative">
                <AtSign className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  required
                  minLength={3}
                  placeholder="faruq_admin"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
            </div>
          )}

          {mode !== 'phone' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {mode === 'login'
                  ? bn ? 'ইমেইল বা ইউজারনেম' : 'Email or Username'
                  : bn ? 'ইমেইল ঠিকানা' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={mode === 'login' ? 'text' : 'email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@gmail.com"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {(mode === 'signup' || mode === 'login') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {bn ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'signup'
              ? bn ? 'অ্যাকাউন্ট তৈরি করুন' : 'Create Account'
              : mode === 'google'
              ? bn ? 'গুগল দিয়ে চালিয়ে যান' : 'Continue with Google'
              : mode === 'phone'
              ? phoneMethod === 'otp'
                ? confirmationResult
                  ? bn ? 'OTP যাচাই করুন' : 'Verify OTP & Sign In'
                  : bn ? 'OTP কোড পাঠান' : 'Send OTP Code'
                : phoneSubMode === 'signup'
                ? bn ? 'ফোন দিয়ে অ্যাকাউন্ট খুলুন' : 'Create Phone Account'
                : bn ? 'ফোন দিয়ে লগইন করুন' : 'Sign In with Phone'
              : bn ? 'লগইন করুন' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
};
