import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Pill,
  ShieldCheck,
  UserRound,
  AlertCircle,
  Loader2,
  Building2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

const roles = [
  { value: 'ROLE_ADMIN', label: 'Admin Login', description: 'Store owner and administration' },
  { value: 'ROLE_STAFF', label: 'Staff Login', description: 'Team member and counter access' },
];

export default function LoginPage({ onRegisterStore }) {
  const { login } = useStore();
  const [selectedRole, setSelectedRole] = useState('ROLE_ADMIN');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setLoading(true);
    try {
      await login(loginEmail, loginPassword, selectedRole);
    } catch (error) {
      setErrorMessage(error.message || 'Unable to sign in. Check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#062c30] text-white">
      <div className="mx-auto grid min-h-screen max-w-7xl items-center gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-12">
        <section className="hidden max-w-xl lg:block">
          <div className="mb-12 inline-flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-400 text-[#062c30] shadow-lg shadow-teal-950/30">
              <Pill className="h-7 w-7" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">MedStore</p>
              <p className="text-xs font-medium tracking-[0.18em] text-teal-200/75">PHARMACY OPERATIONS</p>
            </div>
          </div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-teal-300">A calmer way to run your pharmacy</p>
          <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight text-white">
            Every batch and bill, <span className="text-teal-300">in one place.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-teal-100/70">
            Manage your store inventory, track expiry dates, record purchases, and serve customers with confidence.
          </p>
          <div className="mt-10 grid grid-cols-2 gap-3">
            {['Batch-level stock control', 'Store-scoped team access', 'Fast counter billing', 'Clear business reports'].map((feature) => (
              <div key={feature} className="rounded-xl border border-teal-800/80 bg-teal-950/30 px-4 py-3 text-sm text-teal-50/90">
                <ShieldCheck className="mb-2 h-4 w-4 text-teal-300" />
                {feature}
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-md animate-[fade-in_350ms_ease-out]">
          <div className="mb-6 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-400 text-[#062c30]">
              <Pill className="h-7 w-7" />
            </div>
            <p className="text-xl font-bold">MedStore</p>
            <p className="mt-1 text-xs tracking-wide text-teal-200/75">PHARMACY OPERATIONS</p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white p-6 text-slate-800 shadow-2xl shadow-black/20 sm:p-9">
            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">Welcome back</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Sign in to your store</h2>
              <p className="mt-1 text-sm text-slate-500">Choose your account type to continue.</p>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5" role="tablist" aria-label="Select account type">
              {roles.map((role) => {
                const active = selectedRole === role.value;
                const Icon = role.value === 'ROLE_ADMIN' ? ShieldCheck : UserRound;
                return (
                  <button
                    key={role.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => { setSelectedRole(role.value); setErrorMessage(''); }}
                    className={`rounded-lg px-3 py-3 text-left transition-all duration-200 ${
                      active ? 'bg-white text-teal-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <Icon className="h-4 w-4" /> {role.label}
                    </span>
                    <span className="mt-1 block pl-6 text-[10px] leading-4 text-slate-500">{role.description}</span>
                  </button>
                );
              })}
            </div>

            {errorMessage && (
              <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-700">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(event) => setLoginEmail(event.target.value)}
                    placeholder="you@yourstore.com"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(event) => setLoginPassword(event.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-12 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-teal-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/15 transition hover:-translate-y-0.5 hover:bg-teal-900 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in...</> : <>Sign in <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={onRegisterStore}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 px-4 py-3 text-sm font-semibold text-teal-800 transition hover:border-teal-400 hover:bg-teal-50"
              >
                <Building2 className="h-4 w-4" /> Register Your Medical Store
              </button>
              <p className="mt-3 text-center text-xs text-slate-400">Staff accounts are created by your Store Admin.</p>
            </div>
          </div>
          <p className="mt-5 text-center text-xs text-teal-100/50">Secure sign in powered by your store's JWT-protected account.</p>
        </section>
      </div>
    </main>
  );
}
