import React from 'react';
import { BookOpen, GraduationCap, Info, Radio, Sparkles } from 'lucide-react';
import { BackButton } from './BackButton';

export type DynamicCoverCategory = 'course' | 'booklet' | 'live' | 'stage' | 'default' | string;

interface DynamicThemedCoverProps {
  title: string;
  badgeText?: string;
  category?: DynamicCoverCategory;
  className?: string;
}

export const DynamicThemedCover: React.FC<DynamicThemedCoverProps> = ({
  title,
  badgeText,
  category = 'default',
  className = '',
}) => {
  const Icon =
    category === 'live'
      ? Radio
      : category === 'booklet'
        ? BookOpen
        : GraduationCap;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#1f5c59] via-[#132a2e] to-[#0d1f22] text-white flex flex-col items-center justify-center p-5 text-center select-none ${className}`}
    >
      {/* Ambient petrol emerald & gold radial glow */}
      <div
        className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-[#1f5c59]/45 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-12 -left-12 h-32 w-32 rounded-full bg-[#d4a373]/20 blur-2xl"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center gap-2.5 max-w-full">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1f5c59] to-[#0d1f22] text-[#d4a373] shadow-[0_0_24px_-6px_rgba(212,163,115,0.45)] border border-[#d4a373]/45">
          <Icon className="h-6 w-6" />
        </div>
        {badgeText && (
          <span className="inline-flex items-center gap-1 rounded-xl bg-[#d4a373]/15 border border-[#d4a373]/35 px-2.5 py-0.5 text-[10px] font-extrabold text-[#f3d8b8]">
            <Sparkles className="h-3 w-3 text-[#d4a373]" />
            <span>{badgeText}</span>
          </span>
        )}
        <p className="text-xs sm:text-sm font-black text-white leading-snug line-clamp-2 px-2">
          {title}
        </p>
        <span className="text-[10px] font-bold text-[#d4a373]/90">
          منصة الأستاذة أنسام الشريفي
        </span>
      </div>
    </div>
  );
};

interface PlatformSubPageBarProps {
  onBack: () => void;
  sectionLabel: string;
  backLabel?: string;
  rightSlot?: React.ReactNode;
}

