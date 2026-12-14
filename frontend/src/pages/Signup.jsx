import { useState,useContext } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../components/Icon";
import { AuthContext } from "../context/AuthContext";
import AlertMessage from "../components/AlertMessage";
import { validateStrongPassword, PASSWORD_RULE_HINT } from "../utils/passwordValidator";

const Signup = () => {
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);
  const { signup } = useContext(AuthContext);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "",
    subject: "All Subjects",
    location: "",
    availableSlots: "",
    fees: "",
    experience: ""
  });
  const [focusedField, setFocusedField] = useState(null);

  const pwdValidation = validateStrongPassword(form.password);

  const isValid =
    form.name &&
    form.email &&
    pwdValidation.valid &&
    form.role;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    if (!form.name || !form.email || !form.role) {
      setErrors({ form: "Please fill all required fields" });
      return;
    }

    if (!pwdValidation.valid) {
      setErrors({ form: pwdValidation.message });
      return;
    }

    setIsLoading(true);
    try {
      // Call the signup function from AuthContext
      const result = await signup({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone || "",
        role: form.role,
        subject: form.subject || "All Subjects",
        location: form.location || "",
        availableSlots: form.availableSlots || "",
        fees: form.fees || "",
        experience: form.experience || ""
      });

      if (result.success) {
        if (form.role === "tutor") {
          setToast({ 
            message: "Tutor registration submitted! Your profile is pending Principal verification and approval into the pool.", 
            type: "success" 
          });
        } else {
          setToast({ message: "Account created successfully!", type: "success" });
        }
        setTimeout(() => {
          navigate(`/${form.role}`);
        }, 2000);
      } else {
        setErrors({ server: result.message || "Signup failed" });
        setToast({ message: `Signup failed: ${result.message || "Unknown error"}`, type: "error" });
      }
    } catch (error) {
      setErrors({ server: "An error occurred during signup." });
      setToast({ message: "An error occurred during signup.", type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  // Reusable input wrapper style to match your login fix
  const labelStyle = "text-sm font-bold text-gray-700 ml-2 mb-1.5 flex items-center gap-2";
  const inputStyle = "w-full pr-5 py-4 rounded-2xl border-2 border-gray-100 focus:border-red-500 outline-none bg-gray-50/50 focus:bg-white text-gray-800 transition-all z-10 font-medium placeholder:text-gray-300";
  const customPadding = { paddingLeft: "3.5rem" };

  const getIconColor = (field) => focusedField === field ? 'text-blue-500' : 'text-gray-400';

  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-slate-950">
      {/* Animated Floating Ambient Background Orbs */}
      <div className="absolute top-10 right-10 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl animate-pulse-glow pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl animate-float pointer-events-none" style={{ animationDelay: '-3s' }} />
      <div className="absolute top-1/2 left-1/3 w-72 h-72 bg-blue-500/15 rounded-full blur-3xl animate-pulse-glow pointer-events-none" style={{ animationDelay: '-1s' }} />

      {toast && (
        <AlertMessage 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
      <div className="w-full max-w-md bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-indigo-900/20 border border-white/60 relative z-10 animate-fade-in overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-b from-indigo-50/90 via-blue-50/50 to-transparent pt-10 pb-8 px-6 text-center border-b border-indigo-100/50 relative">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-indigo-500 to-pink-500" />
          <div className="flex justify-center mb-5 relative z-10">
            <div className="w-20 h-20 bg-gradient-to-br from-indigo-600 via-blue-600 to-purple-600 rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-indigo-500/30 border-4 border-white animate-float">
               <Icon name="user" size={34} className="text-white drop-shadow-md" />
               <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-500 rounded-full border-[3px] border-white flex items-center justify-center">
                 <Icon name="check" size={10} className="text-white font-black" />
               </div>
            </div>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight relative z-10 text-center">Create Account</h1>
          <p className="text-slate-500 text-sm mt-1.5 font-semibold relative z-10 text-center">Join the Online School Diary Portal</p>
        </div>

        {/* Form Content */}
        <div className="p-6 sm:p-8">
          {/* Error Message */}
          {(errors.form || errors.server) && (
            <div className="mb-7 p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3">
              <Icon name="alert" size={18} className="text-red-500 shrink-0" />
              <p className="text-red-600 text-sm font-semibold">{errors.form || errors.server}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* FULL NAME */}
            <div>
              <label className={labelStyle}>
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                Full Name
              </label>
              <div className={`relative flex items-center rounded-2xl transition-all duration-300 ${focusedField === 'name' ? 'ring-4 ring-indigo-500/10' : ''}`}>
                <div className={`absolute left-5 z-30 pointer-events-none transition-colors duration-300 ${getIconColor('name')}`}>
                  <Icon name="user" size={18} />
                </div>
                <input
                  type="text"
                  placeholder="Enter your name"
                  style={customPadding}
                  className={inputStyle}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField(null)}
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* EMAIL */}
            <div>
              <label className={labelStyle}>
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                Email Address
              </label>
              <div className={`relative flex items-center rounded-2xl transition-all duration-300 ${focusedField === 'email' ? 'ring-4 ring-indigo-500/10' : ''}`}>
                <div className={`absolute left-5 z-30 pointer-events-none transition-colors duration-300 ${getIconColor('email')}`}>
                  <Icon name="mail" size={18} />
                </div>
                <input
                  type="email"
                  placeholder="Your email"
                  style={customPadding}
                  className={inputStyle}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label className={labelStyle}>
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                Password
              </label>
              <div className={`relative flex items-center rounded-2xl transition-all duration-300 ${focusedField === 'password' ? 'ring-4 ring-indigo-500/10' : ''}`}>
                <div className={`absolute left-5 z-30 pointer-events-none transition-colors duration-300 ${getIconColor('password')}`}>
                  <Icon name="lock" size={18} />
                </div>
                <input
                  type={showPass ? "text" : "password"}
                  placeholder="Min 8 chars (letter + digit + special char)"
                  style={customPadding}
                  className={`${inputStyle} pr-14`}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 z-30 text-gray-400 hover:text-blue-500 p-1 rounded-lg hover:bg-blue-50 transition-all"
                >
                  <Icon name={showPass ? "eyeOff" : "eye"} size={20} />
                </button>
              </div>
              <p className="text-[11px] font-semibold text-slate-500 mt-1.5 ml-2">{PASSWORD_RULE_HINT}</p>
            </div>

            {/* ROLE SELECT */}
            <div>
              <label className={labelStyle}>
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                Select Role
              </label>
              <div className={`relative flex items-center rounded-2xl transition-all duration-300 ${focusedField === 'role' ? 'ring-4 ring-indigo-500/10' : ''}`}>
                <div className={`absolute left-5 z-30 pointer-events-none transition-colors duration-300 ${getIconColor('role')}`}>
                  <Icon name="users" size={18} />
                </div>
                <select
                  style={customPadding}
                  className={`${inputStyle} appearance-none cursor-pointer ${!form.role ? 'text-gray-300' : 'text-gray-800'}`}
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  onFocus={() => setFocusedField('role')}
                  onBlur={() => setFocusedField(null)}
                  disabled={isLoading}
                  required
                >
                  <option value="" disabled>Select your role</option>
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="parent">Parent</option>
                  <option value="tutor">Home Tutor</option>
                </select>
                <div className="absolute right-5 z-30 pointer-events-none text-gray-400">
                   <Icon name="chevronDown" size={16} />
                </div>
              </div>
            </div>

            {/* PHONE (For Teachers & Tutors) */}
            {(form.role === "teacher" || form.role === "tutor") && (
              <div>
                <label className={labelStyle}>
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
                  Phone / WhatsApp Number
                </label>
                <div className={`relative flex items-center rounded-2xl transition-all duration-300 ${focusedField === 'phone' ? 'ring-4 ring-indigo-500/10' : ''}`}>
                  <div className={`absolute left-5 z-30 pointer-events-none transition-colors duration-300 ${getIconColor('phone')}`}>
                    <Icon name="phone" size={18} />
                  </div>
                  <input
                    type="tel"
                    required={form.role === "tutor"}
                    placeholder="e.g. +92 300 1234567"
                    style={customPadding}
                    className={inputStyle}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField(null)}
                    disabled={isLoading}
                  />
                </div>
              </div>
            )}

            {/* TUTOR SPECIFIC FIELDS */}
            {form.role === "tutor" && (
              <div className="p-4 bg-sky-50/80 border border-sky-200/80 rounded-2xl space-y-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-sky-600 animate-pulse" />
                  <p className="text-xs font-black text-sky-900 uppercase tracking-wider">Home Tutor Profile Details</p>
                </div>

                {/* Subjects */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Teaching Subjects / Expertise</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mathematics, Science, English Literature"
                    className="w-full px-4 py-3 bg-white border border-sky-200 rounded-xl text-xs font-bold outline-none text-slate-800"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </div>

                {/* Location / Address */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Residential Area / Location</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Johar Town, Lahore / Sector F-8, Islamabad"
                    className="w-full px-4 py-3 bg-white border border-sky-200 rounded-xl text-xs font-bold outline-none text-slate-800"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>

                {/* Free Time Slots */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Available Free Time Slots & Timings</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mon-Thu (4:00 PM - 6:00 PM), Evenings 5-7 PM"
                    className="w-full px-4 py-3 bg-white border border-sky-200 rounded-xl text-xs font-bold outline-none text-slate-800"
                    value={form.availableSlots}
                    onChange={(e) => setForm({ ...form, availableSlots: e.target.value })}
                  />
                </div>

                {/* Expected Fees */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Expected Tuition Fees / Month</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rs. 15,000 / month, Rs. 2,000 / hour"
                    className="w-full px-4 py-3 bg-white border border-sky-200 rounded-xl text-xs font-bold outline-none text-slate-800"
                    value={form.fees}
                    onChange={(e) => setForm({ ...form, fees: e.target.value })}
                  />
                </div>

                {/* Experience / Qualification */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Qualification & Experience</label>
                  <input
                    type="text"
                    placeholder="e.g. M.Sc Mathematics, 5 Years Teaching Experience"
                    className="w-full px-4 py-3 bg-white border border-sky-200 rounded-xl text-xs font-bold outline-none text-slate-800"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  />
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-800 flex items-start gap-2">
                  <span className="text-base leading-none">⏳</span>
                  <span>After signing up, your application will be sent to the <strong>Principal</strong> for approval. Once approved, your profile will appear in the Parent Tutor Pool.</span>
                </div>
              </div>
            )}

            {/* SIGN UP BUTTON */}
            <button
              type="submit"
              disabled={!isValid || isLoading}
              className="w-full py-4 mt-3 bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white font-bold rounded-2xl shadow-xl shadow-indigo-500/25 hover:from-[#4338CA] hover:to-[#4F46E5] transition-all active:scale-[0.98] disabled:from-gray-200 disabled:to-gray-200 disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed flex items-center justify-center gap-2.5 text-[15px] tracking-wide"
            >
              {isLoading ? (
                <>
                  <Icon name="loading" size={20} className="animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <Icon name="send" size={18} />
                  <span>Create Account</span>
                </>
              )}
            </button>
          </form>

          <p className="text-center mt-8 text-sm text-gray-500 font-medium">
            Already have an account?{" "}
            <span
              onClick={() => navigate("/")}
              className="text-[#4F46E5] cursor-pointer font-bold hover:text-[#4338CA] hover:underline underline-offset-4 transition-all"
            >
              Login
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;