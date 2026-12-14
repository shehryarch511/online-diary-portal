// ── Button ────────────────────────────────────────────────────────────────────
 const Button = ({ children, onClick, variant = "primary", size = "md", icon, fullWidth, disabled, type = "button" }) => {
  const variants = {
    primary:   "bg-blue-600 hover:bg-blue-700 text-white shadow-sm",
    secondary: "bg-gray-100 hover:bg-gray-200 text-gray-700",
    danger:    "bg-red-50 hover:bg-red-100 text-red-600",
    ghost:     "bg-transparent hover:bg-gray-100 text-gray-600 border border-gray-200",
    success:   "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm",
    purple:    "bg-purple-600 hover:bg-purple-700 text-white shadow-sm",
    orange:    "bg-orange-500 hover:bg-orange-600 text-white shadow-sm",
  };
  const sizes = { sm: "py-1.5 px-3 text-xs", md: "py-2.5 px-4 text-sm", lg: "py-3 px-5 text-sm" };
  return (
    <button
      type={type} onClick={onClick} disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""}`}
    >
      {icon && <Icon name={icon} size={size === "sm" ? 14 : 16} />}
      {children}
    </button>
  );
};
export default Button;