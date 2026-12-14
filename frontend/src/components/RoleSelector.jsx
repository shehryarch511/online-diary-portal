import PropTypes from "prop-types";
import Icon from "./Icon";

const roleOptions = [
  {
    id: "principal",
    name: "Principal",
    iconName: "school",
    activeRing: "border-indigo-500 bg-indigo-50/90 shadow-md shadow-indigo-500/15",
    iconActive: "bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30",
    titleActive: "text-indigo-900",
    checkBg: "bg-indigo-600",
  },
  {
    id: "teacher",
    name: "Teacher",
    iconName: "book",
    activeRing: "border-emerald-500 bg-emerald-50/90 shadow-md shadow-emerald-500/15",
    iconActive: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/30",
    titleActive: "text-emerald-900",
    checkBg: "bg-emerald-600",
  },
  {
    id: "parent",
    name: "Parent",
    iconName: "users",
    activeRing: "border-amber-500 bg-amber-50/90 shadow-md shadow-amber-500/15",
    iconActive: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/30",
    titleActive: "text-amber-950",
    checkBg: "bg-amber-500",
  },
  {
    id: "tutor",
    name: "Tutor",
    iconName: "award",
    activeRing: "border-sky-500 bg-sky-50/90 shadow-md shadow-sky-500/15",
    iconActive: "bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/30",
    titleActive: "text-sky-950",
    checkBg: "bg-sky-600",
  },
];

const RoleSelector = ({ selectedRole, onRoleSelect }) => {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-xs font-extrabold text-slate-600 uppercase tracking-wider">
          Select Role
        </span>
        {selectedRole && (
          <span className="text-[11px] font-bold capitalize text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 rounded-full">
            {selectedRole}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {roleOptions.map(({ id, name, iconName, activeRing, iconActive, titleActive, checkBg }) => {
          const isSelected = selectedRole === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onRoleSelect(id)}
              className={`group relative flex items-center gap-3 px-4 py-3.5 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer ${
                isSelected
                  ? `${activeRing} scale-[1.01]`
                  : "border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-indigo-200 hover:shadow-sm"
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                  isSelected
                    ? iconActive
                    : "bg-white text-slate-500 border border-slate-200/80 group-hover:text-indigo-600 group-hover:border-indigo-200"
                }`}
              >
                <Icon name={iconName} size={18} />
              </div>

              <p
                className={`font-display font-bold text-sm leading-tight truncate pr-4 transition-colors ${
                  isSelected ? titleActive : "text-slate-800"
                }`}
              >
                {name}
              </p>

              {isSelected && (
                <div
                  className={`absolute top-2.5 right-2.5 w-5 h-5 ${checkBg} rounded-full flex items-center justify-center shadow-sm`}
                >
                  <Icon name="check" size={11} className="text-white" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

RoleSelector.propTypes = {
  selectedRole: PropTypes.string,
  onRoleSelect: PropTypes.func.isRequired,
};

export default RoleSelector;
