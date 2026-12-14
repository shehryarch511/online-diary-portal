// ── FAB (Floating Action Button) ──────────────────────────────────────────────
export const FAB = ({ onClick, color = "bg-blue-600" }) => (
  <button onClick={onClick} className={`fixed bottom-24 right-6 w-12 h-12 ${color} rounded-full flex items-center justify-center shadow-xl hover:scale-105 transition-transform z-30`}>
    <Icon name="plus" size={22} className="text-white" />
  </button>
);