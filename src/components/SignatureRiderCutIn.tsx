import React from 'react';

export interface SignatureRiderCutInProps {
  /** Footer rider identity e.g. "KAMEN RIDER WIZARD" */
  riderLabel: string;
  /** Top ribbon line e.g. "FLAME STYLE" or "TYPE SPEED" */
  styleLabel: string;
  /** Main ribbon finisher title e.g. "STRIKE WIZARD!" or "SPEEDROP!!" */
  finisherTitle: string;
  /** Centered top black bar tagline e.g. "PLEASE! · SHOWTIME" */
  headerTagline?: string;
  /** Optional glowing belt readout e.g. "STRIKE PLEASE" or "FULL THROTTLE" */
  beltTagline?: string;
  /** Crisp pixel-art helmet/face close-up URL */
  portraitUrl: string;
  /** Crisp pixel-art Rider Driver belt close-up URL */
  beltUrl?: string;
  /** Optional Rider emblem URL (subtle watermark) */
  emblemUrl?: string;
  /** Primary energy accent color */
  accentPrimary: string;
  /** Secondary highlight accent color */
  accentSecondary: string;
  /** Mechanical UI border highlight (default gold/yellow) */
  borderColor?: string;
  /** Upper-left diagonal panel CSS background gradient */
  upperPanelGradient?: string;
  /** Lower-right diagonal panel CSS background gradient */
  lowerPanelGradient?: string;
  /** Center diagonal slash ribbon CSS background gradient */
  ribbonGradient?: string;
  /** Base dark backdrop color */
  bgDark?: string;
}

const SPEED_STREAKS = [
  { top: '12%', left: '4%', w: '34%', h: 5, colorType: 'primary' },
  { top: '21%', left: '10%', w: '28%', h: 3, colorType: 'secondary' },
  { top: '31%', left: '2%', w: '40%', h: 6, colorType: 'primary' },
  { top: '40%', left: '14%', w: '26%', h: 4, colorType: 'white' },
  { top: '50%', left: '6%', w: '36%', h: 5, colorType: 'secondary' },
  { top: '59%', left: '12%', w: '22%', h: 3, colorType: 'primary' },
];

/**
 * Full-bleed PIXEL RIDER HEROES Signature Diagonal Split Cut-In.
 * Matches the game's iconic Tokusatsu diagonal composition:
 * - Solid black top bar (centered tagline; room for top-right mute/skip controls)
 * - Full-bleed diagonal split stage:
 *   - Upper-left polygon: crisp zoomed helmet/face close-up with speed streaks
 *   - Lower-right polygon: crisp zoomed Rider Driver belt + glowing belt readout
 * - White-bordered diagonal slash ribbon with bold italic two-line typography
 * - Solid black bottom bar (centered Rider name)
 */
