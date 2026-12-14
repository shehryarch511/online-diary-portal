// ── TopBar ────────────────────────────────────────────────────────────────────
 const TopBar = ({ title, onBack, rightContent }) => (
  <div className="flex items-center justify-between px-5 pt-6 pb-3">
    <div className="flex items-center gap-3">
      {onBack && (
        <button onClick={onBack} className="p-1.5 rounded-xl hover:bg-gray-100 transition-colors">
          <Icon name="chevronLeft" size={22} className="text-gray-600" />
        </button>
      )}
      <h1 className="text-lg font-bold text-gray-800" style={{ fontFamily: "'Sora', sans-serif" }}>{title}</h1>
    </div>
    {rightContent && <div className="flex items-center gap-2">{rightContent}</div>}
  </div>
);
export default TopBar;