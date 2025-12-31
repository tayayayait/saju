import React, { useEffect, useId, useState } from 'react';
import { Loader2, X, ChevronDown, CheckCircle, AlertTriangle, Info } from 'lucide-react';

type TextVariant = 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'caption';

export const textStyles: Record<TextVariant, string> = {
  h1: 'text-h1 font-bold',
  h2: 'text-h2 font-bold',
  h3: 'text-h3 font-semibold',
  body: 'text-body font-normal',
  small: 'text-small font-normal',
  caption: 'text-caption font-normal'
};

export const RESULT_BODY_CLASS = 'text-body leading-reading';

interface ReadableContentProps {
  width?: 'narrow' | 'wide';
  className?: string;
  children: React.ReactNode;
}

export const ReadableContent: React.FC<ReadableContentProps> = ({
  width = 'wide',
  className = '',
  children
}) => {
  const widthClass = width === 'narrow' ? 'max-w-reading-narrow' : 'max-w-reading';
  return <div className={`${widthClass} w-full ${className}`}>{children}</div>;
};

// --- Button ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'ghost';
  isLoading?: boolean;
  label: string;
}

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', isLoading, label, className = '', disabled, ...props }) => {
  const baseStyle = "h-[44px] rounded-xl px-4 font-medium transition-all active:scale-95 flex items-center justify-center gap-2 text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info";
  const variants = {
    primary: "bg-brand-primary text-brand-onPrimary hover:bg-brand-hover active:bg-brand-pressed disabled:opacity-50 disabled:cursor-not-allowed",
    secondary: "bg-text-primary text-white hover:opacity-90 active:opacity-80",
    tertiary: "bg-transparent border border-border text-text-primary hover:bg-surface active:bg-surface",
    ghost: "bg-transparent text-text-secondary hover:text-text-primary active:text-text-primary"
  };

  return (
    <button
      className={`${baseStyle} ${variants[variant]} ${className}`}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
      {label}
    </button>
  );
};

// --- Input ---
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLSelectElement> {
  label: string;
  error?: string;
  helper?: string;
}

export const TextInput: React.FC<InputProps> = ({ label, error, helper, className = '', id, ...props }) => {
  const inputId = id ?? useId();
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label htmlFor={inputId} className={`font-semibold text-text-secondary ${textStyles.small}`}>{label}</label>
      <input
        id={inputId}
        className={`h-[44px] rounded-[10px] border px-3 text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info focus-visible:border-state-info transition-colors ${error ? 'border-state-error' : 'border-border'} ${className}`}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {error && <span className={`text-state-error flex items-center gap-1 ${textStyles.caption}`}><AlertTriangle size={12} /> {error}</span>}
      {!error && helper && <span className={`text-text-tertiary ${textStyles.caption}`}>{helper}</span>}
    </div>
  );
};

export const Select: React.FC<InputProps & { options: { value: string, label: string }[] }> = ({ label, options, error, className = '', id, ...props }) => {
  const inputId = id ?? useId();
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label htmlFor={inputId} className={`font-semibold text-text-secondary ${textStyles.small}`}>{label}</label>
      <div className="relative">
        <select
          id={inputId}
          className={`h-[44px] w-full appearance-none rounded-[10px] border px-3 text-body bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info focus-visible:border-state-info ${error ? 'border-state-error' : 'border-border'} ${className}`}
          aria-invalid={error ? true : undefined}
          {...props}
        >
          {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" size={16} />
      </div>
      {error && <span className={`text-state-error flex items-center gap-1 ${textStyles.caption}`}><AlertTriangle size={12} /> {error}</span>}
    </div>
  );
};

// --- Card ---
export const Card: React.FC<{ children: React.ReactNode, title?: string, className?: string, action?: React.ReactNode }> = ({ children, title, className = '', action }) => (
  <div className={`bg-white rounded-[14px] shadow-card border border-border overflow-hidden ${className}`}>
    {(title || action) && (
      <div className="px-4 py-3 md:px-5 border-b border-surface flex justify-between items-center bg-gray-50/50">
        {title && <h3 className={`text-text-primary ${textStyles.h3}`}>{title}</h3>}
        {action && <div>{action}</div>}
      </div>
    )}
    <div className="p-4 md:p-5">
      {children}
    </div>
  </div>
);

// --- Tabs ---
interface TabItem {
  key: string;
  label: string;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (key: string) => void;
  className?: string;
  scrollable?: boolean;
}

