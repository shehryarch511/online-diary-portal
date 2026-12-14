import { useState } from "react";
import Icon from "./Icon";

const roleButtonGradients = {
  principal: "from-indigo-600 via-violet-600 to-indigo-700 shadow-indigo-500/30 hover:shadow-indigo-500/45",
  teacher: "from-emerald-600 via-teal-600 to-emerald-700 shadow-emerald-500/30 hover:shadow-emerald-500/45",
  parent: "from-amber-500 via-orange-500 to-amber-600 shadow-amber-500/30 hover:shadow-amber-500/45",
  tutor: "from-sky-500 via-blue-600 to-sky-600 shadow-sky-500/30 hover:shadow-sky-500/45",
};

const LoginForm = ({ formData, setFormData, isLoading, onSubmit, selectedRole }) => {
  const [showPass, setShowPass] = useState(false);

  const buttonGradient =
    roleButtonGradients[selectedRole] ||
    "from-indigo-600 via-violet-600 to-blue-600 shadow-indigo-500/30 hover:shadow-indigo-500/45";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* USERNAME / EMAIL / PHONE */}
      <div>
        <label className="block text-xs font-extrabold text-slate-600 uppercase tracking-wider mb-1.5 ml-1">
          Username, Email, or Phone
        </label>
        <div className="relative group">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors pointer-events-none">
            <Icon name="user" size={18} />
          </div>
          <input
            type="text"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            placeholder="e.g. principal@gmail.com"
            disabled={isLoading}
            className="w-full pl-12 pr-4 py-3.5 rounded-2xl border-2 border-slate-200/80 bg-slate-50/70 text-slate-900 text-sm font-semibold placeholder:text-slate-400 outline-none focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all disabled:opacity-60"
          />
        </div>
      </div>

      {/* PASSWORD */}
      <div>
        <label className="block text-xs font-extrabold text-slate-600 uppercase tracking-wider mb-1.5 ml-1">
          Password
        </label>
        <div className="relative group">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-600 transition-colors pointer-events-none">
            <Icon name="lock" size={18} />
          </div>
          <input
            type={showPass ? "text" : "password"}
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            placeholder="Enter your password"
            disabled={isLoading}
            className="w-full pl-12 pr-12 py-3.5 rounded-2xl border-2 border-slate-200/80 bg-slate-50/70 text-slate-900 text-sm font-semibold placeholder:text-slate-400 outline-none focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => setShowPass(!showPass)}
            aria-label={showPass ? "Hide password" : "Show password"}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Icon name={showPass ? "eyeOff" : "eye"} size={18} />
          </button>
        </div>
      </div>

      {/* SUBMIT CTA */}
      <button
        type="submit"
        disabled={isLoading}
        className={`w-full mt-2 py-4 px-6 bg-gradient-to-r ${buttonGradient} text-white font-display font-bold text-sm tracking-wide rounded-2xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2.5 active:scale-[0.985] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        {isLoading ? (
          <>
            <Icon name="loading" size={18} className="animate-spin" />
            <span>Signing In...</span>
          </>
        ) : (
          <>
            <span>
              {selectedRole
                ? `Continue as ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}`
                : "Sign In to DiaryPortal"}
            </span>
            <Icon name="send" size={16} />
          </>
        )}
      </button>
    </form>
  );
};

export default LoginForm;
