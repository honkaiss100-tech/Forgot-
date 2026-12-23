import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  AuthSession,
  getAuthErrorCode,
  getCurrentHostname,
  loginWithEmail,
  loginWithGoogle,
  loginWithGoogleRedirect,
  logoutAccount,
  mapAuthErrorToThai,
  registerWithEmail,
  resendVerification,
  sendResetPassword,
} from '../services/authService';
import { soundFx } from '../utils/soundFx';

type AuthModalTab = 'LOGIN' | 'REGISTER' | 'FORGOT';

interface AuthModalProps {
  open: boolean;
  session: AuthSession;
  syncStatus: 'IDLE' | 'SYNCING' | 'SYNCED' | 'LOCAL_ONLY' | 'ERROR';
  syncError?: string | null;
  onClose: () => void;
  onEnterAsGuest: () => void;
  onEnterGameNow: () => void;
  onManualCloudSync: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  session,
  syncStatus,
  syncError,
  onClose,
  onEnterAsGuest,
  onEnterGameNow,
  onManualCloudSync,
}) => {
  const [tab, setTab] = useState<AuthModalTab>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string>('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setErrorCode('');
    setInfoMsg(null);
    setCopiedHost(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  const isSignedIn = session.mode === 'FIREBASE' || session.mode === 'GUEST';
  const currentHost = getCurrentHostname();
  const showRedirectFallback =
    errorCode === 'auth/popup-blocked' || errorCode === 'auth/cancelled-popup-request';
  const showUnauthorizedDomainHelp = errorCode === 'auth/unauthorized-domain';

  const handleGoogleSignIn = async () => {
    if (loading) return;
    soundFx.tap();
    setLoading(true);
    setErrorMsg(null);
    setErrorCode('');
    setInfoMsg(null);
    try {
      await loginWithGoogle();
      soundFx.buff();
      onClose();
    } catch (err) {
      setErrorCode(getAuthErrorCode(err));
      setErrorMsg(mapAuthErrorToThai(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRedirectFallback = async () => {
    if (loading) return;
    soundFx.tap();
    setLoading(true);
    setErrorMsg(null);
    setErrorCode('');
    try {
      await loginWithGoogleRedirect();
    } catch (err) {
      setErrorCode(getAuthErrorCode(err));
      setErrorMsg(mapAuthErrorToThai(err));
      setLoading(false);
    }
  };

  const handleCopyHostname = async () => {
    if (!currentHost || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // Ignore clipboard permissions
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setErrorMsg('กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน');
      return;
    }
    soundFx.tap();
    setLoading(true);
    setErrorMsg(null);
    setErrorCode('');
    setInfoMsg(null);
    try {
      await loginWithEmail(email, password);
      soundFx.buff();
      onClose();
    } catch (err) {
      setErrorCode(getAuthErrorCode(err));
      setErrorMsg(mapAuthErrorToThai(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim() || !password) {
      setErrorMsg('กรุณากรอกอีเมลและรหัสผ่าน');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
      return;
    }
    soundFx.tap();
    setLoading(true);
    setErrorMsg(null);
    setErrorCode('');
    setInfoMsg(null);
    try {
      await registerWithEmail(email, password, username);
      soundFx.buff();
      setInfoMsg('สมัครสมาชิกสำเร็จ ส่งอีเมลยืนยันตัวตนแล้ว');
      onClose();
    } catch (err) {
      setErrorCode(getAuthErrorCode(err));
      setErrorMsg(mapAuthErrorToThai(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!email.trim()) {
      setErrorMsg('กรุณากรอกอีเมลที่ต้องการรีเซ็ตรหัสผ่าน');
      return;
    }
    soundFx.tap();
    setLoading(true);
    setErrorMsg(null);
    setErrorCode('');
    setInfoMsg(null);
    try {
      await sendResetPassword(email);
      soundFx.buff();
      setInfoMsg('ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณแล้ว');
    } catch (err) {
      setErrorCode(getAuthErrorCode(err));
      setErrorMsg(mapAuthErrorToThai(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGuestMode = () => {
    if (loading) return;
    soundFx.tap();
    onEnterAsGuest();
    onClose();
  };

  const handleLogout = async () => {
    if (loading) return;
    soundFx.tap();
    setLoading(true);
    setErrorMsg(null);
    setErrorCode('');
    setInfoMsg(null);
    try {
      await logoutAccount();
      setTab('LOGIN');
    } catch (err) {
      setErrorCode(getAuthErrorCode(err));
      setErrorMsg(mapAuthErrorToThai(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="zzz-auth-modal-title"
        className="relative w-full max-w-[430px] max-h-[94dvh] flex flex-col rounded-[22px] bg-[#181B22] border border-white/12 shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden text-[#F1EDE4] my-auto"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(255,255,255,0.022) 0px, rgba(255,255,255,0.022) 10px, transparent 10px, transparent 22px)',
        }}
      >
        {/* Top Brand & Signature Orange-Red Close Button */}
        <div className="compact-modal-header flex items-center justify-between px-6 pt-5 pb-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#D8FF00] text-[#090B10] font-bold text-xs shadow-[0_2px_0_#090B10] shrink-0">
              PR
            </span>
            <div className="min-w-0">
              <h2
                id="zzz-auth-modal-title"
                className="text-sm sm:text-base font-bold tracking-wider text-white truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                PIXEL RIDER PASS
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {isSignedIn ? 'บัญชีผู้บัญชาการและการซิงค์คลาวด์' : 'เข้าสู่ระบบด้วย Google หรือบัญชีของคุณ'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="ปิดหน้าต่าง"
            className="h-8 w-12 rounded-full bg-[#FF5A36] hover:bg-[#FF704F] active:translate-y-0.5 text-white flex items-center justify-center shadow-[0_3px_10px_rgba(255,90,54,0.4)] transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="compact-modal-body px-6 pb-6 pt-2 overflow-y-auto flex-1 min-h-0">
          {/* Status / Error Feedback */}
          {errorMsg && (
            <div className="mb-3 rounded-2xl bg-rose-950/75 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-100 space-y-2 leading-relaxed">
              <div>{errorMsg}</div>

              {showRedirectFallback && (
                <button
                  type="button"
                  onClick={handleGoogleRedirectFallback}
                  disabled={loading}
                  className="w-full min-h-[36px] rounded-full bg-white hover:bg-slate-100 text-[#111319] font-bold text-xs px-3 py-1.5 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>เข้าสู่ระบบ Google แบบเปลี่ยนหน้า (Redirect)</span>
                </button>
              )}

              {showUnauthorizedDomainHelp && currentHost && (
                <div className="rounded-xl bg-black/35 border border-white/10 p-2.5 space-y-1.5 text-[11px] text-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[#D8FF00] truncate">{currentHost}</span>
                    <button
                      type="button"
                      onClick={handleCopyHostname}
                      className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedHost ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedHost ? 'คัดลอกแล้ว' : 'คัดลอกโดเมน'}</span>
                    </button>
                  </div>
                  <p className="text-slate-300">
                    ไปที่ Firebase Console → Authentication → Settings → Authorized domains แล้วเพิ่มโดเมนนี้
                  </p>
                </div>
              )}
            </div>
          )}

          {infoMsg && (
            <div className="mb-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 px-3.5 py-2.5 text-xs text-emerald-200 leading-relaxed flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Signed-in Account Profile View */}
          {isSignedIn ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#111319] border border-white/10 p-4 flex items-center gap-3.5">
                {session.photoURL ? (
                  <img
                    src={session.photoURL}
                    alt={session.displayName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-white/20 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#242936] border border-white/15 flex items-center justify-center shrink-0">
                    {session.mode === 'GUEST' ? (
                      <Gamepad2 className="w-5 h-5 text-[#D8FF00]" />
                    ) : (
                      <UserIcon className="w-5 h-5 text-cyan-300" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-white truncate">{session.displayName}</div>
                  <div className="text-xs text-slate-400 truncate">
                    {session.email || 'ผู้เยี่ยมชม (Local Save)'}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-300">
                    {session.mode === 'FIREBASE' && session.emailVerified ? (
                      <>
                        <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>
                          {syncStatus === 'SYNCING'
                            ? 'กำลังซิงค์คลาวด์...'
                            : syncStatus === 'ERROR'
                              ? 'ซิงค์ไม่สำเร็จ (บันทึกในเครื่องแล้ว)'
                              : 'ซิงค์ข้อมูล Firebase คลาวด์แล้ว'}
                        </span>
                      </>
                    ) : session.mode === 'FIREBASE' && !session.emailVerified ? (
                      <>
                        <Mail className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="text-amber-300">รอยืนยันอีเมลเพื่อเปิดซิงค์คลาวด์</span>
                      </>
                    ) : (
                      <>
                        <HardDrive className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>บันทึกข้อมูลเฉพาะบนอุปกรณ์นี้</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {syncStatus === 'ERROR' && syncError && (
                <div className="rounded-xl bg-amber-950/50 border border-amber-500/35 px-3 py-2 text-[11px] text-amber-200 break-words">
                  รายละเอียดการซิงค์: {syncError}
                </div>
              )}

              {session.mode === 'FIREBASE' && !session.emailVerified && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    setErrorMsg(null);
                    try {
                      await resendVerification();
                      setInfoMsg('ส่งอีเมลยืนยันตัวตนอีกครั้งแล้ว กรุณาตรวจสอบกล่องจดหมาย');
                    } catch (err) {
                      setErrorMsg(mapAuthErrorToThai(err));
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-semibold px-4 py-2 transition-colors cursor-pointer"
                >
                  ส่งอีเมลยืนยันตัวตนอีกครั้ง
                </button>
              )}

              {session.mode === 'GUEST' && (
                <div className="rounded-xl bg-[#12151D] border border-white/10 p-3 space-y-2.5">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    เข้าสู่ระบบด้วยบัญชี Google เพื่อสำรองข้อมูลความคืบหน้าไว้บนคลาวด์และเล่นข้ามอุปกรณ์ได้
                  </p>
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    className="w-full min-h-[44px] rounded-full bg-white hover:bg-slate-100 text-[#111319] font-bold text-xs px-4 py-2 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleMark />}
                    <span>เชื่อมบัญชี Google ทันที</span>
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.ultimate();
                    onClose();
                    onEnterGameNow();
                  }}
                  disabled={loading}
                  className="w-full min-h-[46px] rounded-full bg-[#D8FF00] hover:bg-[#E7FF52] text-[#090B10] font-bold text-sm tracking-wide transition-colors cursor-pointer"
                >
                  เข้าสู่เกมทันที
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  {session.mode === 'FIREBASE' && session.emailVerified && (
                    <button
                      type="button"
                      disabled={loading || syncStatus === 'SYNCING'}
                      onClick={async () => {
                        soundFx.tap();
                        setLoading(true);
                        setErrorMsg(null);
                        try {
                          await onManualCloudSync();
                          setInfoMsg('อัปเดตข้อมูลขึ้นคลาวด์เรียบร้อย');
                        } catch (err) {
                          setErrorMsg(mapAuthErrorToThai(err));
                        } finally {
                          setLoading(false);
                        }
                      }}
                      className="min-h-[42px] rounded-full bg-[#252A37] hover:bg-[#303647] text-slate-200 text-xs font-semibold px-3 py-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'SYNCING' ? 'animate-spin' : ''}`} />
                      <span>ซิงค์คลาวด์</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loading}
                    className={`min-h-[42px] rounded-full bg-[#241B20] hover:bg-rose-950/70 border border-rose-500/30 text-rose-200 text-xs font-semibold px-3 py-2 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      session.mode === 'FIREBASE' && session.emailVerified ? '' : 'col-span-2'
                    }`}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>ออกจากระบบ / เปลี่ยนบัญชี</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Signed-out ZZZ Login / Register / Forgot Views */
            <div className="space-y-4">
              {/* Primary Google Sign-In CTA */}
              {tab === 'LOGIN' && (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full h-12 rounded-full bg-white hover:bg-[#F3F4F6] active:scale-[0.99] text-[#111319] font-bold text-sm shadow-[0_6px_20px_rgba(255,255,255,0.12)] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleMark />}
                  <span>เข้าสู่ระบบด้วย Google</span>
                </button>
              )}

              {tab === 'LOGIN' && (
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="h-px flex-1 bg-white/10" />
                  <span>หรือเข้าสู่ระบบด้วยอีเมล</span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>
              )}

              {tab === 'LOGIN' && (
                <form onSubmit={handleEmailLogin} className="space-y-3">
                  <div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="อีเมลบัญชีผู้ใช้"
                      autoComplete="email"
                      className="w-full h-11 rounded-full bg-[#111319] border border-white/12 focus:border-[#D8FF00] px-5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                    />
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="รหัสผ่าน"
                      autoComplete="current-password"
                      className="w-full h-11 rounded-full bg-[#111319] border border-white/12 focus:border-[#D8FF00] pl-5 pr-12 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setErrorCode('');
                        setInfoMsg(null);
                        setTab('REGISTER');
                      }}
                      className="text-slate-300 hover:text-[#D8FF00] transition-colors cursor-pointer"
                    >
                      ลงทะเบียนทันที
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setErrorCode('');
                        setInfoMsg(null);
                        setTab('FORGOT');
                      }}
                      className="text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      ลืมรหัสผ่าน
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-full bg-[#282D3B] hover:bg-[#D8FF00] text-white hover:text-[#0F1117] font-bold text-sm tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>เข้าสู่เกมด้วยอีเมล</span>
                  </button>
                </form>
              )}

              {tab === 'REGISTER' && (
                <form onSubmit={handleRegister} className="space-y-3">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ชื่อผู้บัญชาการ (แสดงในเกม)"
                    maxLength={40}
                    className="w-full h-11 rounded-full bg-[#111319] border border-white/12 focus:border-[#D8FF00] px-5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="อีเมล"
                    autoComplete="email"
                    className="w-full h-11 rounded-full bg-[#111319] border border-white/12 focus:border-[#D8FF00] px-5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
                    autoComplete="new-password"
                    className="w-full h-11 rounded-full bg-[#111319] border border-white/12 focus:border-[#D8FF00] px-5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="ยืนยันรหัสผ่าน"
                    autoComplete="new-password"
                    className="w-full h-11 rounded-full bg-[#111319] border border-white/12 focus:border-[#D8FF00] px-5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                  />

                  <div className="flex items-center justify-between px-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setErrorCode('');
                        setTab('LOGIN');
                      }}
                      className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      กลับไปหน้าเข้าสู่ระบบ
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-full bg-[#D8FF00] hover:bg-[#E7FF52] text-[#090B10] font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>สมัครสมาชิกและเข้าสู่เกม</span>
                  </button>
                </form>
              )}

              {tab === 'FORGOT' && (
                <form onSubmit={handleForgotPassword} className="space-y-3.5">
                  <p className="text-xs text-slate-300 leading-relaxed px-1">
                    กรอกอีเมลที่ใช้สมัครเพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่
                  </p>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="อีเมลบัญชีผู้ใช้"
                      className="w-full h-11 rounded-full bg-[#111319] border border-white/12 focus:border-cyan-400 pl-11 pr-5 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                    />
                  </div>
                  <div className="flex justify-end px-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setErrorCode('');
                        setInfoMsg(null);
                        setTab('LOGIN');
                      }}
                      className="text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      กลับไปหน้าเข้าสู่ระบบ
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-full bg-cyan-400 hover:bg-cyan-300 text-[#090B10] font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>ส่งอีเมลรีเซ็ตรหัสผ่าน</span>
                  </button>
                </form>
              )}

              {/* Quick Guest Play Option */}
              <div className="pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleGuestMode}
                  disabled={loading}
                  className="w-full h-10 rounded-full bg-[#12151E] hover:bg-[#1C2130] border border-white/10 text-slate-300 hover:text-[#D8FF00] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Gamepad2 className="w-4 h-4 text-[#D8FF00]" />
                  <span>เล่นแบบ Guest (บันทึกในเครื่องโดยไม่ต้องล็อกอิน)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const GoogleMark: React.FC = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 5.04c1.64 0 3.12.56 4.28 1.66l3.2-3.2C17.54 1.69 14.96.6 12 .6 7.46.6 3.55 3.21 1.66 7.01l3.73 2.9C6.28 7.21 8.91 5.04 12 5.04z"
    />
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47c-.29 1.51-1.14 2.8-2.4 3.66l3.7 2.87c2.16-1.99 3.72-4.93 3.72-8.77z"
    />
    <path
      fill="#FBBC05"
      d="M5.39 14.09a6.86 6.86 0 0 1 0-4.18l-3.73-2.9a11.38 11.38 0 0 0 0 9.98l3.73-2.9z"
    />
    <path
      fill="#34A853"
      d="M12 23.4c3.24 0 5.96-1.07 7.95-2.91l-3.7-2.87c-1.07.72-2.45 1.15-4.25 1.15-3.09 0-5.72-2.17-6.61-4.87l-3.73 2.9C3.55 20.79 7.46 23.4 12 23.4z"
    />
  </svg>
);
