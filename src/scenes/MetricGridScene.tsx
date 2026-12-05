import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { DynamicIcon, isSupportedIconName } from '../components/DynamicIcon';
import { hexToRgba } from '../lib/color';
import { resolveMonoFontFamily } from '../lib/fonts';
import { containsRtlScript, rtlSafeTextStyle } from '../lib/rtl';
import type { BrandConfig, MetricGridScene, StyleRules } from '../types';
import { SafeStage, getSpringConfig, renderMonoLtrIsolatedText, useEntrance } from './sceneShared';

export type MetricGridSceneProps = {
  scene: MetricGridScene;
  brand: BrandConfig;
  styleRules?: StyleRules;
  durationInFrames: number;
};

export const MetricGridSceneView: React.FC<MetricGridSceneProps> = ({
  scene,
  brand,
  styleRules,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const badgeMotion = useEntrance(0, styleRules);
  const titleMotion = useEntrance(4, styleRules);

  const metrics = (Array.isArray(scene.metrics) ? scene.metrics : []).slice(0, 4);
  const hasHeaderIcon = isSupportedIconName(scene.icon);
  const countWindow = Math.max(20, Math.min(46, Math.floor(durationInFrames * 0.55)));

  // If exactly 3 metrics are provided, let a single highlighted card (or the 3rd card) span full width for a balanced Bento layout
  const highlightedIndices = metrics
    .map((m, idx) => (m?.highlight ? idx : -1))
    .filter((idx) => idx >= 0);
  const fullSpanIdx =
    metrics.length === 3
      ? highlightedIndices.length === 1
        ? highlightedIndices[0]
        : 2
      : metrics.length === 1
        ? 0
        : -1;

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
            gap: 18,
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
                border: `1.5px solid ${hexToRgba(brand.primary, 0.48)}`,
              }}
            >
              {hasHeaderIcon ? (
                <DynamicIcon name={scene.icon} size={26} color={brand.primary} brand={brand} />
              ) : (
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    backgroundColor: brand.primary,
                    flexShrink: 0,
                  }}
                />
              )}
              <span
                style={rtlSafeTextStyle(brand, {
                  fontSize: 28,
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
            display: 'grid',
            gridTemplateColumns: metrics.length === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))',
            gap: 24,
          }}
        >
          {metrics.map((metric, idx) => {
            const delay = 6 + idx * 7;
            const cardSpring = spring({
              frame: Math.max(0, frame - delay),
              fps,
              config: getSpringConfig(styleRules),
            });
            const translateY = interpolate(cardSpring, [0, 1], [32, 0]);
            const scale = interpolate(cardSpring, [0, 1], [0.95, 1]);
            const opacity = interpolate(cardSpring, [0, 0.45, 1], [0, 0.92, 1], {
              extrapolateRight: 'clamp',
            });

            const countProgress = interpolate(frame, [delay, delay + countWindow], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
              easing: Easing.out(Easing.cubic),
            });

            const rawValue =
              typeof metric?.value === 'number' && Number.isFinite(metric.value)
                ? metric.value
                : 0;
            const defaultDecimals = Number.isInteger(rawValue) ? 0 : 1;
            const rawDecimals =
              typeof metric?.decimals === 'number' && Number.isFinite(metric.decimals)
                ? Math.trunc(metric.decimals)
                : defaultDecimals;
            const decimals = Math.max(0, Math.min(20, rawDecimals));
            const currentVal = rawValue * countProgress;
            const formattedNumber =
              decimals > 0
                ? currentVal.toFixed(decimals)
                : Math.round(currentVal).toLocaleString('en-US');

            const prefixIsRtl = containsRtlScript(metric?.prefix);
            const suffixIsRtl = containsRtlScript(metric?.suffix);
            const hasRtlUnit = prefixIsRtl || suffixIsRtl;
            const isHighlighted = Boolean(metric?.highlight);
            const isFullSpan = idx === fullSpanIdx;
            const hasMetricIcon = isSupportedIconName(metric?.icon);

            return (
              <div
                key={`metric-card-${idx}`}
                style={{
                  gridColumn: isFullSpan ? '1 / -1' : undefined,
                  opacity,
                  transform: `translateY(${translateY}px) scale(${scale})`,
                  backgroundColor: hexToRgba(brand.surface, 0.94),
                  border: `${isHighlighted ? 2 : 1.5}px solid ${
                    isHighlighted
                      ? hexToRgba(brand.primary, 0.62)
                      : brand.border ?? hexToRgba(brand.text, 0.12)
                  }`,
                  borderRadius: 32,
                  padding: isFullSpan ? '34px 38px' : '34px 30px',
                  display: 'flex',
                  flexDirection: isFullSpan ? 'row' : 'column',
                  alignItems: isFullSpan ? 'center' : 'flex-start',
                  justifyContent: isFullSpan ? 'space-between' : 'flex-start',
                  gap: isFullSpan ? 28 : 20,
                  boxShadow: `0 22px 58px ${hexToRgba('#000000', 0.36)}`,
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {isHighlighted ? (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 4,
                      background: `linear-gradient(90deg, ${brand.primary}, ${brand.accent})`,
                      pointerEvents: 'none',
                    }}
                  />
                ) : null}

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 14,
                    flex: isFullSpan ? 1 : undefined,
                  }}
                >
                  {hasMetricIcon ? (
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 16,
                        backgroundColor: hexToRgba(
                          isHighlighted ? brand.primary : brand.text,
                          isHighlighted ? 0.14 : 0.07
                        ),
                        border: `1.5px solid ${hexToRgba(
                          isHighlighted ? brand.primary : brand.text,
                          isHighlighted ? 0.45 : 0.14
                        )}`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <DynamicIcon
                        name={metric.icon}
                        size={28}
                        color={isHighlighted ? brand.primary : brand.accent}
                        brand={brand}
                      />
                    </div>
                  ) : null}

                  {isFullSpan ? (
                    <span
                      style={rtlSafeTextStyle(brand, {
                        fontSize: 34,
                        fontWeight: 700,
                        color: brand.text,
                        lineHeight: 1.34,
                      })}
                    >
                      {renderMonoLtrIsolatedText(metric?.label, brand)}
                    </span>
                  ) : null}
                </div>

                <div
                  style={{
                    direction: hasRtlUnit ? brand.dir : 'ltr',
                    display: 'inline-flex',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    gap: hasRtlUnit ? 10 : 4,
                    flexShrink: 0,
                  }}
                >
                  {metric?.prefix ? (
                    <span
                      style={
                        prefixIsRtl
                          ? rtlSafeTextStyle(brand, {
                              fontSize: 44,
                              fontWeight: 800,
                              color: brand.accent,
                              lineHeight: 1.1,
                            })
                          : {
                              direction: 'ltr',
                              fontFamily: resolveMonoFontFamily(brand.fontMono),
                              fontVariantNumeric: 'tabular-nums',
                              fontSize: 52,
                              fontWeight: 800,
                              color: brand.accent,
                              lineHeight: 1.05,
                              letterSpacing: '0px',
                            }
                      }
                    >
                      {metric.prefix}
                    </span>
                  ) : null}

                  <span
                    style={{
                      direction: 'ltr',
                      unicodeBidi: 'isolate',
                      fontFamily: resolveMonoFontFamily(brand.fontMono),
                      fontVariantNumeric: 'tabular-nums',
                      fontSize: isFullSpan ? 86 : 74,
                      fontWeight: 800,
                      color: isHighlighted ? brand.primary : brand.text,
                      lineHeight: 1.05,
                      letterSpacing: '0px',
                    }}
                  >
                    {formattedNumber}
                  </span>

                  {metric?.suffix ? (
                    <span
                      style={
                        suffixIsRtl
                          ? rtlSafeTextStyle(brand, {
                              fontSize: 40,
                              fontWeight: 800,
                              color: brand.accent,
                              lineHeight: 1.15,
                            })
                          : {
                              direction: 'ltr',
                              fontFamily: resolveMonoFontFamily(brand.fontMono),
                              fontVariantNumeric: 'tabular-nums',
                              fontSize: 48,
                              fontWeight: 800,
                              color: brand.accent,
                              lineHeight: 1.05,
                              letterSpacing: '0px',
                            }
                      }
                    >
                      {metric.suffix}
                    </span>
                  ) : null}
                </div>

                {!isFullSpan ? (
                  <span
                    style={rtlSafeTextStyle(brand, {
                      fontSize: 30,
                      fontWeight: 600,
                      color: brand.mutedText ?? hexToRgba(brand.text, 0.82),
                      lineHeight: 1.38,
                    })}
                  >
                    {renderMonoLtrIsolatedText(metric?.label, brand)}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </SafeStage>
  );
};
