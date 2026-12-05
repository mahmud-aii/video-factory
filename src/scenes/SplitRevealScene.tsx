import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { DynamicIcon, isSupportedIconName } from '../components/DynamicIcon';
import { hexToRgba } from '../lib/color';
import { rtlSafeTextStyle } from '../lib/rtl';
import type { BrandConfig, SplitRevealScene, StyleRules } from '../types';
import { SafeStage, renderMonoLtrIsolatedText, useEntrance } from './sceneShared';

export type SplitRevealSceneProps = {
  scene: SplitRevealScene;
  brand: BrandConfig;
  styleRules?: StyleRules;
  durationInFrames: number;
};

export const SplitRevealSceneView: React.FC<SplitRevealSceneProps> = ({
  scene,
  brand,
  styleRules,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const cardMotion = useEntrance(0, styleRules);
  const titleMotion = useEntrance(2, styleRules);

  const sweepStart = Math.max(12, Math.floor(durationInFrames * 0.2));
  const sweepEnd = Math.max(sweepStart + 18, Math.floor(durationInFrames * 0.56));

  const sweepProgress = interpolate(frame, [sweepStart, sweepEnd], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Sweeps smoothly mid-scene from 68% Before / 32% After -> 37% Before / 63% After
  const beforeSharePct = interpolate(sweepProgress, [0, 1], [68, 37]);
  const afterSharePct = 100 - beforeSharePct;
  const afterContentOpacity = interpolate(sweepProgress, [0, 0.25, 1], [0.22, 0.72, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const afterContentScale = interpolate(sweepProgress, [0, 1], [0.95, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const beforeDimOpacity = interpolate(sweepProgress, [0, 1], [1, 0.76], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const hasCustomIcon = isSupportedIconName(scene.icon);
  const dividerIconName = hasCustomIcon ? scene.icon : 'sparkles';
  const cardHeight = scene.title ? 820 : 890;

  return (
    <SafeStage brand={brand} styleRules={styleRules}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 26,
        }}
      >
        {scene.title ? (
          <h2
            style={{
              ...rtlSafeTextStyle(brand, {
                fontSize: 52,
                fontWeight: 900,
                color: brand.text,
                lineHeight: 1.26,
                margin: 0,
              }),
              opacity: titleMotion.opacity,
              transform: titleMotion.transform,
            }}
          >
            {scene.title}
          </h2>
        ) : null}

        <div
          style={{
            opacity: cardMotion.opacity,
            transform: cardMotion.transform,
            height: cardHeight,
            borderRadius: 40,
            backgroundColor: hexToRgba(brand.surface, 0.95),
            border: `2px solid ${hexToRgba(brand.primary, 0.42)}`,
            boxShadow: `0 30px 88px ${hexToRgba('#000000', 0.46)}`,
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* BEFORE Zone (Top) */}
          <div
            style={{
              height: `${beforeSharePct}%`,
              padding: '38px 44px',
              backgroundColor: hexToRgba(brand.bg, 0.72),
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'flex-start',
              gap: 18,
              opacity: beforeDimOpacity,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 20px',
                borderRadius: 999,
                backgroundColor: hexToRgba('#EF4444', 0.12),
                border: `1.5px solid ${hexToRgba('#EF4444', 0.42)}`,
              }}
            >
              <DynamicIcon name="x-circle" size={24} color="#F87171" brand={brand} />
              <span
                style={rtlSafeTextStyle(brand, {
                  fontSize: 26,
                  fontWeight: 700,
                  color: '#FCA5A5',
                  lineHeight: 1.2,
                })}
              >
                {scene.beforeLabel ?? ''}
              </span>
            </div>

            <p
              style={rtlSafeTextStyle(brand, {
                fontSize: sweepProgress > 0.5 ? 36 : 42,
                fontWeight: 700,
                color: brand.mutedText ?? hexToRgba(brand.text, 0.76),
                lineHeight: 1.38,
                margin: 0,
              })}
            >
              {renderMonoLtrIsolatedText(scene.beforeText, brand)}
            </p>
          </div>

          {/* Sweeping Divider Line + Medallion */}
          <div
            style={{
              position: 'relative',
              height: 4,
              width: '100%',
              background: `linear-gradient(90deg, ${hexToRgba(brand.primary, 0.25)} 0%, ${
                brand.primary
              } 50%, ${brand.accent} 100%)`,
              flexShrink: 0,
              zIndex: 5,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: 60,
                height: 60,
                borderRadius: 999,
                backgroundColor: brand.surface,
                border: `2px solid ${brand.primary}`,
                boxShadow: `0 10px 28px ${hexToRgba('#000000', 0.45)}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <DynamicIcon name={dividerIconName} size={28} color={brand.primary} brand={brand} />
            </div>
          </div>

          {/* AFTER Zone (Bottom — Upgraded State Revealed Mid-Scene) */}
          <div
            style={{
              height: `${afterSharePct}%`,
              padding: '44px 44px 38px',
              background: `radial-gradient(circle at 50% 0%, ${hexToRgba(
                brand.primary,
                0.12
              )}, transparent 70%)`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'flex-start',
              gap: 22,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                opacity: afterContentOpacity,
                transform: `scale(${afterContentScale})`,
                transformOrigin: brand.dir === 'rtl' ? 'top right' : 'top left',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 20,
                width: '100%',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 24px',
                  borderRadius: 999,
                  backgroundColor: hexToRgba(brand.primary, 0.14),
                  border: `1.5px solid ${hexToRgba(brand.primary, 0.58)}`,
                }}
              >
                <DynamicIcon name="check-circle" size={26} color={brand.primary} brand={brand} />
                <span
                  style={rtlSafeTextStyle(brand, {
                    fontSize: 28,
                    fontWeight: 800,
                    color: brand.primary,
                    lineHeight: 1.2,
                  })}
                >
                  {scene.afterLabel ?? ''}
                </span>
              </div>

              <p
                style={rtlSafeTextStyle(brand, {
                  fontSize: 48,
                  fontWeight: 900,
                  color: brand.text,
                  lineHeight: 1.34,
                  margin: 0,
                })}
              >
                {renderMonoLtrIsolatedText(scene.afterText, brand)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </SafeStage>
  );
};
