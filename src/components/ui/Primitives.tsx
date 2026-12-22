import React from 'react';
import { X } from 'lucide-react';

export function GrupoOronoLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 28 : 32}
        height={compact ? 28 : 32}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="18" cy="18" r="16" stroke="#0b6e75" strokeWidth="2.4" />
        <path
          d="M22.8 11.8C21.5 10.6 19.8 10 18 10C13.6 10 10 13.6 10 18C10 22.4 13.6 26 18 26C22 26 25.3 23.1 25.9 19.2H18.4"
          stroke="#0e2a34"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20.2 14.2C20.2 15.8 18.8 17.1 17.4 17.4"
          stroke="#0b6e75"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <div className="leading-tight whitespace-nowrap">
        <span className="font-display font-bold tracking-tight text-[#0e2a34] text-[15px]">
          Grupo Oroño
        </span>
      </div>
    </div>
  );
}

export type SemanticTone = 'green' | 'amber' | 'red' | 'blue' | 'slate';

const TONE_MAP: Record<SemanticTone, string> = {
  green: 'text-[#15693d] bg-[#e9f5ee] border-[#c4e3d0]',
  amber: 'text-[#8c5206] bg-[#fdf4e3] border-[#eed6a8]',
  red: 'text-[#992222] bg-[#fcecec] border-[#ecc6c6]',
  blue: 'text-[#0c5660] bg-[#e8f3f4] border-[#bedce0]',
  slate: 'text-[#475b64] bg-[#f1f4f6] border-[#d7dfe3]',
};

/**
 * RFP Principle: "El color nunca es la única señal" — always pairs hue with explicit text.
 * Uses subtle architectural rect tags (no garish candy pills).
 */
export function StatusLabel({
  children,
  tone,
  className = '',
}: {
  children: React.ReactNode;
  tone: SemanticTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold tracking-[0.01em] rounded border whitespace-nowrap shrink-0 ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  meta,
  actions,
}: {
  title: string;
  subtitle?: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-6">
      <div className="min-w-0">
        <h1 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[#0e2a34] leading-snug text-balance">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[14px] text-[#4c616b] mt-1 max-w-3xl leading-relaxed">
            {subtitle}
          </p>
        )}
        {meta && (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-2 text-[12px] text-[#586d77]">
            {meta}
          </div>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:pt-0.5">
          {actions}
        </div>
      )}
    </div>
  );
}

export function MetricTile({
  value,
  label,
  hint,
  tone = 'default',
  onClick,
  active,
}: {
  value: string | number;
  label: string;
  hint?: string;
  tone?: 'default' | 'teal' | 'amber' | 'red';
  onClick?: () => void;
  active?: boolean;
}) {
  const valueColor =
    tone === 'red'
      ? 'text-[#a12626]'
      : tone === 'amber'
      ? 'text-[#965906]'
      : 'text-[#0b5c63]';

  const base = `text-left rounded-lg border bg-white px-4 py-3.5 transition-colors ${
    active
      ? 'border-[#0b6e75] ring-1 ring-[#0b6e75]/30'
      : 'border-[#dce3e6] hover:border-[#b3c5cc]'
  } ${onClick ? 'cursor-pointer' : ''}`;

  const content = (
    <>
      <div className={`font-display text-[22px] font-bold tabular-nums leading-tight ${valueColor}`}>
        {value}
      </div>
      <div className="text-[12px] text-[#4d626c] mt-1 leading-snug">{label}</div>
      {hint && <div className="text-[11px] text-[#6d8089] mt-0.5">{hint}</div>}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`w-full ${base}`}>
        {content}
      </button>
    );
  }
  return <div className={base}>{content}</div>;
}

export function InlineCallout({
  tone = 'info',
  title,
  children,
  action,
}: {
  tone?: 'info' | 'warning' | 'error' | 'success';
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const styles = {
    info: 'bg-[#eef6f7] border-[#c5e0e3] text-[#12454c]',
    warning: 'bg-[#fef7e6] border-[#edd6a4] text-[#6b4106]',
    error: 'bg-[#fdeded] border-[#ebcbcb] text-[#7a1e1e]',
    success: 'bg-[#edf7f0] border-[#c3e2cd] text-[#175734]',
  }[tone];

  return (
    <div className={`rounded-lg border px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${styles}`}>
      <div className="text-[13px] leading-relaxed">
        {title && <strong className="font-semibold mr-1.5">{title}</strong>}
        {children}
      </div>
      {action && <div className="shrink-0 flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0e222a]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`w-full ${maxWidth} bg-white rounded-xl border border-[#dce3e6] shadow-xl overflow-hidden flex flex-col max-h-[90vh]`}>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#e6ecef]">
          <div>
            <h2 className="font-display text-[17px] font-bold text-[#0e2a34]">{title}</h2>
            {subtitle && <p className="text-[12.5px] text-[#556a74] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-md text-[#5d727c] hover:bg-[#f1f5f7] hover:text-[#0e2a34] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-[#e6ecef] bg-[#f8fafb] flex flex-wrap items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  type = 'button',
  className = '',
  variant = 'primary',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}) {
  const styles = {
    primary: 'bg-[#0b6e75] text-white border border-[#0b6e75] hover:bg-[#08595f] disabled:bg-[#9bbcc0] disabled:border-[#9bbcc0]',
    secondary: 'bg-white text-[#0e2a34] border border-[#cbd5da] hover:bg-[#f3f6f8] disabled:opacity-50',
    danger: 'bg-[#a62929] text-white border border-[#a62929] hover:bg-[#8c2020] disabled:opacity-50',
    ghost: 'bg-transparent text-[#0b6e75] border border-transparent hover:bg-[#eaf4f4] disabled:opacity-50',
  }[variant];

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-[13px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-[#cbd5da] bg-white px-6 py-10 text-center">
      <h3 className="font-display text-[15px] font-semibold text-[#0e2a34]">{title}</h3>
      <p className="text-[13px] text-[#556a74] mt-1 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DataDivider() {
  return <span aria-hidden="true" className="text-[#9cb0b8]">·</span>;
}
