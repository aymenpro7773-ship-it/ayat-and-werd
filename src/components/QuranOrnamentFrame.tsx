import React from 'react';
import type { MushafEditionPreset } from '../data/reciters';
import type { OrnamentStyle } from '../types/ayat';

interface QuranOrnamentFrameProps {
  style: OrnamentStyle;
  edition: MushafEditionPreset;
  juzNumber?: number;
  pageNumber?: number;
  children: React.ReactNode;
  className?: string;
}

const CornerMotif: React.FC<{
  style: OrnamentStyle;
  primaryColor: string;
  secondaryColor: string;
  className?: string;
}> = ({ style, primaryColor, secondaryColor, className = '' }) => {
  if (style === 'madinah_crimson') {
    return (
      <svg
        viewBox="0 0 64 64"
        className={`w-10 h-10 sm:w-12 sm:h-12 pointer-events-none ${className}`}
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 4 H40 C30 14 20 20 14 34 C10 22 7 14 4 4 Z"
          fill={primaryColor}
          fillOpacity="0.16"
          stroke={primaryColor}
          strokeWidth="1.6"
        />
        <path d="M4 4 H54 M4 4 V54" stroke={primaryColor} strokeWidth="2.4" />
        <path d="M10 10 H46 M10 10 V46" stroke={secondaryColor} strokeWidth="1.3" />
        <circle cx="17" cy="17" r="3.2" fill={secondaryColor} />
        <circle cx="17" cy="17" r="1.4" fill={primaryColor} />
      </svg>
    );
  }

  if (style === 'khatam') {
    return (
      <svg
        viewBox="0 0 56 56"
        className={`w-10 h-10 sm:w-12 sm:h-12 pointer-events-none ${className}`}
        fill="none"
        aria-hidden="true"
      >
        <path d="M4 4 H48 M4 4 V48" stroke={primaryColor} strokeWidth="2.2" />
        <rect
          x="12"
          y="12"
          width="24"
          height="24"
          rx="3"
          fill={primaryColor}
          fillOpacity="0.12"
          stroke={primaryColor}
          strokeWidth="1.5"
        />
        <rect
          x="12"
          y="12"
          width="24"
          height="24"
          rx="3"
          transform="rotate(45 24 24)"
          stroke={secondaryColor}
          strokeWidth="1.4"
        />
        <circle cx="24" cy="24" r="4" fill={secondaryColor} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 60 60"
      className={`w-10 h-10 sm:w-12 sm:h-12 pointer-events-none ${className}`}
      fill="none"
      stroke={secondaryColor}
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path
        d="M4 4 H36 C24 14 18 22 14 34 C10 22 7 12 4 4 Z"
        fill={primaryColor}
        fillOpacity="0.16"
      />
      <path d="M4 4 V50 M4 4 H50" stroke={primaryColor} strokeWidth="2.2" />
      <path d="M12 12 C22 12 30 18 30 28 C18 28 12 20 12 12 Z" fill={secondaryColor} fillOpacity="0.12" />
      <circle cx="15" cy="15" r="2.6" fill={primaryColor} />
    </svg>
  );
};

export const QuranOrnamentFrame: React.FC<QuranOrnamentFrameProps> = ({
  style,
  edition,
  juzNumber,
  children,
  className = '',
}) => {
  const isNight = edition.id === 'mushaf_night';

  // 1. Borderless Edge-to-Edge Open White Mushaf (بلا هوامش ولا إطارات)
  if (edition.isBorderless || style === 'none') {
    return (
      <div
        style={{ backgroundColor: edition.paperBg, color: edition.textInk }}
        className={`w-full overflow-hidden ${className}`}
      >
        {children}
      </div>
    );
  }

  // 2. Cards / Minimal / Velvet Night Gold Edition
  if (style === 'minimal' || isNight) {
    return (
      <div
        style={{
          backgroundColor: edition.paperBg,
          color: edition.textInk,
          borderColor: edition.borderHex,
          boxShadow: isNight
            ? '0 24px 60px -16px rgba(0,0,0,0.65), inset 0 0 0 1px rgba(245, 158, 11, 0.14)'
            : undefined,
        }}
        className={`w-full rounded-2xl sm:rounded-3xl border-2 p-1 sm:p-2 overflow-hidden ${className}`}
      >
        <div
          style={{
            borderColor: isNight ? 'rgba(245, 158, 11, 0.35)' : `${edition.accentHex}40`,
          }}
          className="rounded-[14px] sm:rounded-[20px] border overflow-hidden"
        >
          {children}
        </div>
      </div>
    );
  }

  // 3. Traditional Crimson Red-Line Edition (الخطوط الحمراء البيروتي الأصيل)
  if (edition.hasCrimsonLines || style === 'madinah_crimson') {
    return (
      <div
        style={{
          backgroundColor: '#FFFFFF',
          color: edition.textInk,
          borderColor: '#9E1B32',
        }}
        className={`relative w-full rounded-xl sm:rounded-3xl border-[3px] p-1 sm:p-2 shadow-xl overflow-hidden ${className}`}
      >
        {/* Outer Crimson-Gold Triple Line Ruling */}
        <div
          style={{ borderColor: '#D97706' }}
          className="relative rounded-[10px] sm:rounded-[20px] border-2 p-0.5 sm:p-1 overflow-hidden"
        >
          <div
            style={{ backgroundColor: '#FFFFFF', borderColor: '#B91C1C' }}
            className="relative rounded-[8px] sm:rounded-[16px] border-2 overflow-hidden"
          >
            <CornerMotif
              style="madinah_crimson"
              primaryColor="#9E1B32"
              secondaryColor="#D97706"
              className="absolute top-0.5 right-0.5 z-10"
            />
            <CornerMotif
              style="madinah_crimson"
              primaryColor="#9E1B32"
              secondaryColor="#D97706"
              className="absolute top-0.5 left-0.5 -scale-x-100 z-10"
            />
            <CornerMotif
              style="madinah_crimson"
              primaryColor="#9E1B32"
              secondaryColor="#D97706"
              className="absolute bottom-0.5 right-0.5 -scale-y-100 z-10"
            />
            <CornerMotif
              style="madinah_crimson"
              primaryColor="#9E1B32"
              secondaryColor="#D97706"
              className="absolute bottom-0.5 left-0.5 -scale-x-100 -scale-y-100 z-10"
            />
            {children}
          </div>
        </div>
      </div>
    );
  }

  // 4. Illuminated Medina Golden / Lapis Blue / Tajweed / Emerald Editions
  return (
    <div
      style={{
        backgroundColor: edition.paperSecondaryBg,
        color: edition.textInk,
        borderColor: edition.borderHex,
      }}
      className={`relative w-full rounded-2xl sm:rounded-3xl border-[3px] p-1 sm:p-2.5 shadow-xl overflow-hidden ${className}`}
    >
      {/* Top & Bottom Decorative Arabesque Frieze Band */}
      <div
        className="h-2 w-full rounded-t-xl mb-1"
        style={{
          background: `repeating-linear-gradient(90deg, ${edition.accentHex} 0 12px, ${edition.secondaryHex} 12px 24px, transparent 24px 28px)`,
          opacity: 0.72,
        }}
      />

      <div
        style={{
          borderColor: edition.secondaryHex,
          backgroundColor: edition.paperBg,
        }}
        className="relative rounded-[14px] sm:rounded-[20px] border-2 overflow-hidden"
      >
        <CornerMotif
          style={style}
          primaryColor={edition.accentHex}
          secondaryColor={edition.secondaryHex}
          className="absolute top-1 right-1 z-10"
        />
        <CornerMotif
          style={style}
          primaryColor={edition.accentHex}
          secondaryColor={edition.secondaryHex}
          className="absolute top-1 left-1 -scale-x-100 z-10"
        />
        <CornerMotif
          style={style}
          primaryColor={edition.accentHex}
          secondaryColor={edition.secondaryHex}
          className="absolute bottom-1 right-1 -scale-y-100 z-10"
        />
        <CornerMotif
          style={style}
          primaryColor={edition.accentHex}
          secondaryColor={edition.secondaryHex}
          className="absolute bottom-1 left-1 -scale-x-100 -scale-y-100 z-10"
        />

        {/* Printed Juz Side Bookmark Ribbon for Medina Gold & Lapis editions */}
        {edition.hasSideRibbon && juzNumber && (
          <div
            className="hidden sm:flex items-center justify-center absolute top-28 left-0 z-10 px-2 py-3 rounded-r-xl text-[11px] font-bold text-white shadow-md writing-mode-vertical"
            style={{ backgroundColor: edition.accentHex }}
          >
            ج {juzNumber}
          </div>
        )}

        {children}
      </div>

      <div
        className="h-2 w-full rounded-b-xl mt-1"
        style={{
          background: `repeating-linear-gradient(90deg, ${edition.accentHex} 0 12px, ${edition.secondaryHex} 12px 24px, transparent 24px 28px)`,
          opacity: 0.72,
        }}
      />
    </div>
  );
};
