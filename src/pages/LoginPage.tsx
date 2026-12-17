import { useId, useState } from 'react';

import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Lock,
  Mail,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Eye,
  EyeOff,
  User,
  UserPlus,
  LogIn,
  CheckCircle2,
  PlaneTakeoff,
  type LucideIcon,
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/api-services';
import Slide from '../components/animations/Slide';

type AuthTab = 'login' | 'register';
interface AuthFieldProps {
  label: string;
  icon: LucideIcon;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  minLength?: number;
  maxLength?: number;
  hint?: string;
  toggle?: {
    visible: boolean;
    onToggle: () => void;
    label: string;
  };
}

const AuthField: React.FC<AuthFieldProps> = ({
  label,
  icon: Icon,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete,
  disabled,
  minLength,
  maxLength,
  hint,
  toggle,
}) => {
  const id = useId();

  return (
    <div>
      <div className="field-shell min-h-16 has-disabled:opacity-60">
        <Icon className="h-4 w-4 shrink-0 text-slate-400" />

        <div className="min-w-0 flex-1">
          <label
            htmlFor={id}
            className="block text-[11px] font-medium uppercase tracking-wide text-muted"
          >
            {label}
          </label>

          <input
            id={id}
            type={type}
            required
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            autoComplete={autoComplete}
            disabled={disabled}
            minLength={minLength}
            maxLength={maxLength}
            className="input-field w-full font-semibold disabled:cursor-not-allowed"
          />
        </div>

        {toggle && (
          <button
            type="button"
            onClick={toggle.onToggle}
            aria-label={toggle.label}
            className="shrink-0 text-slate-400 transition-colors hover:text-primary"
          >
            {toggle.visible ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {hint && (
        <p className="ml-1 mt-1.5 text-[11px] text-muted">{hint}</p>
      )}
    </div>
  );
};
const LoginPage = () => {
  const navigate = useNavigate();
  const setSession = useAuth((state) => state.setSession);

  // Form states
  const [activeTab, setActiveTab] = useState<AuthTab>('login');

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // =========================
  // CHANGE TAB
  // =========================

  const changeTab = (tab: AuthTab) => {
    setActiveTab(tab);
    setError('');
    setSuccess('');
    setPassword('');
    setConfirmPassword('');
  };

  // =========================
  // LOGIN
  // =========================

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const result = await authApi.login({
        email: email.trim(),
        password,
      });

      if (!result?.access_token || !result?.user) {
        throw new Error('Invalid login response.');
      }

      setSession(result);

      navigate('/', { replace: true });

    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          setError('Wrong email or password.');
        } else if (err.response?.status === 403) {
          setError('This account is locked or inactive.');
        } else {
          setError(
            err.response?.data?.message ||
            'Login failed. Please try again.'
          );
        }
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Login failed. Please try again.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // =========================
  // REGISTER
  // =========================

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    const trimmedName = fullName.trim();
    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }

    if (!trimmedUsername) {
      setError('Please enter your username.');
      return;
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(trimmedUsername)) {
      setError(
        'Username must be 3-30 characters and contain only letters, numbers, or underscores.'
      );
      return;
    }

    if (!trimmedEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    setIsLoading(true);

    try {
      await authApi.register({
        full_name: trimmedName,
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      });

      setSuccess(
        'Account created successfully! You can now sign in.'
      );

      // Reset registration form
      setFullName('');
      setUsername('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');

      // Switch to login
      setActiveTab('login');

    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 409) {
          setError('Username or email is already registered.');
        } else if (err.response?.status === 422) {
          setError(
            err.response?.data?.message ||
            'Invalid registration information.'
          );
        } else {
          setError(
            err.response?.data?.message ||
            'Registration failed. Please try again.'
          );
        }
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Registration failed. Please try again.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  // =========================
  // RENDER
  // =========================

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white selection:bg-teal-100 overflow-hidden">

      {/* ================= LEFT PANEL ================= */}
 <Slide
  direction="right"
  className="hidden lg:flex lg:w-1/2"
  delay={0.2}
>
  <div
    className="relative flex min-h-screen w-full items-center justify-end overflow-hidden bg-cover"
    style={{
      backgroundImage: "url('/discover.png')",
      backgroundPosition: "20% center",
    }}
  >
    {/* Gradient: foto tetap terlihat di kiri, makin biru di kanan agar teks terbaca */}
    <div className="absolute inset-0 bg-linear-to-r from-transparent via-blue-900/30 to-blue-800/80" />

    {/* Content */}
    <div className="relative z-10 w-full max-w-xl px-10 text-left xl:px-14">
      {/* Badge */}
      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/5 px-4 py-1.5 text-sm font-medium text-white/95 backdrop-blur-sm">
        <Sparkles className="h-4 w-4 fill-yellow-300 text-yellow-300" />
        <span>Your Journey Starts Here</span>
      </div>

      {/* Headline */}
      <h1 className="mb-6 text-5xl font-bold leading-[1.1] tracking-tight text-white drop-shadow-lg xl:text-6xl">
        Discover the world.
        <br />
        <span className="text-secondary">Fly with confidence.</span>
      </h1>

      {/* Description */}
      <p className="mb-10 max-w-md text-base leading-relaxed text-white/90 drop-shadow xl:text-lg">
        Find the right flight, secure your booking, and get ready for your
        next adventure. Everything you need for a smoother journey starts
        with Aira Fly.
      </p>

      {/* Feature cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/20 bg-white/10 p-6 text-left backdrop-blur-md">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <h3 className="mb-1.5 text-base font-semibold text-white">
            Book with Confidence
          </h3>
          <p className="text-sm leading-snug text-white/80">
            Secure booking and payment for peace of mind.
          </p>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white/10 p-6 text-left backdrop-blur-md">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary">
            <PlaneTakeoff className="h-6 w-6 text-white" />
          </div>
          <h3 className="mb-1.5 text-base font-semibold text-white">
            Travel Made Easy
          </h3>
          <p className="text-sm leading-snug text-white/80">
            Search flights and manage your journey in one place.
          </p>
        </div>
      </div>
    </div>
  </div>
</Slide>
      {/* ================= RIGHT PANEL ================= */}
      {/* ================= RIGHT PANEL ================= */}

      <Slide
        direction="left"
        className="flex flex-1 items-center justify-center"
        delay={0.2}
      >
        <div className="relative flex min-h-screen w-full items-center justify-center bg-bg p-6 sm:p-10 lg:p-12">
          <div className="absolute inset-x-0 top-0 h-1 bg-primary lg:hidden" />

          <div className="w-full max-w-md space-y-6">
            {/* BRAND */}

            <div className="flex items-center justify-center gap-2 lg:justify-start">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
                <PlaneTakeoff className="h-4 w-4" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight">
                Aira Fly
              </span>
            </div>

            {/* HEADER */}

            <div className="text-center lg:text-left">
              <h2 className="font-display text-3xl font-bold tracking-tight text-ink">
                {activeTab === 'login'
                  ? 'Welcome back!'
                  : 'Create your account'}
              </h2>

              <p className="mt-2 text-sm text-muted">
                {activeTab === 'login'
                  ? 'Sign in to manage your bookings and wallet.'
                  : 'Register to get started with your account.'}
              </p>
            </div>

            {/* CARD */}

            <div className="card space-y-5 p-5 md:p-6">
              {/* TABS */}

              <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                {(
                  [
                    { key: 'login', label: 'Sign In', icon: LogIn },
                    { key: 'register', label: 'Register', icon: UserPlus },
                  ] as const
                ).map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => changeTab(key)}
                    disabled={isLoading}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2.5 text-sm font-semibold transition-all ${
                      activeTab === key
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>

              {/* SUCCESS */}

              {success && (
                <div className="flex items-center gap-3 rounded-lg border border-emerald-100 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {success}
                </div>
              )}

              {/* FORM */}

              <form
                onSubmit={
                  activeTab === 'login' ? handleLogin : handleRegister
                }
                className="space-y-3"
              >
                {activeTab === 'register' && (
                  <>
                    <AuthField
                      label="Full name"
                      icon={User}
                      autoComplete="name"
                      placeholder="John Doe"
                      disabled={isLoading}
                      value={fullName}
                      onChange={setFullName}
                    />

                    <AuthField
                      label="Username"
                      icon={User}
                      autoComplete="username"
                      placeholder="johndoe"
                      minLength={3}
                      maxLength={30}
                      disabled={isLoading}
                      value={username}
                      onChange={setUsername}
                      hint="3-30 characters. Letters, numbers and underscores only."
                    />
                  </>
                )}

                <AuthField
                  label="Email address"
                  icon={Mail}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  disabled={isLoading}
                  value={email}
                  onChange={setEmail}
                />

                <AuthField
                  label="Password"
                  icon={Lock}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    activeTab === 'login' ? 'current-password' : 'new-password'
                  }
                  placeholder="••••••••"
                  disabled={isLoading}
                  value={password}
                  onChange={setPassword}
                  toggle={{
                    visible: showPassword,
                    onToggle: () => setShowPassword((prev) => !prev),
                    label: 'Toggle password visibility',
                  }}
                />

                {activeTab === 'register' && (
                  <div>
                    <AuthField
                      label="Confirm password"
                      icon={Lock}
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      disabled={isLoading}
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      toggle={{
                        visible: showConfirmPassword,
                        onToggle: () =>
                          setShowConfirmPassword((prev) => !prev),
                        label: 'Toggle confirm password visibility',
                      }}
                    />

                    {confirmPassword && (
                      <p
                        className={`ml-1 mt-1.5 text-xs font-medium ${
                          password === confirmPassword
                            ? 'text-emerald-600'
                            : 'text-rose-500'
                        }`}
                      >
                        {password === confirmPassword
                          ? 'Passwords match'
                          : 'Passwords do not match'}
                      </p>
                    )}
                  </div>
                )}

                {/* ERROR */}

                {error && (
                  <div
                    role="alert"
                    className="flex items-center gap-3 rounded-lg border border-rose-100 bg-rose-50 p-3.5 text-xs font-semibold text-rose-600"
                  >
                    <div className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-rose-500" />
                    {error}
                  </div>
                )}

                {/* SUBMIT */}

                <button
                  type="submit"
                  disabled={
                    isLoading ||
                    (activeTab === 'register' && password !== confirmPassword)
                  }
                  className="btn-primary group mt-2 min-h-12 w-full text-sm"
                >
                  {isLoading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      <span>
                        {activeTab === 'login'
                          ? 'Signing in...'
                          : 'Creating account...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {activeTab === 'login' ? 'Sign in' : 'Create account'}
                      </span>
                      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* SWITCH TAB */}

            <p className="text-center text-sm text-muted">
              {activeTab === 'login' ? (
                <>
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => changeTab('register')}
                    className="font-semibold text-primary hover:underline"
                  >
                    Register now
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => changeTab('login')}
                    className="font-semibold text-primary hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </Slide>
    </div>
  );
};

export default LoginPage;