export const PlatformSubPageBar: React.FC<PlatformSubPageBarProps> = ({
  onBack,
  sectionLabel,
  backLabel = 'العودة للرئيسية',
  rightSlot,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#132a2e]/80 backdrop-blur-xl border border-[#d4a373]/25 px-4 py-3 shadow-[0_10px_30px_-14px_rgba(5,14,16,0.85)]">
    <div className="flex items-center gap-3 min-w-0">
      <BackButton onClick={onBack} label={backLabel} variant="subtle" size="sm" />
      <div className="h-5 w-px bg-[#d4a373]/25 shrink-0" />
      <span className="text-xs sm:text-sm font-black text-white truncate">{sectionLabel}</span>
    </div>
    {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
  </div>
);

interface PageSectionHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  variant?: 'dark' | 'light';
}

export const PageSectionHeader: React.FC<PageSectionHeaderProps> = ({
  title,
  subtitle,
  eyebrow,
  icon,
  actions,
  variant = 'light',
}) => {
  if (variant === 'dark') {
    return (
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-[#1f5c59]/55 via-[#132a2e] to-[#0d1f22] border border-[#d4a373]/30 p-5 sm:p-6 text-white shadow-[0_16px_44px_-16px_rgba(5,14,16,0.8)]">
        <div
          className="pointer-events-none absolute -top-16 -left-16 h-48 w-48 rounded-full bg-[#1f5c59]/30 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {icon && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1f5c59] to-[#132a2e] text-[#d4a373] shadow-[0_0_24px_-6px_rgba(212,163,115,0.45)] border border-[#d4a373]/40">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {eyebrow && (
                <p className="text-[11px] font-extrabold text-[#d4a373] flex items-center gap-1.5 mb-1">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#e8c396]" />
                  <span>{eyebrow}</span>
                </p>
              )}
              <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">{title}</h2>
              {subtitle && (
                <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-[#132a2e]/80 backdrop-blur-xl border border-[#d4a373]/25 p-5 sm:p-6 shadow-[0_12px_36px_-14px_rgba(5,14,16,0.8)]">
      <div
        className="pointer-events-none absolute -top-14 -left-10 h-36 w-36 rounded-full bg-[#1f5c59]/25 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          {icon && (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1f5c59] to-[#132a2e] text-[#d4a373] shadow-[0_0_20px_-6px_rgba(212,163,115,0.4)] border border-[#d4a373]/35">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[11px] font-extrabold text-[#d4a373] mb-0.5">{eyebrow}</p>
            )}
            <h2 className="text-lg sm:text-xl font-black text-white leading-tight">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
};

interface StageBadgeProps {
  stageName?: string;
  gradeName?: string;
  size?: 'sm' | 'md';
  tone?: 'navy' | 'gold' | 'soft';
}

export const StageBadge: React.FC<StageBadgeProps> = ({
  stageName,
  gradeName,
  size = 'sm',
  tone = 'soft',
}) => {
  const label = [stageName, gradeName].filter(Boolean).join(' · ') || 'غير محدد';
  const toneClasses =
    tone === 'navy'
      ? 'bg-[#0d1f22] text-[#e8c396] border border-[#d4a373]/35'
      : tone === 'gold'
        ? 'bg-gradient-to-l from-[#d4a373]/25 to-[#1f5c59]/35 text-[#f3d8b8] border border-[#d4a373]/45'
        : 'bg-[#1f5c59]/25 text-[#e8c396] border border-[#d4a373]/30';

  const sizeClasses =
    size === 'md' ? 'px-3 py-1.5 text-xs gap-1.5' : 'px-2.5 py-1 text-[11px] gap-1';

  return (
    <span
      className={`inline-flex items-center rounded-xl font-extrabold leading-none ${toneClasses} ${sizeClasses}`}
    >
      <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#d4a373]" />
      <span className="truncate max-w-[230px]">{label}</span>
    </span>
  );
};

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  accent?: 'navy' | 'gold' | 'emerald' | 'blue' | 'purple' | 'rose';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  accent = 'gold',
  onClick,
}) => {
  const accentMap: Record<string, { iconBg: string; border: string; valueColor: string }> = {
    navy: {
      iconBg: 'bg-[#1f5c59]/30 text-[#d4a373] border border-[#d4a373]/35',
      border: 'border-[#d4a373]/25 hover:border-[#d4a373]/50',
      valueColor: 'text-white',
    },
    gold: {
      iconBg: 'bg-[#d4a373]/20 text-[#e8c396] border border-[#d4a373]/40',
      border: 'border-[#d4a373]/30 hover:border-[#d4a373]/60',
      valueColor: 'text-white',
    },
    emerald: {
      iconBg: 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30',
      border: 'border-emerald-500/25 hover:border-emerald-400/50',
      valueColor: 'text-white',
    },
    blue: {
      iconBg: 'bg-teal-500/20 text-teal-200 border border-teal-400/30',
      border: 'border-teal-500/25 hover:border-teal-400/50',
      valueColor: 'text-white',
    },
    purple: {
      iconBg: 'bg-[#1f5c59]/35 text-[#e8c396] border border-[#d4a373]/35',
      border: 'border-[#d4a373]/25 hover:border-[#d4a373]/55',
      valueColor: 'text-white',
    },
    rose: {
      iconBg: 'bg-rose-500/15 text-rose-300 border border-rose-400/30',
      border: 'border-rose-500/25 hover:border-rose-400/50',
      valueColor: 'text-white',
    },
  };

  const styles = accentMap[accent] || accentMap.gold;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-right w-full rounded-2xl bg-[#132a2e]/80 backdrop-blur-xl border ${styles.border} p-4 sm:p-5 transition-all shadow-[0_10px_30px_-14px_rgba(5,14,16,0.85)] ${
        onClick
          ? 'hover:bg-[#173439] hover:shadow-[0_14px_34px_-12px_rgba(31,92,89,0.45)] active:scale-[0.99] cursor-pointer'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-300 truncate">{label}</p>
          <p
            className={`mt-1.5 text-2xl sm:text-3xl font-black font-mono tabular-nums leading-none ${styles.valueColor}`}
          >
            {value}
          </p>
          {sublabel && (
            <p className="mt-2 text-[11px] font-medium text-[#d4a373]/90 truncate">{sublabel}</p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles.iconBg}`}
        >
          {icon}
        </div>
      </div>
    </Wrapper>
  );
};

interface StatusBadgeProps {
  label: string;
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold';
  dot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  dot = false,
}) => {
  const toneMap: Record<string, { box: string; dotColor: string }> = {
    success: {
      box: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
      dotColor: 'bg-emerald-400',
    },
    warning: {
      box: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
      dotColor: 'bg-amber-400',
    },
    danger: {
      box: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
      dotColor: 'bg-rose-400',
    },
    info: {
      box: 'bg-teal-500/15 text-teal-200 border-teal-400/35',
      dotColor: 'bg-teal-400',
    },
    gold: {
      box: 'bg-[#d4a373]/20 text-[#f3d8b8] border-[#d4a373]/45',
      dotColor: 'bg-[#d4a373]',
    },
    neutral: {
      box: 'bg-white/5 text-slate-300 border-[#d4a373]/20',
      dotColor: 'bg-slate-400',
    },
  };

  const style = toneMap[tone] || toneMap.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold leading-none ${style.box}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${style.dotColor}`} />}
      <span>{label}</span>
    </span>
  );
};

interface EmptyStateCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = ({
  icon,
  title,
  description,
  action,
}) => (
  <div className="rounded-2xl bg-[#132a2e]/70 backdrop-blur-xl border border-dashed border-[#d4a373]/35 p-8 sm:p-10 text-center">
    <div className="mx-auto mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1f5c59]/30 border border-[#d4a373]/35 text-[#d4a373]">
      {icon}
    </div>
    <h3 className="text-base font-black text-white">{title}</h3>
    <p className="mt-1.5 text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {action && <div className="mt-5 flex justify-center">{action}</div>}
  </div>
);

interface InfoCalloutProps {
  title?: string;
  children: React.ReactNode;
  tone?: 'gold' | 'info' | 'warning';
}

export const InfoCallout: React.FC<InfoCalloutProps> = ({
  title,
  children,
  tone = 'gold',
}) => {
  const styles =
    tone === 'warning'
      ? 'bg-amber-500/10 border-amber-400/35 text-amber-100'
      : tone === 'info'
        ? 'bg-teal-500/10 border-teal-400/35 text-teal-100'
        : 'bg-[#1f5c59]/20 border-[#d4a373]/35 text-[#f3d8b8]';

  return (
    <div className={`rounded-2xl border backdrop-blur-xl p-4 text-xs sm:text-sm leading-relaxed ${styles}`}>
      <div className="flex items-start gap-2.5">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#d4a373]" />
        <div className="min-w-0">
          {title && <p className="font-extrabold text-white mb-0.5">{title}</p>}
          <div className="text-slate-200">{children}</div>
        </div>
      </div>
    </div>
  );
};
