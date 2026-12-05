import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { DynamicIcon, isSupportedIconName } from '../components/DynamicIcon';
import { hexToRgba } from '../lib/color';
import { rtlSafeTextStyle } from '../lib/rtl';
import type { BrandConfig, QuoteSpotlightScene, StyleRules } from '../types';
import { SafeStage, getSpringConfig, renderMonoLtrIsolatedText, useEntrance } from './sceneShared';

export type QuoteSpotlightSceneProps = {
  scene: QuoteSpotlightScene;
  brand: BrandConfig;
  styleRules?: StyleRules;
};

const StarGlyph: React.FC<{
  filled: boolean;
  primaryColor: string;
  mutedColor: string;
}> = ({ filled, primaryColor, mutedColor }) => (
  <svg
    width={34}
    height={34}
    viewBox="0 0 24 24"
    fill={filled ? primaryColor : 'none'}
    stroke={filled ? primaryColor : mutedColor}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    style={{ flexShrink: 0, display: 'inline-block' }}
  >
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

export const QuoteSpotlightSceneView: React.FC<QuoteSpotlightSceneProps> = ({
  scene,
  brand,
  styleRules,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardMotion = useEntrance(0, styleRules);
  const quoteMotion = useEntrance(6, styleRules);
  const authorMotion = useEntrance(14, styleRules);
  const isRtl = brand.dir === 'rtl';

  const barSpring = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: getSpringConfig(styleRules),
  });
  const barHeightPct = interpolate(barSpring, [0, 1], [0, 100], {
    extrapolateRight: 'clamp',
  });

  const hasRating = typeof scene.rating === 'number' && Number.isFinite(scene.rating) && scene.rating > 0;
  const clampedRating = hasRating ? Math.max(1, Math.min(5, Math.round(scene.rating!))) : 0;
  const hasQuoteIcon = isSupportedIconName(scene.icon);
  const quoteText = scene.quote ?? '';
  const quoteFontSize = quoteText.length > 95 ? 44 : quoteText.length > 65 ? 48 : 54;
  const authorInitial = (scene.author ?? brand.name ?? 'A').trim().charAt(0).toUpperCase() || 'A';

  return (
    <SafeStage brand={brand} styleRules={styleRules}>
      <div
        style={{
          opacity: cardMotion.opacity,
          transform: cardMotion.transform,
          backgroundColor: hexToRgba(brand.surface, 0.95),
          border: `1.5px solid ${hexToRgba(brand.primary, 0.36)}`,
          borderRadius: 40,
          padding: '56px 52px',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: `0 30px 88px ${hexToRgba('#000000', 0.45)}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 34,
        }}
      >
        {/* Animated inline-start accent border bar */}
        <div
          style={{
            position: 'absolute',
            top: 44,
            bottom: 44,
            ...(isRtl ? { right: 0 } : { left: 0 }),
            width: 7,
            display: 'flex',
            alignItems: 'flex-start',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              width: '100%',
              height: `${barHeightPct}%`,
              borderRadius: isRtl ? '999px 0 0 999px' : '0 999px 999px 0',
              background: `linear-gradient(180deg, ${brand.primary}, ${brand.accent})`,
            }}
          />
        </div>

        {/* Top Header: Icon / Quote Mark + Optional Star Rating */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div
            style={{
              width: 66,
              height: 66,
              borderRadius: 20,
              backgroundColor: hexToRgba(brand.primary, 0.14),
              border: `1.5px solid ${hexToRgba(brand.primary, 0.45)}`,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {hasQuoteIcon ? (
              <DynamicIcon name={scene.icon} size={34} color={brand.primary} brand={brand} />
            ) : (
              <svg
                width={34}
                height={34}
                viewBox="0 0 24 24"
                fill="none"
                stroke={brand.primary}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
                <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
              </svg>
            )}
          </div>

          {hasRating ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 20px',
                borderRadius: 999,
                backgroundColor: hexToRgba(brand.bg, 0.72),
                border: `1px solid ${hexToRgba(brand.primary, 0.3)}`,
                direction: 'ltr',
              }}
            >
              {[1, 2, 3, 4, 5].map((starIdx) => {
                const starSpring = spring({
                  frame: Math.max(0, frame - (6 + starIdx * 3)),
                  fps,
                  config: getSpringConfig(styleRules),
                });
                const scale = interpolate(starSpring, [0, 1], [0.4, 1]);
                const opacity = interpolate(starSpring, [0, 0.4, 1], [0, 0.9, 1], {
                  extrapolateRight: 'clamp',
                });

                return (
                  <span
                    key={`star-${starIdx}`}
                    style={{
                      display: 'inline-flex',
                      opacity,
                      transform: `scale(${scale})`,
                    }}
                  >
                    <StarGlyph
                      filled={starIdx <= clampedRating}
                      primaryColor={brand.primary}
                      mutedColor={hexToRgba(brand.text, 0.28)}
                    />
                  </span>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Quote Headline */}
        <blockquote
          style={{
            ...rtlSafeTextStyle(brand, {
              fontSize: quoteFontSize,
              fontWeight: 800,
              color: brand.text,
              lineHeight: 1.4,
              margin: 0,
            }),
            opacity: quoteMotion.opacity,
            transform: quoteMotion.transform,
          }}
        >
          {renderMonoLtrIsolatedText(quoteText, brand)}
        </blockquote>

        {/* Subtle Separator */}
        <div
          style={{
            width: '100%',
            height: 1.5,
            backgroundColor: hexToRgba(brand.text, 0.1),
          }}
        />

        {/* Author & Source Lockup */}
        <div
          style={{
            opacity: authorMotion.opacity,
            transform: authorMotion.transform,
            display: 'flex',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div
            style={{
              width: 60,
              height: 60,
              borderRadius: 999,
              backgroundColor: hexToRgba(brand.primary, 0.14),
              border: `1.5px solid ${hexToRgba(brand.primary, 0.5)}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              fontWeight: 800,
              color: brand.primary,
              flexShrink: 0,
            }}
          >
            {authorInitial}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <span
              style={rtlSafeTextStyle(brand, {
                fontSize: 34,
                fontWeight: 800,
                color: brand.text,
                lineHeight: 1.25,
              })}
            >
              {renderMonoLtrIsolatedText(scene.author, brand)}
            </span>

            {scene.role ? (
              <span
                style={rtlSafeTextStyle(brand, {
                  fontSize: 27,
                  fontWeight: 500,
                  color: brand.mutedText ?? hexToRgba(brand.text, 0.72),
                  lineHeight: 1.32,
                })}
              >
                {renderMonoLtrIsolatedText(scene.role, brand)}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </SafeStage>
  );
};