export const SignatureRiderCutIn: React.FC<SignatureRiderCutInProps> = ({
  riderLabel,
  styleLabel,
  finisherTitle,
  headerTagline,
  beltTagline,
  portraitUrl,
  beltUrl,
  emblemUrl,
  accentPrimary,
  accentSecondary,
  borderColor = '#FACC15',
  upperPanelGradient,
  lowerPanelGradient,
  ribbonGradient,
  bgDark = '#05040A',
}) => {
  const topTitle = headerTagline || `${styleLabel}!!`;
  const upperBg =
    upperPanelGradient ||
    `linear-gradient(135deg, ${accentPrimary}66 0%, #1F0B1A 52%, #0F172A 100%)`;
  const lowerBg =
    lowerPanelGradient ||
    `linear-gradient(315deg, #451A03 0%, #1E101F 48%, ${accentPrimary}66 100%)`;
  const slashBg =
    ribbonGradient ||
    `linear-gradient(90deg, ${accentPrimary} 0%, ${accentPrimary} 26%, ${accentSecondary} 52%, #FEF08A 72%, ${accentPrimary} 100%)`;

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col justify-between overflow-hidden select-none pointer-events-none"
      style={{ backgroundColor: bgDark }}
    >
      {/* Top Solid Black Header Bar */}
      <div
        className="h-11 sm:h-16 bg-black flex items-center justify-center shrink-0 px-16 landscape-cutscene-bar"
        style={{ borderBottom: `1px solid ${accentPrimary}80` }}
      >
        <span
          className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-amber-200 whitespace-nowrap truncate"
          style={{
            fontFamily: 'var(--font-display)',
            textShadow: `0 0 12px ${accentSecondary}E6`,
          }}
        >
          {topTitle}
        </span>
      </div>

      {/* Center Full-Bleed Diagonal Split Stage */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-[#06040C]">
        {/* UPPER-LEFT PANEL: Zoomed Crisp Rider Helmet & Visor */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            clipPath: 'polygon(0 0, 100% 0, 100% 24%, 0 74%)',
            background: upperBg,
          }}
        >
          {/* Radial energy behind helmet */}
          <div
            className="absolute inset-0 pointer-events-none opacity-70"
            style={{
              background: `radial-gradient(circle at 26% 36%, ${accentPrimary}99 0%, transparent 66%)`,
            }}
          />

          {/* Subtle Emblem Watermark in upper-right corner */}
          {emblemUrl && (
            <img
              src={emblemUrl}
              alt=""
              className="hidden sm:block absolute right-[6%] top-[6%] w-20 h-20 md:w-24 md:h-24 object-contain opacity-20 pointer-events-none"
            />
          )}

          {/* Crisp Horizontal Pixel Speed Streaks */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {SPEED_STREAKS.map((s, idx) => (
              <span
                key={idx}
                className="absolute opacity-60"
                style={{
                  top: s.top,
                  left: s.left,
                  width: s.w,
                  height: `${s.h}px`,
                  backgroundColor:
                    s.colorType === 'white'
                      ? '#FFFFFF'
                      : s.colorType === 'secondary'
                        ? accentSecondary
                        : accentPrimary,
                }}
              />
            ))}
          </div>

          {/* Crisp Helmet / Face Close-Up */}
          <div className="absolute left-[4%] sm:left-[8%] top-[2%] sm:top-[4%] w-[52vw] sm:w-[340px] md:w-[390px] h-[64%] sm:h-[68%] flex items-end justify-center animate-ult-portrait landscape-cutscene-face-panel">
            <img
              src={portraitUrl}
              alt={riderLabel}
              className="h-full w-auto max-w-full object-contain select-none"
              style={{
                imageRendering: 'pixelated',
                filter: 'drop-shadow(4px 4px 0 #090A0F)',
              }}
            />
          </div>
        </div>

        {/* LOWER-RIGHT PANEL: Zoomed Rider Driver Belt + Glowing Readout */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{
            clipPath: 'polygon(0 74%, 100% 24%, 100% 100%, 0 100%)',
            background: lowerBg,
          }}
        >
          {/* Warm energy aura around Driver belt */}
          <div
            className="absolute inset-0 pointer-events-none opacity-80"
            style={{
              background: `radial-gradient(circle at 75% 68%, ${borderColor}88 0%, ${accentPrimary}55 44%, transparent 72%)`,
            }}
          />

          {/* Driver Belt Focal Frame */}
          <div className="absolute right-[3%] sm:right-[8%] bottom-[3%] sm:bottom-[5%] w-[60vw] sm:w-[420px] md:w-[480px] h-[56%] sm:h-[62%] flex items-center justify-center landscape-cutscene-beltfoot-panel">
            {beltUrl && (
              <img
                src={beltUrl}
                alt={`${riderLabel} Driver`}
                className="h-full w-auto max-w-full object-contain select-none"
                style={{
                  imageRendering: 'pixelated',
                  filter: 'drop-shadow(4px 4px 0 #090A0F)',
                }}
              />
            )}

            {/* Glowing Driver Activation Callout Bar (matching Decade's signature belt bar) */}
            {beltTagline && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div
                  className="px-3 sm:px-5 py-0.5 sm:py-1 border-y-2 bg-black/60 font-mono font-black tracking-[0.22em] text-[10px] sm:text-sm text-amber-100 whitespace-nowrap animate-pulse"
                  style={{
                    borderColor,
                    boxShadow: `0 0 20px ${borderColor}CC`,
                    textShadow: `0 0 10px ${borderColor}`,
                  }}
                >
                  {beltTagline}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* FULL-BLEED DIAGONAL SLASH RIBBON */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[144%] z-30 pointer-events-none -rotate-[15deg]">
          <div className="animate-ult-banner-slam w-full">
            <div
              className="relative py-2 sm:py-3.5 border-y-4 border-white overflow-hidden landscape-cutscene-banner-box"
              style={{
                background: slashBg,
                boxShadow: `0 0 42px ${accentSecondary}E6`,
              }}
            >
              <div className="relative flex flex-col items-center justify-center leading-none">
                <span
                  className="text-lg sm:text-3xl md:text-4xl font-black italic tracking-wider text-white whitespace-nowrap -mb-1 sm:-mb-1.5 landscape-cutscene-slash-top"
                  style={{
                    fontFamily: 'var(--font-display)',
                    WebkitTextStroke: '1.5px #090A0F',
                    textShadow: `3px 3px 0 #090A0F, 0 0 14px ${borderColor}E6`,
                  }}
                >
                  {styleLabel}
                </span>
                <span
                  className={`${
                    finisherTitle.length >= 18
                      ? 'text-base sm:text-3xl md:text-4xl lg:text-5xl'
                      : 'text-2xl sm:text-5xl md:text-6xl'
                  } font-black italic tracking-wide text-[#FEF08A] whitespace-nowrap landscape-cutscene-slash-main`}
                  style={{
                    fontFamily: 'var(--font-display)',
                    WebkitTextStroke: '2px #090A0F',
                    textShadow: `4px 4px 0 #090A0F, 0 0 22px ${accentPrimary}F0`,
                  }}
                >
                  {finisherTitle}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Solid Black Footer Bar */}
      <div
        className="h-11 sm:h-16 bg-black flex items-center justify-center shrink-0 px-6 landscape-cutscene-bar"
        style={{ borderTop: `1px solid ${accentPrimary}80` }}
      >
        <span
          className="text-sm sm:text-2xl font-bold tracking-[0.2em] text-white whitespace-nowrap truncate"
          style={{
            fontFamily: 'var(--font-display)',
            textShadow: `0 0 12px ${accentPrimary}D9`,
          }}
        >
          {riderLabel}
        </span>
      </div>
    </div>
  );
};
