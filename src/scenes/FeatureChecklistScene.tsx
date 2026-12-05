import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { DynamicIcon, isSupportedIconName } from '../components/DynamicIcon';
import { hexToRgba } from '../lib/color';
import { rtlSafeTextStyle } from '../lib/rtl';
import type { BrandConfig, FeatureChecklistScene, StyleRules } from '../types';
import { SafeStage, getSpringConfig, renderMonoLtrIsolatedText, useEntrance } from './sceneShared';

export type FeatureChecklistSceneProps = {
  scene: FeatureChecklistScene;
  brand: BrandConfig;
  styleRules?: StyleRules;
};

export const FeatureChecklistSceneView: React.FC<FeatureChecklistSceneProps> = ({
  scene,
  brand,
  styleRules,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const badgeMotion = useEntrance(0, styleRules);
  const titleMotion = useEntrance(4, styleRules);
  const isRtl = brand.dir === 'rtl';

  const items = (Array.isArray(scene.items) ? scene.items : []).slice(0, 4);
  const hasHeaderIcon = isSupportedIconName(scene.icon);

  return (
    <SafeStage brand={brand} styleRules={styleRules}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 32,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 16,
          }}
        >
          {scene.badge ? (
            <div
              style={{
                opacity: badgeMotion.opacity,
                transform: badgeMotion.transform,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 24px',
                borderRadius: 999,
                backgroundColor: hexToRgba(brand.primary, 0.12),
                border: `1.5px solid ${hexToRgba(brand.primary, 0.46)}`,
              }}
            >
              {hasHeaderIcon ? (
                <DynamicIcon name={scene.icon} size={24} color={brand.primary} brand={brand} />
              ) : (
                <DynamicIcon name="badge-check" size={24} color={brand.primary} brand={brand} />
              )}
              <span
                style={rtlSafeTextStyle(brand, {
                  fontSize: 27,
                  fontWeight: 700,
                  color: brand.accent,
                  lineHeight: 1.2,
                })}
              >
                {scene.badge}
              </span>
            </div>
          ) : null}

          <h2
            style={{
              ...rtlSafeTextStyle(brand, {
                fontSize: 56,
                fontWeight: 900,
                color: brand.text,
                lineHeight: 1.26,
                margin: 0,
              }),
              opacity: titleMotion.opacity,
              transform: titleMotion.transform,
            }}
          >
            {scene.title ?? ''}
          </h2>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          {items.map((item, idx) => {
            const rowDelay = 8 + idx * 10;
            const rowSpring = spring({
              frame: Math.max(0, frame - rowDelay),
              fps,
              config: getSpringConfig(styleRules),
            });
            const badgePopSpring = spring({
              frame: Math.max(0, frame - (rowDelay + 3)),
              fps,
              config: { damping: 14, stiffness: 240, mass: 0.6 },
            });

            const translateY = interpolate(rowSpring, [0, 1], [28, 0]);
            const rowOpacity = interpolate(rowSpring, [0, 0.45, 1], [0, 0.92, 1], {
              extrapolateRight: 'clamp',
            });
            const badgeScale = interpolate(badgePopSpring, [0, 1], [0.45, 1]);

            const sweepProgress = interpolate(frame, [rowDelay + 2, rowDelay + 28], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });
            const sheenX = isRtl
              ? interpolate(sweepProgress, [0, 1], [115, -115])
              : interpolate(sweepProgress, [0, 1], [-115, 115]);
            const showSheen = sweepProgress > 0.01 && sweepProgress < 0.99;

            const iconName = isSupportedIconName(item?.icon) ? item.icon : 'check-circle';

            return (
              <div
                key={`checklist-row-${idx}`}
                style={{
                  opacity: rowOpacity,
                  transform: `translateY(${translateY}px)`,
                  padding: '26px 30px',
                  borderRadius: 28,
                  backgroundColor: hexToRgba(brand.surface, 0.94),
                  border: `1.5px solid ${hexToRgba(
                    brand.primary,
                    badgePopSpring > 0.6 ? 0.44 : 0.18
                  )}`,
                  boxShadow: `0 18px 46px ${hexToRgba('#000000', 0.32)}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {showSheen ? (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      transform: `translateX(${sheenX}%)`,
                      background: `linear-gradient(90deg, transparent 0%, ${hexToRgba(
                        brand.primary,
                        0.12
                      )} 50%, transparent 100%)`,
                      pointerEvents: 'none',
                    }}
                  />
                ) : null}

                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 20,
                    backgroundColor: hexToRgba(brand.primary, 0.14),
                    border: `2px solid ${hexToRgba(brand.primary, 0.6)}`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: `scale(${badgeScale})`,
                    flexShrink: 0,
                    zIndex: 1,
                  }}
                >
                  <DynamicIcon name={iconName} size={32} color={brand.primary} brand={brand} />
                </div>

                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    zIndex: 1,
                  }}
                >
                  <span
                    style={rtlSafeTextStyle(brand, {
                      fontSize: 36,
                      fontWeight: 800,
                      color: brand.text,
                      lineHeight: 1.32,
                    })}
                  >
                    {renderMonoLtrIsolatedText(item?.text, brand)}
                  </span>

                  {item?.subtext ? (
                    <span
                      style={rtlSafeTextStyle(brand, {
                        fontSize: 27,
                        fontWeight: 500,
                        color: brand.mutedText ?? hexToRgba(brand.text, 0.75),
                        lineHeight: 1.4,
                      })}
                    >
                      {renderMonoLtrIsolatedText(item.subtext, brand)}
                    </span>
                  ) : null}
                </div>

                {iconName !== 'check' && iconName !== 'check-circle' ? (
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 999,
                      backgroundColor: hexToRgba(brand.primary, 0.14),
                      border: `1.5px solid ${hexToRgba(brand.primary, 0.55)}`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transform: `scale(${badgeScale})`,
                      flexShrink: 0,
                      zIndex: 1,
                    }}
                  >
                    <DynamicIcon name="check" size={24} color={brand.primary} brand={brand} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </SafeStage>
  );
};
