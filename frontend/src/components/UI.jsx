import Icon from "./Icon";

// ── Badge ──────────────────────────────────────────────────────────────────────
export const Badge = ({ status }) => {
  const map = {
    Pending:  "bg-yellow-100 text-yellow-700",
    Urgent:   "bg-red-100 text-red-700",
    Resolved: "bg-green-100 text-green-700",
    Missing:  "bg-orange-100 text-orange-700",
    Homework: "bg-blue-100 text-blue-700",
    Note:     "bg-purple-100 text-purple-700",
    Active:   "bg-emerald-100 text-emerald-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] || "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
};

// ── Modal ─────────────────────────────────────────────────────────────────────
export const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.4)" }}>
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between p-5 border-b border-gray-100">
        <h3 className="font-bold text-gray-800 text-lg">{title}</h3>
        <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 transition-colors">
          <Icon name="x" size={18} />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>
);

// ── Input ─────────────────────────────────────────────────────────────────────
export const Input = ({ label, icon, type = "text", value, onChange, placeholder, required }) => (
  <div className="mb-4">
    {label && <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>}
    <div className="relative">
      {icon && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          <Icon name={icon} size={16} />
        </span>
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`w-full border border-gray-200 rounded-xl py-2.5 pr-3 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition ${icon ? "pl-9" : "pl-3"}`}
      />
    </div>
  </div>
);

// ── Select ────────────────────────────────────────────────────────────────────
export const Select = ({ label, value, onChange, options, placeholder }) => (
  <div className="mb-4">
    {label && <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>}
    <div className="relative">
      <select
        value={value}
        onChange={onChange}
        className="w-full border border-gray-200 rounded-xl py-2.5 pl-3 pr-8 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-400 appearance-none"
      >
        <option value="">{placeholder || "Select..."}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      <Icon name="chevronDown" size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>
  </div>
);