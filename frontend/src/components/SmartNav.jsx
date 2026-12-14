import Icon from "./Icon";

const accentStyles = {
  indigo: {
    activePill: "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25",
    badge: "bg-white/20 text-white",
    inactiveBadge: "bg-indigo-100 text-indigo-700",
  },
  emerald: {
    activePill: "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25",
    badge: "bg-white/20 text-white",
    inactiveBadge: "bg-blue-100 text-blue-700",
  },
  amber: {
    activePill: "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25",
    badge: "bg-white/20 text-white",
    inactiveBadge: "bg-amber-100 text-amber-800",
  },
};

const SmartNav = ({ items, active, onSelect, accent = "indigo" }) => {
  const theme = accentStyles[accent] || accentStyles.indigo;

  return (
    <nav className="w-full py-2.5 px-4 sm:px-6 lg:px-8 border-t border-slate-100/90 bg-white/75">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {items.map((item) => {
            const key = item.key ?? item.id;
            const isSelected = active === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelect(key)}
                className={`group relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? theme.activePill
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/90"
                }`}
              >
                <Icon
                  name={item.icon}
                  size={15}
                  className={
                    isSelected
                      ? "text-white"
                      : "text-slate-400 group-hover:text-slate-700 transition-colors"
                  }
                />
                <span className="tracking-tight">{item.label}</span>
                {item.badge > 0 && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                      isSelected ? theme.badge : theme.inactiveBadge
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default SmartNav;
