// ── HeroBanner ────────────────────────────────────────────────────────────────
export const HeroBanner = ({ gradient, title, subtitle, label, children }) => (
  <div className={`${gradient} pt-12 pb-16 px-5 relative overflow-hidden`}>
    <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-10 translate-x-10 pointer-events-none" />
    <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-8 -translate-x-8 pointer-events-none" />
    <div className="flex items-center justify-between relative z-10">
      <div>
        {label && <p className="text-white/60 text-xs mb-0.5 font-medium uppercase tracking-wider">{label}</p>}
        <h2 className="text-white font-bold text-xl leading-tight" style={{ fontFamily: "'Sora', sans-serif" }}>{title}</h2>
        {subtitle && <p className="text-white/70 text-xs mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  </div>
);