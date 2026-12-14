export const FormTextarea = ({ label, value, onChange, placeholder, rows = 4 }) => (
  <div className="mb-4">
    {label && <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>}
    <textarea
      value={value} onChange={onChange} placeholder={placeholder} rows={rows}
      className="w-full border border-gray-200 rounded-xl p-3 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none placeholder-gray-400"
    />
  </div>
);