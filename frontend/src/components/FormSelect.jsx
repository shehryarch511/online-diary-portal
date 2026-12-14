// ── FormSelect ────────────────────────────────────────────────────────────────
import React from "react"; 
import Icon from "./Icon";
const FormSelect = ({ label, value, onChange, options, placeholder }) => (
  <div className="mb-5">
    {label && (
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 mb-2.5 flex items-center gap-2 block">
        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
        {label}
      </label>
    )}
    <div className="relative">
      <select 
        value={value} 
        onChange={(e) => onChange(e.target.value)} 
        className="w-full border-2 border-slate-100 rounded-2xl py-4 pl-5 pr-10 text-sm text-gray-800 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 appearance-none cursor-pointer transition-all font-medium"
      >
        <option value="">{placeholder || "Select..."}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <Icon name="chevronDown" size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>
  </div>
);
export default FormSelect;