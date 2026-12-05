import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { resolveMonoFontFamily } from '../lib/fonts';
import { getSafeZones } from '../lib/rtl';
import type { BrandConfig, StyleRules } from '../types';

const PHONE_OR_PRICE_TOKEN_REGEX =
  /\u2066?(\+\d[\d\s-]{6,}\d|[€$£₺]\s?\d[\d,.\s]*|\d[\d,.]*\s?(?:USD|EUR|TRY|TL|SAR|AED))\u2069?/g;

export function renderMonoLtrIsolatedText(
  text: string | undefined,
  brand: BrandConfig
): React.ReactNode {
  if (!text) {
    return '';
  }
  PHONE_OR_PRICE_TOKEN_REGEX.lastIndex = 0;
  if (!PHONE_OR_PRICE_TOKEN_REGEX.test(text)) {
    return text;
  }

  PHONE_OR_PRICE_TOKEN_REGEX.lastIndex = 0;
  const monoFont = resolveMonoFontFamily(brand.fontMono);
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = PHONE_OR_PRICE_TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const cleanToken = match[1];
    parts.push(
      <bdi
        key={`ltr-mono-${keyIdx++}`}
        dir="ltr"
        style={{
          direction: 'ltr',
          unicodeBidi: 'isolate',
          fontFamily: monoFont,
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '0px',
          paddingInline: 3,
        }}
      >
        {cleanToken}
      </bdi>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function getSpringConfig(styleRules?: StyleRules) {
  const rawPacing =
    typeof styleRules?.pacing === 'string'
      ? styleRules.pacing
      : styleRules?.pacing?.style ?? 'snappy';
  const pacing = rawPacing.toLowerCase();

  if (pacing.includes('editorial') || pacing.includes('calm')) {
    return { damping: 22, stiffness: 130, mass: 0.85 };
  }
  if (pacing.includes('balanced')) {
    return { damping: 18, stiffness: 170, mass: 0.75 };
  }
  return { damping: 16, stiffness: 220, mass: 0.65 };
}

export function useEntrance(delayFrames: number, styleRules?: StyleRules) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: getSpringConfig(styleRules),
  });

  const transition = styleRules?.transitionStyle ?? 'spring-cut';
  const translateY =
    transition === 'fade-scale'
      ? interpolate(progress, [0, 1], [18, 0])
      : interpolate(progress, [0, 1], [44, 0]);
  const scale =
    transition === 'fade-scale'
      ? interpolate(progress, [0, 1], [0.94, 1])
      : interpolate(progress, [0, 1], [0.97, 1]);
  const opacity = interpolate(progress, [0, 0.45, 1], [0, 0.9, 1], {
    extrapolateRight: 'clamp',
  });

  return { progress, opacity, transform: `translateY(${translateY}px) scale(${scale})` };
}

export const SafeStage: React.FC<{
  brand: BrandConfig;
  styleRules?: StyleRules;
  children: React.ReactNode;
}> = ({ brand, styleRules, children }) => {
  const safeZones = getSafeZones(styleRules);
  const top = Math.max(220, safeZones.top);
  const bottom = Math.max(340, safeZones.bottom);
  const horizontal = Math.max(64, safeZones.horizontal);

  return (
    <AbsoluteFill
      style={{
        paddingTop: top,
        paddingBottom: bottom,
        paddingLeft: horizontal,
        paddingRight: horizontal,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'stretch',
        direction: brand.dir,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
