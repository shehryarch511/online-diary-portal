import Icon from "./Icon";

const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 sm:p-6 bg-slate-900/35 backdrop-blur-sm animate-fadeIn">
    {/* Click outside to close */}
    <div className="absolute inset-0" onClick={onClose} />

    {/* Modal Container */}
    <div className="relative w-full max-w-xl animate-springUp">
      <div className="relative bg-white rounded-[28px] shadow-[0_32px_90px_-24px_rgba(7,12,27,0.55)] border border-slate-200/80 w-full overflow-hidden flex flex-col max-h-[89vh]">
        {/* Top Accent Line */}
        <div className="h-1 w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500 shrink-0" />

        {/* Header Area */}
        <div className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-slate-100 bg-white/95 backdrop-blur-sm z-10 sticky top-0 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-1.5 h-7 bg-gradient-to-b from-indigo-600 to-violet-600 rounded-full shrink-0" />
            <h3 className="font-display font-bold text-slate-900 text-base sm:text-lg tracking-tight truncate">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-all active:scale-90 cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <Icon name="x" size={17} />
          </button>
        </div>

        {/* Scrollable Content Area */}
        <div className="px-6 sm:px-8 py-6 sm:py-7 overflow-y-auto custom-scrollbar flex-grow">
          {children}
        </div>
      </div>
    </div>

    <style>{`
      @keyframes springUp {
        0% { opacity: 0; transform: scale(0.95) translateY(20px); }
        100% { opacity: 1; transform: scale(1) translateY(0); }
      }
      .animate-springUp { animation: springUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

      .custom-scrollbar::-webkit-scrollbar {
        width: 6px;
      }
      .custom-scrollbar::-webkit-scrollbar-track {
        background: transparent;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 10px;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb:hover {
        background: #94a3b8;
      }
    `}</style>
  </div>
);

export default Modal;
