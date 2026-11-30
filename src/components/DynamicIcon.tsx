import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BadgeCheck,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle,
  Clock,
  Compass,
  Cpu,
  FileCheck,
  Globe,
  GraduationCap,
  Headphones,
  HeartPulse,
  Landmark,
  Layers,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Rocket,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
  Zap,
  type LucideProps,
} from 'lucide-react';
import type { BrandConfig } from '../types';

const ICON_REGISTRY: Record<string, React.ComponentType<LucideProps>> = {
  'shield-check': ShieldCheck,
  'check-circle': CheckCircle,
  'trending-up': TrendingUp,
  'bar-chart-3': BarChart3,
  clock: Clock,
  zap: Zap,
  globe: Globe,
  'map-pin': MapPin,
  'building-2': Building2,
  phone: Phone,
  'message-circle': MessageCircle,
  users: Users,
  award: Award,
  star: Star,
  sparkles: Sparkles,
  lock: Lock,
  rocket: Rocket,
  layers: Layers,
  cpu: Cpu,
  briefcase: Briefcase,
  search: Search,
  'file-check': FileCheck,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'alert-triangle': AlertTriangle,
  'x-circle': XCircle,
  calendar: Calendar,
  wallet: Wallet,
  headphones: Headphones,
  compass: Compass,
  check: Check,
  'badge-check': BadgeCheck,
  'graduation-cap': GraduationCap,
  'heart-pulse': HeartPulse,
  landmark: Landmark,
  mail: Mail,
  send: Send,
  target: Target,
};

export const SUPPORTED_LUCIDE_ICONS = Object.freeze(Object.keys(ICON_REGISTRY));

export function normalizeIconName(name?: string): string {
  if (typeof name !== 'string') {
    return '';
  }
  return name.trim().toLowerCase();
}

export function isSupportedIconName(name?: string): boolean {
  const normalized = normalizeIconName(name);
  return Boolean(normalized && Object.prototype.hasOwnProperty.call(ICON_REGISTRY, normalized));
}

export type DynamicIconProps = {
  name?: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
  brand?: BrandConfig;
  style?: React.CSSProperties;
};

/**
 * Crisp 60fps SVG vector icon renderer backed by a lean, deterministic
 * 38-icon Lucide registry.
 *
 * Guardrails:
 * - Unknown or empty icon names safely return `null` (zero crash).
 * - Strictly enforces `noIconRotation` (`khidmatyar` compliance): strips any
 *   rotation CSS/transforms and never applies spinning animations.
 */
export const DynamicIcon: React.FC<DynamicIconProps> = ({
  name,
  size = 32,
  color,
  strokeWidth = 2.25,
  brand,
  style,
}) => {
  const normalized = normalizeIconName(name);
  if (!normalized || !Object.prototype.hasOwnProperty.call(ICON_REGISTRY, normalized)) {
    return null;
  }

  const IconComponent = ICON_REGISTRY[normalized];
  const resolvedColor = color ?? brand?.primary ?? 'currentColor';

  // Enforce khidmatyar & global guardrail: strip any rotation from caller styles
  const sanitizedTransform =
    typeof style?.transform === 'string'
      ? style.transform.replace(/rotate[3dXYZ]*\([^)]*\)/gi, '').trim() || undefined
      : style?.transform;

  return (
    <IconComponent
      size={size}
      color={resolvedColor}
      strokeWidth={strokeWidth}
      aria-hidden
      style={{
        flexShrink: 0,
        display: 'inline-block',
        verticalAlign: 'middle',
        ...style,
        rotate: 'none',
        animation: 'none',
        transform: sanitizedTransform,
      }}
    />
  );
};
