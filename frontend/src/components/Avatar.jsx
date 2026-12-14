// ── Avatar ────────────────────────────────────────────────────────────────────
 const Avatar = ({ name, size = "md", color = "blue" }) => {
  const sizes = { sm: "w-8 h-8 text-sm", md: "w-10 h-10 text-base", lg: "w-14 h-14 text-xl" };
  const colors = { blue: "bg-blue-100 text-blue-600", green: "bg-emerald-100 text-emerald-600", purple: "bg-purple-100 text-purple-600", orange: "bg-orange-100 text-orange-600" };
  return (
    <div className={`rounded-full flex items-center justify-center font-bold flex-shrink-0 ${sizes[size]} ${colors[color] || colors.blue}`}>
      {name?.[0]?.toUpperCase() || "?"}
    </div>
  );
};
export default Avatar;