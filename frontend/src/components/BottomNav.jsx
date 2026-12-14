import Icon from "./Icon";
// ── BottomNav (Refined) ───────────────────────────────────────────────────
const BottomNav = ({ items, active, onSelect }) => (
  <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-t border-gray-100 flex justify-around items-center py-2 pb-6 shadow-[0_-5px_15px_rgba(0,0,0,0.03)]">
    {items.map((item) => {
      const isSelected = active === item.key;
      return (
        <button
          key={item.key}
          onClick={() => onSelect(item.key)}
          className={`flex flex-col items-center gap-1 w-full transition-all duration-200 ${
            isSelected ? "text-blue-600" : "text-gray-400"
          }`}
        >
          <div className={`p-1.5 rounded-xl transition-colors ${isSelected ? "bg-blue-50" : ""}`}>
            <Icon name={item.icon} size={22} />
          </div>
          <span className="text-[10px] font-bold tracking-tight">
            {item.label}
          </span>
        </button>
      );
    })}
  </nav>
);

export default BottomNav;