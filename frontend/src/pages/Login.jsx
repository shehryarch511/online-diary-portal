import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import RoleSelector from "../components/RoleSelector";
import LoginForm from "../components/LoginForm";
import Icon from "../components/Icon";
import AlertMessage from "../components/AlertMessage";

const roleLabels = {
  principal: "Principal",
  teacher: "Teacher",
  parent: "Parent",
  tutor: "Tutor",
};

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(null);
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [suggestedRole, setSuggestedRole] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const validateForm = (roleOverride = null) => {
    const activeRole = roleOverride || selectedRole;
    const newErrors = {};
    if (!activeRole) newErrors.role = "Please select a role (Teacher, Tutor, Parent, or Principal).";
    if (!formData.username || formData.username.trim().length === 0)
      newErrors.username = "Please enter your username, email, or phone number.";
    if (!formData.password || formData.password.trim().length === 0)
      newErrors.password = "Please enter your password.";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const performLogin = async (roleToUse) => {
    setErrors({});
    setSuggestedRole(null);
    if (!validateForm(roleToUse)) return;
    setIsLoading(true);
    try {
      const result = await login({
        username: formData.username.trim(),
        password: formData.password.trim(),
        role: roleToUse,
      });
      if (result.success) {
        setToast({ message: "Login successful! Opening your dashboard...", type: "success" });
        setTimeout(() => navigate(`/${roleToUse}`), 900);
      } else {
        setErrors({ server: result.message || "Invalid credentials. Please check your inputs." });
        setSuggestedRole(result.suggestedRole || null);
        setToast({ message: `Login failed: ${result.message || "Invalid credentials"}`, type: "error" });
      }
    } catch (error) {
      setErrors({ server: "An error occurred during login. Please ensure backend server is running." });
      setToast({ message: "An error occurred during login.", type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(selectedRole);
  };

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    setSuggestedRole(null);
    setErrors({});
  };

  const isFormValid =
    Boolean(selectedRole) &&
    formData.username.trim().length > 0 &&
    formData.password.trim().length > 0;

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex items-center justify-center p-4 sm:p-6 bg-campus-canvas bg-dot-grid-light">
      {/* Subtle Pastel Ambient Glow */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-sky-200/40 rounded-full blur-3xl pointer-events-none" />

      {toast && (
        <AlertMessage
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Centered Clean Light Sign-In Card */}
      <div className="relative z-10 w-full max-w-[460px] bg-white rounded-[32px] shadow-[0_24px_65px_-20px_rgba(79,70,229,0.16)] border border-slate-200/80 overflow-hidden animate-page-in">
        {/* Top Accent Line */}
        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-violet-500 to-sky-500" />

        <div className="p-7 sm:p-9 space-y-6">
          {/* Header with Compact Logo */}
          <div className="text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/25">
              <Icon name="book" size={26} className="text-white" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight leading-tight">
                DiaryPortal
              </h1>
              <p className="text-sm text-slate-500 font-medium mt-1">
                Sign in to your account
              </p>
            </div>
          </div>

          {/* Error Banner */}
          {(errors.server || errors.role || errors.username || errors.password) && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3.5 rounded-2xl animate-fade-in space-y-2.5">
              <div className="flex items-start gap-3">
                <Icon name="alert" size={18} className="text-rose-500 shrink-0 mt-0.5" />
                <p className="text-xs font-bold leading-snug">
                  {errors.server || errors.role || errors.username || errors.password}
                </p>
              </div>
              {suggestedRole && roleLabels[suggestedRole] && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setSelectedRole(suggestedRole);
                    performLogin(suggestedRole);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 hover:border-indigo-600 text-xs font-extrabold transition-colors cursor-pointer"
                >
                  Switch to {roleLabels[suggestedRole]} &amp; Sign In
                </button>
              )}
            </div>
          )}

          {/* Role Selector */}
          <RoleSelector selectedRole={selectedRole} onRoleSelect={handleRoleSelect} />

          {/* Login Form */}
          <LoginForm
            formData={formData}
            setFormData={setFormData}
            errors={errors}
            isLoading={isLoading}
            isFormValid={isFormValid}
            onSubmit={handleSubmit}
            selectedRole={selectedRole}
          />

          {/* Principal Quick Login */}
          <div className="pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setSelectedRole("principal");
                setFormData({ username: "principal@gmail.com", password: "Prin$8663m" });
                setErrors({});
                setSuggestedRole(null);
              }}
              className="group w-full p-3.5 rounded-2xl bg-indigo-50/80 hover:bg-indigo-100/80 border border-indigo-200/70 flex items-center justify-between transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
                  <Icon name="school" size={17} />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-indigo-950">Principal Quick Login</div>
                  <div className="text-[11px] text-indigo-600 font-semibold">principal@gmail.com</div>
                </div>
              </div>
              <span className="text-[11px] font-bold px-3 py-1.5 bg-white text-indigo-700 rounded-xl border border-indigo-200/80 shadow-xs group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 transition-colors">
                Fill Login
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
