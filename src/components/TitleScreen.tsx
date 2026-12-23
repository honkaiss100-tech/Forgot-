import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  HardDrive,
  Info,
  LogIn,
  MonitorSmartphone,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AuthSession } from '../services/authService';
import { getCurrentGraphicsSettings, subscribeGraphicsSettings } from '../utils/graphicsSettings';
import { getMainThemeBgmUrl, soundFx } from '../utils/soundFx';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  session: AuthSession;
  authReady: boolean;
  soundEnabled: boolean;
  syncStatus: 'IDLE' | 'SYNCING' | 'SYNCED' | 'LOCAL_ONLY' | 'ERROR';
  onToggleSound: () => void;
  onOpenSoundSettings: () => void;
  onOpenGraphicsSettings: () => void;
  onOpenAuthModal: () => void;
  onStartGame: () => void;
}

const TITLE_ARTWORK_URL = `${import.meta.env.BASE_URL}assets/aistudio/IMG_2877_1c0dd6e3.png`;

interface PixelSparkSpec {
  id: number;
  left: string;
  top: string;
  size: number;
  color: string;
  glow: string;
  kind: 'diamond' | 'square' | 'cross';
  duration: string;
  delay: string;
}

const PIXEL_SPARKS: PixelSparkSpec[] = [
  { id: 1, left: '7%', top: '26%', size: 6, color: '#F472B6', glow: 'rgba(244,114,182,0.85)', kind: 'diamond', duration: '4.1s', delay: '0s' },
  { id: 2, left: '14%', top: '64%', size: 8, color: '#FACC15', glow: 'rgba(250,204,21,0.85)', kind: 'cross', duration: '2.5s', delay: '0.4s' },
  { id: 3, left: '22%', top: '18%', size: 5, color: '#38BDF8', glow: 'rgba(56,189,248,0.85)', kind: 'square', duration: '4.8s', delay: '0.9s' },
  { id: 4, left: '31%', top: '74%', size: 6, color: '#F472B6', glow: 'rgba(244,114,182,0.8)', kind: 'diamond', duration: '3.9s', delay: '1.2s' },
  { id: 5, left: '43%', top: '16%', size: 7, color: '#FDE047', glow: 'rgba(253,224,71,0.85)', kind: 'cross', duration: '2.2s', delay: '0.7s' },
  { id: 6, left: '54%', top: '22%', size: 5, color: '#38BDF8', glow: 'rgba(56,189,248,0.9)', kind: 'square', duration: '4.5s', delay: '1.7s' },
  { id: 7, left: '66%', top: '17%', size: 6, color: '#FACC15', glow: 'rgba(250,204,21,0.85)', kind: 'diamond', duration: '3.7s', delay: '0.3s' },
  { id: 8, left: '78%', top: '27%', size: 8, color: '#38BDF8', glow: 'rgba(56,189,248,0.9)', kind: 'cross', duration: '2.6s', delay: '1.1s' },
  { id: 9, left: '88%', top: '61%', size: 6, color: '#F472B6', glow: 'rgba(244,114,182,0.85)', kind: 'diamond', duration: '4.3s', delay: '0.6s' },
  { id: 10, left: '92%', top: '38%', size: 5, color: '#FDE047', glow: 'rgba(253,224,71,0.85)', kind: 'square', duration: '3.8s', delay: '1.9s' },
  { id: 11, left: '19%', top: '81%', size: 5, color: '#38BDF8', glow: 'rgba(56,189,248,0.85)', kind: 'square', duration: '4.6s', delay: '2.1s' },
  { id: 12, left: '74%', top: '76%', size: 7, color: '#F472B6', glow: 'rgba(244,114,182,0.85)', kind: 'cross', duration: '2.4s', delay: '1.4s' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  session,
  authReady,
  soundEnabled,
  syncStatus,
  onToggleSound,
  onOpenSoundSettings,
  onOpenGraphicsSettings,
  onOpenAuthModal,
  onStartGame,
}) => {
  const bgRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<HTMLDivElement | null>(null);
  const parallaxRafRef = useRef<number>(0);
  const targetParallaxRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [entering, setEntering] = useState(false);
  const [showServerInfo, setShowServerInfo] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(true);

  const isAuthenticatedOrGuest = session.mode === 'FIREBASE' || session.mode === 'GUEST';

  const applyParallaxTransforms = (x: number, y: number) => {
    if (bgRef.current) {
      bgRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
    if (particlesRef.current) {
      particlesRef.current.style.transform = `translate3d(${x * -0.8}px, ${y * -0.7}px, 0)`;
    }
  };

  useEffect(() => {
    soundFx.playBgm('title-screen', getMainThemeBgmUrl(), { baseGain: 0.56, fadeInMs: 650 });
    return () => {
      soundFx.releaseBgm('title-screen', 480);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeGraphicsSettings((next) => {
      if (!next.parallax) {
        targetParallaxRef.current = { x: 0, y: 0 };
        applyParallaxTransforms(0, 0);
      }
    });
    return () => {
      unsubscribe();
      if (parallaxRafRef.current) {
        window.cancelAnimationFrame(parallaxRafRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !getCurrentGraphicsSettings().parallax) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    targetParallaxRef.current = { x: nx * -9, y: ny * -5 };
    if (!parallaxRafRef.current) {
      parallaxRafRef.current = window.requestAnimationFrame(() => {
        parallaxRafRef.current = 0;
        const { x, y } = targetParallaxRef.current;
        applyParallaxTransforms(x, y);
      });
    }
  };

  const handlePointerLeave = () => {
    targetParallaxRef.current = { x: 0, y: 0 };
    if (parallaxRafRef.current) {
      window.cancelAnimationFrame(parallaxRafRef.current);
      parallaxRafRef.current = 0;
    }
    applyParallaxTransforms(0, 0);
  };

  const triggerPlayFlow = () => {
    if (entering) return;
    if (!isAuthenticatedOrGuest) {
      soundFx.tap();
      onOpenAuthModal();
      return;
    }
    soundFx.tap();
    setEntering(true);
    onStartGame();
    window.setTimeout(() => {
      setEntering(false);
    }, 500);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative h-full w-full overflow-hidden bg-[#0E0A14] select-none flex flex-col justify-between pt-safe pb-safe pl-safe pr-safe"
    >
      {/* Fallback / Edge-Fill Ambient Layer for Ultra-Wide & 4:3 Viewports */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, #422618 0%, #1F1224 55%, #090A12 100%)',
        }}
      >
        {imageLoaded && (
          <img
            src={TITLE_ARTWORK_URL}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center scale-110 blur-xl opacity-55 brightness-75"
          />
        )}
      </div>

      {/* Main 16-Bit Pixel Key Art Backdrop with Parallax & Living Breath */}
      <div
        ref={bgRef}
        className="absolute inset-[-14px] pointer-events-none transition-transform duration-300 ease-out"
        style={{ transform: 'translate3d(0px, 0px, 0)' }}
      >
        <div className="w-full h-full animate-zzz-poster">
          <div className="w-full h-full animate-title-keyart-breathe">
            {imageLoaded ? (
              <img
                src={TITLE_ARTWORK_URL}
                alt="Kamen Rider My-th Pixel Rider Heroes Key Art"
                referrerPolicy="no-referrer"
                onError={() => setImageLoaded(false)}
                className="title-keyart-img w-full h-full object-cover object-[50%_32%] sm:object-[50%_38%] lg:object-center pixelated"
              />
            ) : (
              <div
                className="w-full h-full flex flex-col items-center justify-center gap-2 text-center px-6"
                style={{
                  background:
                    'radial-gradient(circle at 50% 45%, rgba(250,204,21,0.22), rgba(56,189,248,0.14) 45%, #090B12 85%)',
                }}
              >
                <span
                  className="text-2xl sm:text-4xl font-bold tracking-[0.16em] text-[#FACC15]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  PIXEL RIDER
                </span>
                <span className="text-xs font-mono tracking-widest text-cyan-300">
                  KAMEN RIDER MY-TH
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Animated Pixel VFX Layer: Sunburst Aura, Light Sweep & Floating Pixel Sparks */}
      <div
        ref={particlesRef}
        aria-hidden="true"
        className="title-vfx-layer absolute inset-0 pointer-events-none overflow-hidden transition-transform duration-300 ease-out"
      >
        {/* Warm Sunburst Pulse Behind Center Hero */}
        <div
          className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[78vw] max-w-[820px] aspect-square rounded-full animate-title-sunpulse"
          style={{
            background:
              'radial-gradient(circle, rgba(253,224,71,0.34) 0%, rgba(56,189,248,0.14) 38%, transparent 70%)',
            mixBlendMode: 'screen',
          }}
        />

        {/* Diagonal Arcade Shine Sweep */}
        <div
          className="absolute inset-y-0 left-0 w-[34%] animate-title-sweep"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.16) 48%, rgba(56,189,248,0.18) 55%, transparent 100%)',
          }}
        />

        {/* Floating Pixel Sparks & Crystals */}
        {PIXEL_SPARKS.map((spark) => {
          const isCross = spark.kind === 'cross';
          return (
            <div
              key={spark.id}
              className={`absolute ${isCross ? 'animate-title-pixel-twinkle' : 'animate-title-pixel-float'}`}
              style={
                {
                  left: spark.left,
                  top: spark.top,
                  '--px-dur': spark.duration,
                  '--px-delay': spark.delay,
                } as React.CSSProperties
              }
            >
              {isCross ? (
                <div
                  className="relative"
                  style={{ width: spark.size * 2, height: spark.size * 2 }}
                >
                  <span
                    className="absolute left-1/2 top-0 -translate-x-1/2"
                    style={{
                      width: Math.max(2, Math.round(spark.size * 0.36)),
                      height: '100%',
                      backgroundColor: spark.color,
                      boxShadow: `0 0 8px ${spark.glow}`,
                    }}
                  />
                  <span
                    className="absolute top-1/2 left-0 -translate-y-1/2"
                    style={{
                      height: Math.max(2, Math.round(spark.size * 0.36)),
                      width: '100%',
                      backgroundColor: spark.color,
                      boxShadow: `0 0 8px ${spark.glow}`,
                    }}
                  />
                </div>
              ) : (
                <span
                  className={`block ${spark.kind === 'diamond' ? 'rotate-45' : ''}`}
                  style={{
                    width: spark.size,
                    height: spark.size,
                    backgroundColor: spark.color,
                    boxShadow: `0 0 10px ${spark.glow}`,
                  }}
                />
              )}
            </div>
          );
        })}

        {/* Subtle 16-Bit Scanlines */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.65) 0px, rgba(0,0,0,0.65) 1px, transparent 1px, transparent 4px)',
          }}
        />
      </div>

      {/* Top & Bottom Edge Scrims for Sharp HUD Legibility Across All Devices */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-20 sm:h-24 pointer-events-none bg-gradient-to-b from-[#070911]/82 via-[#070911]/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 sm:h-32 pointer-events-none bg-gradient-to-t from-[#07080F]/96 via-[#07080F]/70 to-transparent"
      />

      {/* Pixel Arcade Corner Framing Brackets */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-2 sm:inset-3 z-10 opacity-45">
        <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#38BDF8]" />
        <span className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#FACC15]" />
        <span className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#F43F5E]" />
        <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[#38BDF8]" />
      </div>

      {/* Enter-Game Flash Feedback */}
      {entering && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-30 pointer-events-none bg-gradient-to-r from-cyan-300/60 via-amber-200/75 to-rose-400/60 animate-title-enter-flash"
        />
      )}

      {/* Full-Stage Clickable Area (Same behavior as clicking the arcade cabinet screen) */}
      <button
        type="button"
        onClick={triggerPlayFlow}
        aria-label={isAuthenticatedOrGuest ? 'แตะหน้าจอเพื่อเข้าสู่เกม Pixel Rider' : 'แตะหน้าจอเพื่อเข้าสู่ระบบ'}
        className="absolute inset-0 z-10 cursor-pointer bg-transparent focus-visible:outline-none"
      />

      {/* Top Row: Account Chip (Left) & PWA Install + Edition Badge (Right) */}
      <header className="title-header relative z-20 shrink-0 flex items-center justify-between px-3 sm:px-6 pt-2 sm:pt-3.5 gap-2 sm:gap-3 pointer-events-none">
        <button
          type="button"
          onClick={() => {
            soundFx.tap();
            onOpenAuthModal();
          }}
          className="pointer-events-auto group pixel-title-btn min-h-[34px] sm:min-h-[40px] max-w-[230px] sm:max-w-xs px-2.5 sm:px-3.5 py-1 bg-[#0B0E19]/88 hover:bg-[#141A2E]/95 border-[#38BDF8]/65 hover:border-[#FACC15] backdrop-blur-md flex items-center gap-2 sm:gap-2.5 text-left cursor-pointer"
        >
          {session.photoURL ? (
            <img
              src={session.photoURL}
              alt={session.displayName}
              referrerPolicy="no-referrer"
              className="w-6 h-6 object-cover border border-[#38BDF8]/70 shrink-0"
            />
          ) : (
            <span className="w-6 h-6 bg-[#172038] border border-white/15 flex items-center justify-center shrink-0 group-hover:border-[#FACC15]/70 transition-colors">
              {isAuthenticatedOrGuest ? (
                <UserIcon className="w-3.5 h-3.5 text-[#FACC15]" />
              ) : (
                <LogIn className="w-3.5 h-3.5 text-cyan-300" />
              )}
            </span>
          )}
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">
              {!authReady
                ? 'กำลังตรวจสอบบัญชี...'
                : session.mode === 'FIREBASE'
                  ? session.displayName
                  : session.mode === 'GUEST'
                    ? 'Guest Commander'
                    : 'เข้าสู่ระบบ / Login'}
            </div>
            <div className="text-[10px] text-slate-300/90 truncate flex items-center gap-1">
              {session.mode === 'FIREBASE' ? (
                <>
                  <Cloud className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                  <span>{session.emailVerified ? 'Cloud Sync' : 'รอการยืนยันอีเมล'}</span>
                </>
              ) : session.mode === 'GUEST' ? (
                <>
                  <HardDrive className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                  <span>Local Save · แตะเพื่อเชื่อมบัญชี</span>
                </>
              ) : (
                <span>แตะเพื่อเข้าสู่ระบบหรือเล่นแบบ Guest</span>
              )}
            </div>
          </div>
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <PWAInstallButton variant="title" />
          <div className="hidden sm:flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-mono text-slate-100 bg-[#0B0E19]/85 border-2 border-[#090A0F] outline outline-1 outline-[#FACC15]/45 px-2.5 sm:px-3.5 py-1.5 backdrop-blur-md shadow-[0_3px_0_#07080D]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
            <span className="whitespace-nowrap">PIXEL RIDER · MY-TH</span>
          </div>
        </div>
      </header>

      {/* Open Center Stage — Lets the 3 Riders, Sunburst & MY-TH Emblem Shine Unobstructed */}
      <div className="relative z-10 flex-1 min-h-0 pointer-events-none" />

      {/* Bottom Arcade Bar: Version/Login (Left), Animated Pixel Play CTA (Center), Tool Dock (Right) */}
      <footer className="title-footer relative z-20 shrink-0 px-3 sm:px-6 pb-2 sm:pb-4 pt-1 flex items-end justify-between gap-2 sm:gap-3 pointer-events-none">
        {/* Bottom Left: Quick Account / Edition */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              onOpenAuthModal();
            }}
            title="ตั้งค่าบัญชี / Login"
            aria-label="ตั้งค่าบัญชี / Login"
            className="pixel-title-btn h-8 w-8 sm:h-9 sm:w-9 bg-[#0D1120]/90 hover:bg-[#171E36] border-cyan-400/50 hover:border-[#FACC15] text-slate-100 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FACC15]" />
          </button>
          <span className="hidden md:inline text-[11px] font-mono text-amber-200/90 tracking-wider drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
            VER 2.4 · MY-TH EDITION
          </span>
        </div>

        {/* Bottom Center: Stylized 16-Bit Pixel Primary Action CTA */}
        <div className="pointer-events-auto flex flex-col items-center gap-1 min-w-0">
          <div className="animate-title-cta-float">
            <button
              type="button"
              onClick={triggerPlayFlow}
              className="group relative overflow-hidden min-h-[38px] sm:min-h-[46px] px-4 sm:px-9 py-1.5 sm:py-2 bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#EA580C] hover:from-[#FFFFFF] hover:via-[#FDE047] hover:to-[#F59E0B] text-[#090A0F] border-2 border-[#090A0F] shadow-[inset_0_2px_0_rgba(255,255,255,0.65),inset_0_-3px_0_rgba(124,45,18,0.65),0_4px_0_#07080D,0_0_24px_rgba(250,204,21,0.5)] hover:shadow-[inset_0_2px_0_rgba(255,255,255,0.85),inset_0_-3px_0_rgba(124,45,18,0.6),0_6px_0_#07080D,0_0_32px_rgba(56,189,248,0.65)] font-bold text-xs sm:text-base tracking-[0.12em] sm:tracking-[0.15em] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[0_1px_0_#07080D] cursor-pointer whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {/* Pixel Corner Studs */}
              <span aria-hidden="true" className="absolute top-0.5 left-0.5 w-1.5 h-1.5 bg-[#090A0F]/75" />
              <span aria-hidden="true" className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-[#090A0F]/75" />
              <span aria-hidden="true" className="absolute bottom-0.5 left-0.5 w-1.5 h-1.5 bg-[#090A0F]/75" />
              <span aria-hidden="true" className="absolute bottom-0.5 right-0.5 w-1.5 h-1.5 bg-[#090A0F]/75" />

              {/* Sweeping Diagonal Pixel Gleam */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/75 to-transparent animate-title-btn-gleam"
              />

              <span className="relative inline-flex items-center gap-1.5 sm:gap-2.5">
                <span
                  aria-hidden="true"
                  className="text-[10px] sm:text-xs text-[#991B1B] animate-title-pixel-blink"
                  style={{ '--blink-dx': '2px' } as React.CSSProperties}
                >
                  ▶
                </span>
                <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current shrink-0 transition-transform duration-150 group-hover:scale-110" />
                <span>{isAuthenticatedOrGuest ? 'PRESS TO PLAY' : 'LOGIN TO PLAY'}</span>
                <span
                  aria-hidden="true"
                  className="text-[10px] sm:text-xs text-[#991B1B] animate-title-pixel-blink"
                  style={{ '--blink-dx': '-2px' } as React.CSSProperties}
                >
                  ◀
                </span>
              </span>
            </button>
          </div>

          <span className="title-cta-hint hidden sm:block text-[10.5px] font-mono text-slate-200/95 tracking-widest text-center drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]">
            {isAuthenticatedOrGuest ? 'แตะหน้าจอหรือกดปุ่มเพื่อเริ่มเล่น' : 'เข้าสู่ระบบหรือเลือกเล่นแบบ Guest'}
          </span>
        </div>

        {/* Bottom Right: Pixel Action Tool Dock */}
        <div className="pointer-events-auto relative flex items-center gap-1.5 sm:gap-2">
          {showServerInfo && (
            <div className="absolute bottom-11 sm:bottom-12 right-0 w-60 bg-[#0D1120]/95 pixel-frame-gold p-3 shadow-2xl backdrop-blur-md text-xs space-y-1.5">
              <div className="font-bold text-[#FACC15]">สถานะการบันทึกข้อมูล</div>
              <div className="text-slate-200 leading-relaxed">
                {session.mode === 'FIREBASE'
                  ? syncStatus === 'SYNCED'
                    ? 'เชื่อมต่อ Firebase Firestore แล้ว บันทึกข้อมูลอัตโนมัติ'
                    : session.emailVerified
                      ? 'กำลังเตรียมการซิงค์คลาวด์ Firebase'
                      : 'รอยืนยันอีเมลเพื่อเปิดซิงค์คลาวด์ (บันทึกในเครื่องอยู่)'
                  : 'กำลังใช้บันทึกในเครื่อง (Local Save) คุณสามารถเชื่อมบัญชี Google ได้ทุกเมื่อ'}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              setShowServerInfo((v) => !v);
            }}
            aria-label="ข้อมูลการซิงค์เซฟ"
            title="ข้อมูลการซิงค์เซฟ"
            className="pixel-title-btn group h-8 w-8 sm:h-9 sm:w-9 bg-[#0D1120]/90 hover:bg-[#162038] border-cyan-400/50 hover:border-cyan-300 text-slate-200 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 transition-transform duration-150 group-hover:scale-110" />
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleSound();
            }}
            aria-label={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
            title={soundEnabled ? 'ปิดเสียงทั้งหมด' : 'เปิดเสียงทั้งหมด'}
            className="pixel-title-btn group h-8 w-8 sm:h-9 sm:w-9 bg-[#0D1120]/90 hover:bg-[#162038] border-amber-400/45 hover:border-[#FACC15] text-slate-200 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FACC15] transition-transform duration-150 group-hover:scale-110" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 transition-transform duration-150 group-hover:scale-110" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              onOpenGraphicsSettings();
            }}
            aria-label="ตั้งค่ากราฟิก"
            title="ตั้งค่ากราฟิกและความลื่นไหล"
            className="pixel-title-btn group h-8 w-8 sm:h-9 sm:w-9 bg-[#0D1120]/90 hover:bg-[#162038] border-sky-400/45 hover:border-sky-300 text-slate-200 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            <MonitorSmartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-300 transition-transform duration-150 group-hover:scale-110" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              onOpenSoundSettings();
            }}
            aria-label="ตั้งค่าเสียง"
            title="ตั้งค่าเสียง (Sound Settings)"
            className="pixel-title-btn group h-8 w-8 sm:h-9 sm:w-9 bg-[#0D1120]/90 hover:bg-[#162038] border-rose-400/45 hover:border-rose-300 text-slate-200 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-300 transition-transform duration-150 group-hover:scale-110" />
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              onOpenAuthModal();
            }}
            aria-label="จัดการบัญชี"
            title="จัดการบัญชี"
            className="pixel-title-btn group h-8 w-8 sm:h-9 sm:w-9 bg-[#0D1120]/90 hover:bg-[#162038] border-white/25 hover:border-[#FACC15] text-slate-200 flex items-center justify-center backdrop-blur-md cursor-pointer"
          >
            <UserIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white transition-transform duration-150 group-hover:scale-110" />
          </button>
        </div>
      </footer>
    </div>
  );
};
