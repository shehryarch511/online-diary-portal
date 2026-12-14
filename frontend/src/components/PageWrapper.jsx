// ── PageWrapper ───────────────────────────────────────────────────────────────
// Wraps content with consistent mobile-frame + bottom padding for nav
export const PageWrapper = ({ children, noPad }) => (
  <div className={`min-h-screen bg-gray-50 pb-20 max-w-sm mx-auto relative ${noPad ? "" : ""}`}>
    {children}
  </div>
);