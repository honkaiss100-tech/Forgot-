import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, Monitor, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { soundFx } from '../utils/soundFx';

interface PWAInstallButtonProps {
  variant?: 'title' | 'hud' | 'menu';
  onOpenTrigger?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'hud',
  onOpenTrigger,
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleTrigger = async () => {
    soundFx.tap();
    onOpenTrigger?.();
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    soundFx.tap();
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  const portalTarget =
    typeof document !== 'undefined'
      ? document.getElementById('landscape-stage') || document.body
      : null;

  const modal = showGuide && portalTarget
    ? createPortal(
        <div className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[90%] flex flex-col bg-[#121528] pixel-frame-gold overflow-hidden shadow-[0_18px_48px_rgba(0,0,0,0.9)]">
            <div className="px-4 py-2.5 bg-[#191636] border-b-2 border-[#090A0F] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-[#D8FF00]" />
                <span
                  className="text-sm font-bold text-amber-300 tracking-wide"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  ติดตั้ง Pixel Rider ลงเครื่อง (ไม่ต้องใช้ตัวช่วย)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundFx.tap();
                  setShowGuide(false);
                }}
                aria-label="ปิดคู่มือติดตั้ง"
                className="min-h-[32px] px-2.5 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>ปิด</span>
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto text-xs text-slate-200 leading-relaxed">
              <p className="text-slate-300">
                เกมนี้รองรับ <strong className="text-[#D8FF00]">PWA (Progressive Web App)</strong>{' '}
                ติดตั้งเป็นแอปเล่นเต็มจอแนวนอน + เก็บแคชเล่นต่อเนื่องได้จากเบราว์เซอร์โดยตรง:
              </p>

              {isIOS ? (
                <div className="bg-[#0B0E1B] border border-cyan-500/45 p-3 space-y-1.5">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Share className="w-3.5 h-3.5" />
                    <span>วิธีติดตั้งบน iPhone / iPad (Safari)</span>
                  </div>
                  <ol className="list-decimal pl-4 space-y-1 text-slate-200">
                    <li>
                      เปิดหน้าเกมผ่าน <strong className="text-white">Safari</strong>
                    </li>
                    <li>
                      แตะปุ่ม <strong className="text-amber-300">แชร์ (Share)</strong> ที่แถบเครื่องมือ Safari
                    </li>
                    <li>
                      เลื่อนลงแล้วเลือก{' '}
                      <strong className="text-[#D8FF00]">เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
                    </li>
                    <li>แตะ &ldquo;เพิ่ม&rdquo; แล้วเปิดเกมจากไอคอนบนหน้าจอโฮมได้เลย</li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="bg-[#0B0E1B] border border-emerald-500/40 p-3 space-y-1">
                    <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>มือถือ Android (Chrome / Edge)</span>
                    </div>
                    <p className="text-slate-300">
                      กดเมนู <strong className="text-white">⋮ (มุมขวาบน)</strong> → เลือก{' '}
                      <strong className="text-[#D8FF00]">ติดตั้งแอป (Install app)</strong> หรือ{' '}
                      <strong className="text-amber-300">เพิ่มลงในหน้าจอหลัก</strong>
                    </p>
                  </div>

                  <div className="bg-[#0B0E1B] border border-sky-500/40 p-3 space-y-1">
                    <div className="font-bold text-sky-300 flex items-center gap-1.5">
                      <Monitor className="w-3.5 h-3.5" />
                      <span>คอมพิวเตอร์ Windows / Mac (Chrome / Edge)</span>
                    </div>
                    <p className="text-slate-300">
                      คลิกไอคอน <strong className="text-[#D8FF00]">ติดตั้ง (⊕ / หน้าจอมีลูกศรลง)</strong>{' '}
                      ทางขวาของช่องพิมพ์ URL หรือกด <strong className="text-white">⋮ → บันทึกและแชร์ → ติดตั้ง Pixel Rider Heroes</strong>
                    </p>
                  </div>
                </div>
              )}

              {isInIframe && (
                <div className="bg-amber-950/50 border border-amber-400/60 p-2.5 space-y-2">
                  <p className="text-[11px] text-amber-200">
                    * ตอนนี้คุณกำลังเปิดเกมในหน้าต่างพรีวิว (Preview Frame) กรุณาเปิดลิงก์เกมตรงในแท็บเบราว์เซอร์หลักเพื่อให้ปุ่มติดตั้งของเบราว์เซอร์ทำงาน:
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="w-full min-h-[34px] px-3 py-1.5 bg-[#1B1F38] hover:bg-[#262C4F] border border-amber-300/60 text-amber-200 text-[11px] font-bold pixel-btn inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">คัดลอกลิงก์เกมแล้ว!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>คัดลอกลิงก์เกมไปเปิดในแท็บหลัก</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>,
        portalTarget
      )
    : null;

  if (variant === 'title') {
    return (
      <>
        <button
          type="button"
          onClick={handleTrigger}
          title="ติดตั้งเกมลงเครื่อง (PWA)"
          className="h-9 px-3.5 rounded-full bg-[#131826]/90 hover:bg-[#1E2538] border border-[#D8FF00]/55 hover:border-[#D8FF00] text-[#D8FF00] text-[11px] font-bold inline-flex items-center gap-1.5 backdrop-blur-md transition-colors cursor-pointer shadow-lg whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isInstallable ? 'ติดตั้งเกม' : 'ติดตั้งลงเครื่อง'}</span>
        </button>
        {modal}
      </>
    );
  }

  if (variant === 'menu') {
    return (
      <>
        <button
          type="button"
          onClick={handleTrigger}
          className="w-full min-h-[44px] px-4 py-2 bg-gradient-to-r from-[#1A2639] to-[#1D243B] hover:brightness-110 text-[#D8FF00] text-xs font-bold pixel-btn flex items-center justify-between cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Download className="w-4 h-4 text-[#D8FF00]" />
            <span>ติดตั้งเกมลงเครื่อง (เล่นเป็นแอป · ไม่ต้องใช้ตัวช่วย)</span>
          </span>
          <span className="font-mono text-emerald-300">
            {isInstallable ? 'INSTALL' : 'PWA'}
          </span>
        </button>
        {modal}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleTrigger}
        aria-label="ติดตั้งแอป Pixel Rider"
        title="ติดตั้งเกมลงเครื่อง (ไม่ต้องใช้ตัวช่วย)"
        className="h-8 px-2 bg-[#162235] hover:bg-[#1F314D] text-[#D8FF00] pixel-btn flex items-center justify-center gap-1 cursor-pointer shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[11px] font-bold whitespace-nowrap">ติดตั้ง</span>
      </button>
      {modal}
    </>
  );
};
