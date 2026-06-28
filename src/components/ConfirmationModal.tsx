import React from "react";
import { AlertTriangle, Info, Check, X } from "lucide-react";

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: "danger" | "info" | "success" | "warning";
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmationModal({
  isOpen,
  title,
  message,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  type = "info",
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  if (!isOpen) return null;

  const colorMap = {
    danger: {
      bg: "bg-rose-50",
      border: "border-rose-200",
      text: "text-rose-800",
      btn: "bg-rose-600 hover:bg-rose-700 focus:ring-rose-500",
      iconBg: "bg-rose-100",
      iconColor: "text-rose-600",
      icon: <AlertTriangle size={24} />,
    },
    warning: {
      bg: "bg-amber-50",
      border: "border-amber-200",
      text: "text-amber-800",
      btn: "bg-amber-600 hover:bg-amber-700 focus:ring-amber-500",
      iconBg: "bg-amber-100",
      iconColor: "text-amber-600",
      icon: <AlertTriangle size={24} />,
    },
    success: {
      bg: "bg-emerald-50",
      border: "border-emerald-200",
      text: "text-emerald-800",
      btn: "bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500",
      iconBg: "bg-emerald-100",
      iconColor: "text-emerald-600",
      icon: <Check size={24} />,
    },
    info: {
      bg: "bg-blue-50",
      border: "border-blue-200",
      text: "text-blue-800",
      btn: "bg-blue-600 hover:bg-blue-700 focus:ring-blue-500",
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
      icon: <Info size={24} />,
    },
  };

  const config = colorMap[type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300">
      <div 
        className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header Block */}
        <div className={`p-5 flex items-start space-x-4 border-b border-slate-100 ${config.bg}`}>
          <div className={`p-2.5 rounded-xl ${config.iconBg} ${config.iconColor} shrink-0`}>
            {config.icon}
          </div>
          <div className="space-y-1.5">
            <h4 className={`text-sm font-black uppercase tracking-wide ${config.text}`}>
              {title}
            </h4>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        {/* Actions Footer */}
        <div className="bg-slate-50/50 px-5 py-4 flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 hover:border-slate-400 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 ${config.btn}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
