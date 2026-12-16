import React from 'react';

export interface TajweedLegendItem {
  id: 'madd' | 'ghunnah' | 'qalqalah' | 'tanween';
  label: string;
  color: string;
  example: string;
}

export const TAJWEED_LEGEND: TajweedLegendItem[] = [
  { id: 'madd', label: 'المدود', color: '#C81E3A', example: 'ءَامَنُواْ' },
  { id: 'ghunnah', label: 'الغنة والمشدد', color: '#059669', example: 'إِنَّ · ثُمَّ' },
  { id: 'qalqalah', label: 'القلقلة', color: '#1D4ED8', example: 'يَدْخُلُ · قَدْ' },
  { id: 'tanween', label: 'التنوين والتفخيم', color: '#B45309', example: 'عَلِيمٌ · صَدَقَ' },
];

/**
 * Whole-word color classifier for Tajweed view.
 * Keeping color at whole-word granularity preserves 100% Arabic cursive letter joining
 * and Uthmani diacritic rendering across Android WebView, iOS Safari, and Desktop Chrome.
 */
function detectWordTajweedColor(word: string): string | undefined {
  // 1. Madd markers (maddah \u0653 or superscript alif \u0670)
  if (/[\u0653\u0670]/.test(word)) {
    return '#C81E3A';
  }
  // 2. Ghunnah (Noon or Meem with Shaddah \u0651)
  if (/[\u0646\u0645]\u0651/.test(word)) {
    return '#059669';
  }
  // 3. Qalqalah (ق ط ب ج د with Sukun \u0652 or Uthmani small rounded zero \u06E1)
  if (/[\u0642\u0637\u0628\u062C\u062F][\u0652\u06E1]/.test(word)) {
    return '#1D4ED8';
  }
  // 4. Tanween (\u064B \u064C \u064D) or heavy Tafkheem letters with Shaddah
  if (/[\u064B\u064C\u064D]/.test(word) || /[\u062E\u0635\u0636\u063A\u0637\u0642\u0638]\u0651/.test(word)) {
    return '#B45309';
  }
  return undefined;
}

export function renderTajweedText(text: string): React.ReactNode {
  const words = text.split(' ');
  return words.map((word, idx) => {
    const color = detectWordTajweedColor(word);
    const trailing = idx < words.length - 1 ? ' ' : '';
    if (!color) {
      return (
        <React.Fragment key={idx}>
          {word}
          {trailing}
        </React.Fragment>
      );
    }
    return (
      <React.Fragment key={idx}>
        <span style={{ color }} className="font-normal">
          {word}
        </span>
        {trailing}
      </React.Fragment>
    );
  });
}