export const Tabs: React.FC<TabsProps> = ({ items, value, onChange, className = '', scrollable = true }) => {
  return (
    <div className={`flex gap-2 ${scrollable ? 'overflow-x-auto no-scrollbar' : ''} ${className}`}>
      {items.map(item => {
        const isActive = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            aria-selected={isActive}
            className={`min-h-[44px] px-3 rounded-lg border transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info ${
              isActive
                ? 'bg-white border-border text-text-primary shadow-card font-semibold'
                : 'bg-transparent border-transparent text-text-secondary hover:bg-surface'
            } ${textStyles.small}`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
};

// --- Accordion ---
interface AccordionProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  onToggle?: (open: boolean) => void;
}

export const Accordion: React.FC<AccordionProps> = ({ title, children, defaultOpen = false, className = '', onToggle }) => {
  const [open, setOpen] = useState(defaultOpen);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (onToggle) onToggle(next);
  };

  return (
    <div className={`border border-border rounded-[14px] bg-white shadow-card ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className={`w-full flex items-center justify-between min-h-[44px] px-4 py-3 md:px-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info ${textStyles.h3}`}
      >
        <span>{title}</span>
        <ChevronDown
          size={18}
          className={`text-text-tertiary transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-200 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden px-4 pb-4 md:px-5 md:pb-5">
          {children}
        </div>
      </div>
    </div>
  );
};

// --- Toast ---
type ToastType = 'success' | 'info' | 'error';

interface ToastProps {
  open: boolean;
  message: string;
  type?: ToastType;
  durationMs?: number;
  position?: 'bottom-center' | 'bottom-right';
  onClose?: () => void;
}

export const Toast: React.FC<ToastProps> = ({
  open,
  message,
  type = 'info',
  durationMs = 2500,
  position = 'bottom-center',
  onClose
}) => {
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [open, durationMs, onClose]);

  if (!open) return null;

  const styles = {
    success: 'bg-green-50 text-green-700 border-green-200',
    info: 'bg-blue-50 text-blue-700 border-blue-200',
    error: 'bg-red-50 text-red-700 border-red-200'
  };
  const Icons = {
    success: CheckCircle,
    info: Info,
    error: AlertTriangle
  };
  const Icon = Icons[type];
  const positionClass =
    position === 'bottom-right'
      ? 'bottom-4 right-4'
      : 'bottom-4 left-1/2 -translate-x-1/2';

  return (
    <div className={`fixed z-50 ${positionClass}`}>
      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border shadow-card ${styles[type]}`}>
        <Icon size={14} />
        <span className={textStyles.small}>{message}</span>
      </div>
    </div>
  );
};

// --- Modal ---
export const Modal: React.FC<{ isOpen: boolean, onClose: () => void, title?: string, children: React.ReactNode }> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full md:max-w-[520px] bg-white rounded-t-[18px] rounded-b-0 md:rounded-[18px] shadow-modal animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] md:max-h-[80vh] overflow-hidden"
      >
        <div className="flex justify-between items-center p-4 border-b border-border">
          <h3 className={`${textStyles.h2}`}>{title}</h3>
          <button onClick={onClose} className="h-11 w-11 inline-flex items-center justify-center hover:bg-surface rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-state-info">
            <X size={20} />
          </button>
        </div>
        <div className="p-4 md:p-6 max-h-[70vh] md:max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

// --- Skeleton ---
export const SkeletonLoader: React.FC<{ text: string; steps?: string[] }> = ({ text, steps }) => {
  const displaySteps = steps && steps.length > 0 ? steps : ['Step 1', 'Step 2', 'Step 3'];

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-6">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-4 border-surface"></div>
        <div className="absolute inset-0 rounded-full border-4 border-brand-primary border-t-transparent animate-spin"></div>
      </div>
      <div className="text-center space-y-2">
        <h3 className={`text-text-primary animate-pulse ${textStyles.h2}`}>{text}</h3>
        <p className={`text-text-secondary ${textStyles.small}`}>AI is analyzing your result...</p>
        <ol className="mt-3 space-y-1">
          {displaySteps.map((step, index) => (
            <li key={`${step}-${index}`} className={`flex items-center gap-2 justify-center ${textStyles.caption} text-text-secondary`}>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-border bg-surface text-text-tertiary text-[11px] font-semibold">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
      <div className="w-full max-w-sm space-y-3 mt-8">
        <div className="h-32 bg-gray-200 rounded-xl animate-pulse"></div>
        <div className="h-24 bg-gray-200 rounded-xl animate-pulse delay-75"></div>
        <div className="h-24 bg-gray-200 rounded-xl animate-pulse delay-150"></div>
      </div>
    </div>
  );
};

// --- Badge ---
export const Badge: React.FC<{ type: 'warning' | 'info' | 'success', label: string }> = ({ type, label }) => {
  const styles = {
    warning: "bg-orange-100 text-orange-700 border-orange-200",
    info: "bg-blue-100 text-blue-700 border-blue-200",
    success: "bg-green-100 text-green-700 border-green-200"
  };
  const Icons = {
    warning: AlertTriangle,
    info: Info,
    success: CheckCircle
  };
  const Icon = Icons[type];
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-medium ${styles[type]} ${textStyles.caption}`}>
      <Icon size={12} /> {label}
    </span>
  );
};




