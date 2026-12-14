import React, { useEffect, useState } from "react";
import Icon from "./Icon";

const AlertMessage = ({ message, type = "success", onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setIsVisible(true));
    const timer = setTimeout(() => {
      handleClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setIsLeaving(true);
    setTimeout(() => onClose(), 280);
  };

  const styles = {
    success: {
      border: "border-emerald-200",
      iconBg: "bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/25",
      iconName: "check",
      progress: "bg-gradient-to-r from-emerald-500 to-teal-500",
      label: "Success",
      labelColor: "text-emerald-600",
    },
    error: {
      border: "border-rose-200",
      iconBg: "bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/25",
      iconName: "alert",
      progress: "bg-gradient-to-r from-rose-500 to-red-500",
      label: "Attention",
      labelColor: "text-rose-600",
    },
    info: {
      border: "border-sky-200",
      iconBg: "bg-gradient-to-br from-sky-500 to-indigo-500 shadow-sky-500/25",
      iconName: "sparkles",
      progress: "bg-gradient-to-r from-sky-500 to-indigo-500",
      label: "Notice",
      labelColor: "text-sky-600",
    },
  };

  const theme = styles[type] || styles.success;

  return (
    <div
      className={`fixed top-5 right-5 z-[250] flex items-center gap-3.5 px-4 py-3.5 bg-white/95 text-slate-900 border ${theme.border} shadow-[0_20px_50px_-15px_rgba(15,23,42,0.18)] rounded-2xl min-w-[300px] max-w-[430px] backdrop-blur-xl transition-all duration-300 ${
        isLeaving
          ? "translate-x-[120%] opacity-0"
          : isVisible
          ? "translate-x-0 opacity-100"
          : "translate-x-[120%] opacity-0"
      }`}
    >
      <div
        className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${theme.iconBg} shadow-md text-white`}
      >
        <Icon name={theme.iconName} size={18} />
      </div>

      <div className="min-w-0 flex-1 pr-2">
        <p className={`text-[10px] font-extrabold uppercase tracking-widest ${theme.labelColor}`}>
          {theme.label}
        </p>
        <p className="text-xs sm:text-[13px] font-bold text-slate-800 leading-snug mt-0.5">
          {message}
        </p>
      </div>

      <button
        type="button"
        onClick={handleClose}
        className="rounded-xl p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all active:scale-90 cursor-pointer shrink-0"
      >
        <span className="sr-only">Close</span>
        <Icon name="x" size={15} />
      </button>

      {/* Auto-dismiss progress bar */}
      <div className="absolute bottom-0 left-3 right-3 h-[2.5px] bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${theme.progress} rounded-full animate-toast-progress`} />
      </div>

      <style>{`
        @keyframes toastProgress {
          0% { width: 100%; }
          100% { width: 0%; }
        }
        .animate-toast-progress {
          animation: toastProgress 4s linear forwards;
        }
      `}</style>
    </div>
  );
};

export default AlertMessage;
