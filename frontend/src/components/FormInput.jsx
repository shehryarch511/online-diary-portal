// ── FormInput ─────────────────────────────────────────────────────────────────
export const FormInput = ({ label, icon, type = "text", value, onChange, placeholder, required, rightIcon, onRightClick }) => (
  <div className="mb-4">
    {label && <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>}
    <div className="relative">
      {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><Icon name={icon} size={16} /></span>}
      <input
        type={type} value={value} onChange={onChange} placeholder={placeholder} required={required}
        className={`w-full border border-gray-200 rounded-xl py-2.5 pr-3 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all placeholder-gray-400 ${icon ? "pl-9" : "pl-3"}`}
      />
      {rightIcon && (
        <button type="button" onClick={onRightClick} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
          <Icon name={rightIcon} size={16} />
        </button>
      )}
    </div>
  </div>
);