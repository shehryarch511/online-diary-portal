// ── StatCard ──────────────────────────────────────────────────────────────────
export const StatCard = ({ label, value, icon, color }) => {
  const colors = {
    blue:   "bg-blue-500",
    purple: "bg-purple-500",
    green:  "bg-emerald-500",
    red:    "bg-red-500",
    orange: "bg-orange-500",
    teal:   "bg-teal-500",
  };
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
      <div className={`w-11 h-11 ${colors[color] || "bg-blue-500"} rounded-xl flex items-center justify-center flex-shrink-0`}>
        <Icon name={icon} size={20} className="text-white" />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-800" style={{ fontFamily: "'Sora', sans-serif" }}>{value}</div>
        <div className="text-xs text-gray-500">{label}</div>
      </div>
    </div>
  );
};