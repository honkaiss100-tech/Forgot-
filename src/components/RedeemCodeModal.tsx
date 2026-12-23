import React, { useState } from 'react';
import { CheckCircle2, Gift, Ticket, X, AlertCircle } from 'lucide-react';
import { PlayerSaveState } from '../types/game';
import { redeemGiftCode } from '../utils/gameLogic';
import { soundFx } from '../utils/soundFx';

interface RedeemCodeModalProps {
  save: PlayerSaveState;
  onApplySave: (nextSave: PlayerSaveState) => void;
  onClose: () => void;
}

export const RedeemCodeModal: React.FC<RedeemCodeModalProps> = ({ save, onApplySave, onClose }) => {
  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
    rewardsSummary?: string;
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = redeemGiftCode(save, codeInput);
    if (res.ok && res.nextSave) {
      soundFx.ultimate();
      onApplySave(res.nextSave);
      setFeedback({
        ok: true,
        message: res.message,
        rewardsSummary: res.rewardsSummary,
      });
      setCodeInput('');
    } else {
      soundFx.tap();
      setFeedback({
        ok: false,
        message: res.message,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-md max-h-[94dvh] flex flex-col bg-[#121424] pixel-frame-gold overflow-hidden">
        <div className="compact-modal-header px-4 py-3 bg-[#191636] border-b-2 border-[#090A0F] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-amber-300" />
            <span
              className="text-sm font-bold text-amber-300 tracking-wider"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              REDEEM CODE · กรอกโค้ดรับรางวัล
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.tap();
              onClose();
            }}
            className="min-h-[36px] px-3 bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold pixel-btn inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>ปิด</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="compact-modal-body p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          <p className="text-xs text-slate-300 leading-relaxed">
            กรอกโค้ดไอเทมหรือโค้ดกิจกรรมเพื่อรับ Gems, Gold, EXP และวัตถุดิบอัปเกรดทันที (ใช้ได้ 1 ครั้งต่อโค้ด)
          </p>

          <div className="space-y-2">
            <label htmlFor="gift-code-input" className="block text-[11px] font-mono text-amber-200 uppercase">
              Gift / Event Code
            </label>
            <div className="flex gap-2">
              <input
                id="gift-code-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="กรอกโค้ดรางวัลที่นี่..."
                autoComplete="off"
                className="flex-1 min-h-[44px] bg-[#0B0D16] border-2 border-[#313A58] focus:border-amber-400 outline-none px-3 text-sm font-mono text-[#F1EDE4] placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 bg-gradient-to-b from-amber-400 to-amber-600 hover:brightness-110 text-[#090A0F] font-bold text-xs pixel-btn inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Gift className="w-4 h-4" />
                <span>รับรางวัล</span>
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3 border text-xs space-y-1 ${
                feedback.ok
                  ? 'bg-emerald-950/60 border-emerald-400/70 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-500/70 text-rose-200'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5">
                {feedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
              {feedback.rewardsSummary && (
                <div className="text-[11px] font-mono text-amber-200 pl-5">{feedback.rewardsSummary}</div>
              )}
            </div>
          )}

          <div className="bg-[#0B0D16] border border-[#252C44] p-3 space-y-1.5 text-[11px]">
            <div className="text-slate-400 font-semibold">โค้ดแนะนำสำหรับผู้เล่นใหม่:</div>
            <div className="flex flex-wrap gap-2 font-mono">
              {(['RIDERSTART', 'KAMEN2026', 'EVOLTO'] as const).map((sample) => {
                const used = (save.redeemedCodes || []).includes(sample.toLowerCase());
                return (
                  <button
                    key={sample}
                    type="button"
                    disabled={used}
                    onClick={() => {
                      soundFx.tap();
                      setCodeInput(sample);
                    }}
                    className={`px-2 py-1 border text-[10px] cursor-pointer whitespace-nowrap ${
                      used
                        ? 'bg-[#121524] border-[#242B42] text-slate-500 line-through cursor-default'
                        : 'bg-[#191F34] hover:bg-[#232B47] border-amber-500/40 text-amber-200'
                    }`}
                  >
                    {sample}
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
