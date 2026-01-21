import { useEffect, useState } from 'react';

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
  message: string;
  variant?: ToastVariant;
  show: boolean;
  duration?: number;
  onClose?: () => void;
}

const variantClasses: Record<ToastVariant, string> = {
  success: 'alert-success',
  error: 'alert-error',
  info: 'alert-info',
  warning: 'alert-warning',
};

const variantIcons: Record<ToastVariant, React.ReactNode> = {
  success: (
    <svg xmlns="http://www.w3.org/2000/svg" className="size-5 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  error: (
    <svg xmlns="http://www.w3.org/2000/svg" className="size-5 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  info: (
    <svg xmlns="http://www.w3.org/2000/svg" className="size-5 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  warning: (
    <svg xmlns="http://www.w3.org/2000/svg" className="size-5 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
      />
    </svg>
  ),
};

export function Toast({ message, variant = 'info', show, duration = 3000, onClose }: ToastProps) {
  const [isFading, setIsFading] = useState(false);
  const [prevShow, setPrevShow] = useState(show);

  // Reset fading when show changes (React-approved pattern for adjusting state based on props)
  if (show !== prevShow) {
    setPrevShow(show);
    setIsFading(false);
  }

  useEffect(() => {
    if (!show) return;

    const fadeTimer = setTimeout(() => setIsFading(true), duration);
    return () => clearTimeout(fadeTimer);
  }, [show, duration]);

  useEffect(() => {
    if (!isFading) return;

    const hideTimer = setTimeout(() => {
      onClose?.();
    }, 200);
    return () => clearTimeout(hideTimer);
  }, [isFading, onClose]);

  if (!show) return null;

  return (
    <div className="toast toast-center toast-bottom z-50">
      <div
        className={`alert shadow-lg ${variantClasses[variant]}`}
        style={{
          animation: isFading ? 'toast-fade 0.2s ease-in forwards' : 'toast-pop 0.3s ease-out',
        }}
      >
        {variantIcons[variant]}
        <span>{message}</span>
      </div>
      <style>{`
        @keyframes toast-pop {
          0% {
            opacity: 0;
            transform: translateY(1rem) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes toast-fade {
          0% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateY(0.5rem) scale(0.95);
          }
        }
      `}</style>
    </div>
  );
}
