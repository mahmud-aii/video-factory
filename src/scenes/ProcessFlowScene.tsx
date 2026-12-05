import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { DynamicIcon, isSupportedIconName } from '../components/DynamicIcon';
import { hexToRgba } from '../lib/color';
import { resolveMonoFontFamily } from '../lib/fonts';
import { rtlSafeTextStyle } from '../lib/rtl';
import type { BrandConfig, ProcessFlowScene, StyleRules } from '../types';
import { SafeStage, getSpringConfig, renderMonoLtrIsolatedText, useEntrance } from './sceneShared';

export type ProcessFlowSceneProps = {
  scene: ProcessFlowScene;
  brand: BrandConfig;
  styleRules?: StyleRules;
  durationInFrames: number;
};

export const ProcessFlowSceneView: React.FC<ProcessFlowSceneProps> = ({
  scene,
  brand,
  styleRules,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titleMotion = useEntrance(0, styleRules);
  const isRtl = brand.dir === 'rtl';

  const nodes = (Array.isArray(scene.nodes) ? scene.nodes : []).slice(0, 4);
  const hasHeaderIcon = isSupportedIconName(scene.icon);

  const drawEndFrame = Math.max(28, Math.min(68, Math.floor(durationInFrames * 0.65)));
  const lineProgress = interpolate(frame, [6, drawEndFrame], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const gradientId = `process-flow-grad-${brand.name.replace(/[^a-zA-Z0-9]/g, '') || 'brand'}`;

  return (
    <SafeStage brand={brand} styleRules={styleRules}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 34,
        }}
      >
        <div
          style={{
            opacity: titleMotion.opacity,
            transform: titleMotion.transform,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 16,
          }}
        >
          {scene.badge ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 22px',
                borderRadius: 999,
                backgroundColor: hexToRgba(brand.primary, 0.12),
                border: `1.5px solid ${hexToRgba(brand.primary, 0.45)}`,
              }}
            >
              {hasHeaderIcon ? (
                <DynamicIcon name={scene.icon} size={24} color={brand.primary} brand={brand} />
              ) : null}
              <span
                style={rtlSafeTextStyle(brand, {
                  fontSize: 26,
                  fontWeight: 700,
                  color: brand.accent,
                  lineHeight: 1.2,
                })}
              >
                {scene.badge}
              </span>
            </div>
          ) : null}

          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            {!scene.badge && hasHeaderIcon ? (
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 18,
                  backgroundColor: hexToRgba(brand.primary, 0.14),
                  border: `1.5px solid ${hexToRgba(brand.primary, 0.45)}`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <DynamicIcon name={scene.icon} size={30} color={brand.primary} brand={brand} />
              </div>
            ) : null}
            <h2
              style={rtlSafeTextStyle(brand, {
                fontSize: 54,
                fontWeight: 900,
                color: brand.text,
                lineHeight: 1.26,
                margin: 0,
              })}
            >
              {scene.title ?? ''}
            </h2>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
          }}
        >
          {nodes.length > 1 ? (
            <div
              style={{
                position: 'absolute',
                top: 44,
                bottom: 44,
                ...(isRtl ? { right: 19 } : { left: 19 }),
                width: 40,
                pointerEvents: 'none',
                zIndex: 0,
              }}
            >
              <svg
                width="40"
                height="100%"
                viewBox="0 0 40 100"
                preserveAspectRatio="none"
                style={{
                  display: 'block',
                  width: '100%',
                  height: '100%',
                  overflow: 'visible',
                }}
              >
                <defs>
                  <linearGradient
                    id={gradientId}
                    gradientUnits="userSpaceOnUse"
                    x1="20"
                    y1="0"
                    x2="20"
                    y2="100"
                  >
                    <stop offset="0%" stopColor={brand.primary} />
                    <stop offset="100%" stopColor={brand.accent} />
                  </linearGradient>
                </defs>
                <line
                  x1="20"
                  y1="0"
                  x2="20"
                  y2="100"
                  stroke={hexToRgba(brand.text, 0.16)}
                  strokeWidth="3"
                  strokeDasharray="5 7"
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                />
                {lineProgress > 0.5 ? (
                  <line
                    x1="20"
                    y1="0"
                    x2="20"
                    y2={lineProgress}
                    stroke={`url(#${gradientId})`}
                    strokeWidth="4.5"
                    vectorEffect="non-scaling-stroke"
                    strokeLinecap="round"
                  />
                ) : null}
              </svg>
              {lineProgress > 2 && lineProgress < 99 ? (
                <span
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: `${lineProgress}%`,
                    transform: 'translate(-50%, -50%)',
                    width: 14,
                    height: 14,
                    borderRadius: 999,
                    backgroundColor: brand.primary,
                    border: `2.5px solid ${brand.bg}`,
                    boxShadow: `0 0 14px ${hexToRgba(brand.primary, 0.75)}`,
                  }}
                />
              ) : null}
            </div>
          ) : null}

          {nodes.map((node, idx) => {
            const delay = 6 + idx * 9;
            const nodeSpring = spring({
              frame: Math.max(0, frame - delay),
              fps,
              config: getSpringConfig(styleRules),
            });
            const translateY = interpolate(nodeSpring, [0, 1], [28, 0]);
            const opacity = interpolate(nodeSpring, [0, 0.45, 1], [0, 0.92, 1], {
              extrapolateRight: 'clamp',
            });

            const thresholdPct =
              nodes.length > 1 ? (idx / (nodes.length - 1)) * 92 : 0;
            const isNodeReached = lineProgress >= thresholdPct;
            const isFinalNode = idx === nodes.length - 1;
            const hasNodeIcon = isSupportedIconName(node?.icon);
            const stepNumber = String(idx + 1).padStart(2, '0');

            return (
              <div
                key={`flow-node-${idx}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  opacity,
                  transform: `translateY(${translateY}px)`,
                  position: 'relative',
                  zIndex: 1,
                }}
              >
                <div
                  style={{
                    width: 78,
                    height: 78,
                    borderRadius: 24,
                    backgroundColor: brand.surface,
                    border: `2px solid ${
                      isNodeReached
                        ? brand.primary
                        : hexToRgba(brand.text, 0.22)
                    }`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: isNodeReached
                      ? `0 12px 30px ${hexToRgba('#000000', 0.38)}`
                      : `0 8px 20px ${hexToRgba('#000000', 0.25)}`,
                    flexShrink: 0,
                  }}
                >
                  {hasNodeIcon ? (
                    <DynamicIcon
                      name={node.icon}
                      size={34}
                      color={isNodeReached ? brand.primary : brand.accent}
                      brand={brand}
                    />
                  ) : (
                    <span
                      style={{
                        direction: 'ltr',
                        fontFamily: resolveMonoFontFamily(brand.fontMono),
                        fontVariantNumeric: 'tabular-nums',
                        fontSize: 30,
                        fontWeight: 800,
                        color: isNodeReached ? brand.primary : brand.text,
                        letterSpacing: '0px',
                      }}
                    >
                      {stepNumber}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    flex: 1,
                    padding: '24px 30px',
                    borderRadius: 28,
                    backgroundColor: hexToRgba(brand.surface, 0.94),
                    border: `${isFinalNode && isNodeReached ? 2 : 1.5}px solid ${
                      isNodeReached
                        ? hexToRgba(brand.primary, isFinalNode ? 0.6 : 0.36)
                        : brand.border ?? hexToRgba(brand.text, 0.12)
                    }`,
                    boxShadow: `0 18px 46px ${hexToRgba('#000000', 0.32)}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 14,
                    }}
                  >
                    <span
                      style={rtlSafeTextStyle(brand, {
                        fontSize: 36,
                        fontWeight: 800,
                        color: brand.text,
                        lineHeight: 1.3,
                      })}
                    >
                      {renderMonoLtrIsolatedText(node?.label, brand)}
                    </span>

                    <span
                      style={{
                        direction: 'ltr',
                        unicodeBidi: 'isolate',
                        fontFamily: resolveMonoFontFamily(brand.fontMono),
                        fontVariantNumeric: 'tabular-nums',
                        fontSize: 22,
                        fontWeight: 700,
                        color: isNodeReached
                          ? brand.primary
                          : brand.mutedText ?? hexToRgba(brand.text, 0.55),
                        padding: '4px 12px',
                        borderRadius: 999,
                        backgroundColor: hexToRgba(
                          isNodeReached ? brand.primary : brand.text,
                          isNodeReached ? 0.12 : 0.06
                        ),
                        letterSpacing: '0px',
                        flexShrink: 0,
                      }}
                    >
                      {stepNumber}
                    </span>
                  </div>

                  {node?.detail ? (
                    <span
                      style={rtlSafeTextStyle(brand, {
                        fontSize: 28,
                        fontWeight: 500,
                        color: brand.mutedText ?? hexToRgba(brand.text, 0.76),
                        lineHeight: 1.42,
                      })}
                    >
                      {renderMonoLtrIsolatedText(node.detail, brand)}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SafeStage>
  );
};
