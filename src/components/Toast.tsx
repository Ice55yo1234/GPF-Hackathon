import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastMessage } from '../types/lifeshift';

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => {
        const tone = toast.tone ?? 'success';
        const Icon =
          tone === 'success' ? CheckCircle2 : tone === 'warning' ? AlertTriangle : Info;
        const iconColor =
          tone === 'success' ? '#58D6A3' : tone === 'warning' ? '#F7D08A' : '#8CC3F0';

        return (
          <div key={toast.id} className={`toast-card ${tone}`} role="status">
            <Icon size={18} color={iconColor} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.35 }}>
                {toast.title}
              </div>
              {toast.description && (
                <div style={{ fontSize: 12.5, color: 'rgba(234,240,246,0.86)', marginTop: 3 }}>
                  {toast.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="ปิดการแจ้งเตือน"
              style={{
                background: 'none',
                border: 'none',
                color: 'rgba(255,255,255,0.65)',
                cursor: 'pointer',
                padding: 2,
                display: 'flex',
              }}
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
