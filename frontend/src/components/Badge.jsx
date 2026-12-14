 
// ── Badge ─────────────────────────────────────────────────────────────────────
 const Badge = ({ status, className }) => {
  const map = {
    Pending:  "bg-amber-50 text-amber-700 border-amber-200",
    Urgent:   "bg-red-50 text-red-700 border-red-200",
    Resolved: "bg-green-50 text-green-700 border-green-200",
    Missing:  "bg-orange-50 text-orange-700 border-orange-200",
    Homework: "bg-blue-50 text-blue-700 border-blue-200",
    Note:     "bg-purple-50 text-purple-700 border-purple-200",
    Active:   "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
  return (
    <span className={`inline-flex items-center px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all hover:shadow-sm ${className || map[status] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
      {status}
    </span>
  );
};
export default Badge;