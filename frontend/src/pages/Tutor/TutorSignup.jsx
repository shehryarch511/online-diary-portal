import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookOpen, User, Mail, Lock, Phone, MapPin, Clock, DollarSign, Award, CheckCircle, ArrowRight, ShieldCheck, ChevronRight, AlertCircle, FileText, Check, Sparkles } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import AlertMessage from '../../components/AlertMessage';
import { validateStrongPassword, PASSWORD_RULE_HINT } from '../../utils/passwordValidator';

const TutorSignup = () => {
  const navigate = useNavigate();
  const { signup } = useContext(AuthContext);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    subject: 'All Subjects',
    location: '',
    availableSlots: '',
    fees: '',
    experience: '',
    bio: ''
  });

  const CLASS_OPTIONS = [
    { id: 'primary', label: 'Class 1 - 5 (Primary)' },
    { id: 'middle', label: 'Class 6 - 8 (Middle)' },
    { id: 'matric', label: 'Class 9 - 10 (Matric / SSC)' },
    { id: 'olevel', label: 'O-Levels / Cambridge' },
    { id: 'inter', label: 'Class 11 - 12 (F.Sc / ICS / I.Com)' },
    { id: 'alevel', label: 'A-Levels' },
    { id: 'all', label: 'All Classes (Nursery to 12th)' }
  ];

  const [selectedClasses, setSelectedClasses] = useState([
    'Class 1 - 5 (Primary)',
    'Class 6 - 8 (Middle)'
  ]);
  const [customClasses, setCustomClasses] = useState('');

  const toggleClass = (label) => {
    if (label === 'All Classes (Nursery to 12th)') {
      setSelectedClasses(['All Classes (Nursery to 12th)']);
      return;
    }
    const filtered = selectedClasses.filter(c => c !== 'All Classes (Nursery to 12th)');
    if (filtered.includes(label)) {
      const next = filtered.filter(c => c !== label);
      setSelectedClasses(next.length ? next : ['All Classes (Nursery to 12th)']);
    } else {
      setSelectedClasses([...filtered, label]);
    }
  };

  const [agreed, setAgreed] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [errors, setErrors] = useState({});
  const [submittedData, setSubmittedData] = useState(null);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Full name is required.";
    if (!form.email.trim()) errs.email = "Email address is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = "Please enter a valid email address.";
    const pwdCheck = validateStrongPassword(form.password);
    if (!pwdCheck.valid) errs.password = pwdCheck.message;
    if (!form.phone.trim()) errs.phone = "Phone number is required for parent communication.";
    if (!form.location.trim()) errs.location = "Residential or teaching location is required.";
    if (!form.availableSlots.trim()) errs.availableSlots = "Available time slots are required.";
    if (!form.fees.trim()) errs.fees = "Expected fees amount is required.";
    
    const finalClasses = [...selectedClasses, ...(customClasses.trim() ? [customClasses.trim()] : [])];
    if (finalClasses.length === 0) errs.classes = "Please select at least one class you can teach.";
    if (!agreed) errs.agreed = "You must agree to the verification terms to proceed.";
    
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    if (!validate()) {
      setToast({ message: "Please fill in all required fields accurately.", type: "error" });
      return;
    }

    const finalClasses = [
      ...selectedClasses,
      ...(customClasses.trim() ? [customClasses.trim()] : [])
    ].join(', ');

    setIsLoading(true);
    try {
      const result = await signup({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        role: "tutor",
        subject: form.subject,
        location: form.location.trim(),
        availableSlots: form.availableSlots.trim(),
        fees: form.fees.trim(),
        experience: form.experience.trim() || "Qualified Home Tutor",
        bio: form.bio.trim(),
        targetClasses: finalClasses
      });

      if (result.success) {
        setSubmittedData({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject,
          location: form.location.trim(),
          slots: form.availableSlots.trim(),
          fees: form.fees.trim(),
          targetClasses: finalClasses
        });
      } else {
        setErrors({ server: result.message || "Registration failed. Please try again." });
        setToast({ message: result.message || "Registration failed.", type: "error" });
      }
    } catch (err) {
      setErrors({ server: "Failed to connect to backend server. Please verify backend is running." });
      setToast({ message: "Server connection failed.", type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-gradient-to-br from-slate-50 via-sky-50/30 to-indigo-50/20 font-sans text-slate-800 antialiased selection:bg-sky-500 selection:text-white">
      {/* Soft Ambient Pastel Glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-sky-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-96 h-96 bg-indigo-200/30 rounded-full blur-3xl pointer-events-none" />

      {toast && <AlertMessage message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* TOP HEADER / NAVBAR */}
      <header className="w-full bg-white/85 backdrop-blur-xl border-b border-slate-200/80 sticky top-0 z-50 shadow-xs">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 bg-gradient-to-br from-sky-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-sky-500/20 group-hover:scale-105 transition-all">
              <BookOpen size={22} />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-slate-900 uppercase block leading-none">
                Online Diary
              </span>
              <span className="text-[10px] font-black text-sky-600 uppercase tracking-widest mt-1 block">
                Home Tutor Network
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline font-medium">Already have an account?</span>
            <Link
              to="/"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-200/80 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 w-full flex-grow flex items-center justify-center">
        {submittedData ? (
          /* SUCCESS SCREEN (CLEAN LIGHT THEME) */
          <div className="w-full bg-white border border-slate-200/80 rounded-[32px] sm:rounded-[40px] p-8 sm:p-12 shadow-2xl shadow-slate-200/60 relative animate-fade-in text-center space-y-6">
            <div className="w-20 h-20 bg-emerald-50 border-2 border-emerald-200 rounded-3xl flex items-center justify-center mx-auto text-emerald-600 shadow-lg shadow-emerald-500/10">
              <CheckCircle size={44} />
            </div>

            <div className="space-y-2">
              <span className="px-3.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                <Clock size={13} /> Status: Pending Principal Approval
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Application Submitted Successfully!
              </h2>
              <p className="text-slate-500 text-sm max-w-lg mx-auto leading-relaxed">
                Welcome, <span className="text-slate-800 font-bold">{submittedData.name}</span>! Your profile has been registered. Once approved by the School Principal, your profile will be actively listed in the <strong>Parent Tutor Pool</strong>.
              </p>
            </div>

            {/* Application Summary Box */}
            <div className="bg-slate-50/80 border border-slate-200 rounded-3xl p-6 sm:p-7 text-left space-y-3.5 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/70 pb-2.5 gap-1">
                <span className="text-slate-500 font-bold uppercase text-[10px]">Teaching Subject:</span>
                <span className="font-extrabold text-sky-700 text-sm">📚 {submittedData.subject}</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/70 pb-2.5 gap-1">
                <span className="text-slate-500 font-bold uppercase text-[10px]">Classes You Can Teach:</span>
                <span className="font-extrabold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                  🎯 {submittedData.targetClasses}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/70 pb-2.5 gap-1">
                <span className="text-slate-500 font-bold uppercase text-[10px]">Teaching Area / Location:</span>
                <span className="font-bold text-slate-800">📍 {submittedData.location}</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/70 pb-2.5 gap-1">
                <span className="text-slate-500 font-bold uppercase text-[10px]">Available Free Timings:</span>
                <span className="font-bold text-slate-800">⏰ {submittedData.slots}</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-slate-500 font-bold uppercase text-[10px]">Expected Monthly Fees:</span>
                <span className="font-black text-emerald-700 text-sm">💰 {submittedData.fees}</span>
              </div>
            </div>

            {/* Next Steps Guidance */}
            <div className="p-4 sm:p-5 bg-sky-50/70 rounded-2xl border border-sky-150 text-left flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-sky-500/20">
                <ShieldCheck size={20} />
              </div>
              <div>
                <p className="font-black text-slate-900 text-xs sm:text-sm">What happens next?</p>
                <p className="text-slate-600 text-xs leading-relaxed mt-1 font-medium">
                  The School Principal will review your application, verified subjects, and fees from the Principal Portal. Once approved, parents will be able to discover your profile, discuss schedules, and hire you directly for home tuition.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => navigate('/tutor')}
                className="flex-1 py-4 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2"
              >
                Go to Tutor Dashboard <ArrowRight size={16} />
              </button>
              <button
                onClick={() => navigate('/')}
                className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-wider rounded-2xl transition-all border border-slate-200"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : (
          /* REGISTRATION FORM (CLEAN LIGHT THEME) */
          <div className="w-full bg-white border border-slate-200/90 rounded-[32px] sm:rounded-[40px] p-6 sm:p-10 md:p-12 shadow-xl shadow-slate-200/50 relative">
            
            {/* Top Friendly Header */}
            <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10 space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-50 border border-sky-200/80 text-sky-700 text-xs font-black uppercase tracking-wider">
                <Sparkles size={14} className="text-sky-600" /> Tutor Self-Registration
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Join the Home Tutor Pool
              </h1>
              <p className="text-slate-500 text-xs sm:text-sm font-medium leading-relaxed">
                Provide your teaching subjects, grades, location, available hours, and fees. Once approved by the Principal, parents can hire you directly.
              </p>
            </div>

            {/* Workflow 3-Step Human Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
              <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-100 flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-sky-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm shadow-sky-500/20">
                  1
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900">Complete Profile</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Subjects, classes, location & fees</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100 flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/20">
                  2
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900">Principal Review</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Verified & approved into pool</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/20">
                  3
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900">Parent Inquiries</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Direct hiring & schedule setup</p>
                </div>
              </div>
            </div>

            {errors.server && (
              <div className="p-4 mb-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-500" />
                {errors.server}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-7">
              {/* SECTION 1: PERSONAL & ACCOUNT DETAILS */}
              <div className="p-5 sm:p-6 bg-slate-50/60 rounded-3xl border border-slate-200/70 space-y-4">
                <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/60">
                  <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                    <User size={16} />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide">
                      1. Personal & Account Details
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">Enter your contact and secure login credentials</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kamran Tariq"
                      className={`w-full px-4 py-3 bg-white rounded-2xl border text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all ${
                        errors.name ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
                      }`}
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                    />
                    {errors.name && <p className="text-[10px] font-bold text-red-500">{errors.name}</p>}
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Email Address (Login ID) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="tutor@example.com"
                      className={`w-full px-4 py-3 bg-white rounded-2xl border text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all ${
                        errors.email ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
                      }`}
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                    />
                    {errors.email && <p className="text-[10px] font-bold text-red-500">{errors.email}</p>}
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Password (min 8 chars: letter + digit + special char) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="e.g. Tutor@2026"
                      className={`w-full px-4 py-3 bg-white rounded-2xl border text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all ${
                        errors.password ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
                      }`}
                      value={form.password}
                      onChange={e => setForm({ ...form, password: e.target.value })}
                    />
                    <p className="text-[10px] text-slate-500 font-medium">{PASSWORD_RULE_HINT}</p>
                    {errors.password && <p className="text-[10px] font-bold text-red-500">{errors.password}</p>}
                  </div>

                  {/* Phone */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Phone / WhatsApp Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="0300-1234567"
                      className={`w-full px-4 py-3 bg-white rounded-2xl border text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all ${
                        errors.phone ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
                      }`}
                      value={form.phone}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                    />
                    {errors.phone && <p className="text-[10px] font-bold text-red-500">{errors.phone}</p>}
                  </div>
                </div>
              </div>

              {/* SECTION 2: TEACHING SUBJECTS & CLASSES */}
              <div className="p-5 sm:p-6 bg-slate-50/60 rounded-3xl border border-slate-200/70 space-y-4">
                <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/60">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                    <BookOpen size={16} />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide">
                      2. Teaching Subjects & Target Classes
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">Select your specialization subject and the classes you teach</p>
                  </div>
                </div>

                <div className="space-y-4 pt-1">
                  {/* Subject Specialization */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Teaching Subject Specialization <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="w-full px-4 py-3 bg-white rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all"
                      value={form.subject}
                      onChange={e => setForm({ ...form, subject: e.target.value })}
                    >
                      <option value="All Subjects">📚 All Subjects (Primary & Middle School Coaching)</option>
                      <option value="Mathematics">➕ Mathematics (Algebra, Geometry, Calculus)</option>
                      <option value="English">🔤 English (Grammar, Composition & Literature)</option>
                      <option value="Science">🔬 General Science</option>
                      <option value="Urdu">🖊️ Urdu & Islamic Studies</option>
                      <option value="Physics">⚡ Physics</option>
                      <option value="Chemistry">🧪 Chemistry</option>
                      <option value="Biology">🌿 Biology</option>
                      <option value="Computer">💻 Computer Science / IT</option>
                      <option value="Social Studies">🌍 Social Studies & Pakistan Studies</option>
                    </select>
                  </div>

                  {/* TARGET CLASSES / CLASSES YOU CAN TEACH */}
                  <div className={`p-4 sm:p-5 bg-white rounded-2xl border transition-all ${
                    errors.classes ? 'border-red-400 bg-red-50/10' : 'border-slate-200'
                  }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2.5 gap-1">
                      <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                        <BookOpen size={14} className="text-sky-600" />
                        Classes / Grades You Can Teach <span className="text-red-500">*</span>
                      </label>
                      <span className="text-[11px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md">
                        Select one or more
                      </span>
                    </div>

                    {/* Class Options Pills */}
                    <div className="flex flex-wrap gap-2 pt-1 mb-3">
                      {CLASS_OPTIONS.map((cls) => {
                        const isSelected = selectedClasses.includes(cls.label);
                        return (
                          <button
                            type="button"
                            key={cls.id}
                            onClick={() => toggleClass(cls.label)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                              isSelected
                                ? 'bg-sky-600 text-white border-sky-600 shadow-md shadow-sky-600/20 scale-[1.02]'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {isSelected ? <Check size={13} className="text-white" /> : <span className="text-slate-400">+</span>}
                            <span>{cls.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Additional Classes */}
                    <div className="pt-2.5 border-t border-slate-150">
                      <label className="text-[11px] font-bold text-slate-500 mb-1.5 block">
                        Additional Classes or Specific Courses (Optional):
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Playgroup, Nursery, FSC Pre-Medical, Entry Test..."
                        className="w-full px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:bg-white transition-all"
                        value={customClasses}
                        onChange={e => setCustomClasses(e.target.value)}
                      />
                    </div>

                    {errors.classes && <p className="text-[10px] font-bold text-red-500 mt-2">{errors.classes}</p>}
                  </div>
                </div>
              </div>

              {/* SECTION 3: LOCATION, TIMINGS, FEES & EXPERIENCE */}
              <div className="p-5 sm:p-6 bg-slate-50/60 rounded-3xl border border-slate-200/70 space-y-4">
                <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200/60">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    <MapPin size={16} />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wide">
                      3. Location, Available Timings & Fees
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">Parents will review these details before sending tuition inquiries</p>
                  </div>
                </div>

                <div className="space-y-4 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Location */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <MapPin size={13} className="text-sky-600" />
                        Residential Area / Location <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Gulberg, Lahore (or Online / Nearby 5 km)"
                        className={`w-full px-4 py-3 bg-white rounded-2xl border text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all ${
                          errors.location ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
                        }`}
                        value={form.location}
                        onChange={e => setForm({ ...form, location: e.target.value })}
                      />
                      {errors.location && <p className="text-[10px] font-bold text-red-500">{errors.location}</p>}
                    </div>

                    {/* Available Slots */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Clock size={13} className="text-indigo-600" />
                        Available Free Hours / Time Slots <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Mon - Fri 4:00 PM - 7:00 PM"
                        className={`w-full px-4 py-3 bg-white rounded-2xl border text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all ${
                          errors.availableSlots ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
                        }`}
                        value={form.availableSlots}
                        onChange={e => setForm({ ...form, availableSlots: e.target.value })}
                      />
                      {errors.availableSlots && <p className="text-[10px] font-bold text-red-500">{errors.availableSlots}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Expected Fees */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <DollarSign size={13} className="text-emerald-600" />
                        Expected Monthly Fees <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rs. 10,000 / month (negotiable)"
                        className={`w-full px-4 py-3 bg-white rounded-2xl border text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all ${
                          errors.fees ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
                        }`}
                        value={form.fees}
                        onChange={e => setForm({ ...form, fees: e.target.value })}
                      />
                      {errors.fees && <p className="text-[10px] font-bold text-red-500">{errors.fees}</p>}
                    </div>

                    {/* Experience & Qualification */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Award size={13} className="text-amber-600" />
                        Academic Qualification & Experience
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. M.Sc Mathematics, 4 Years Experience"
                        className="w-full px-4 py-3 bg-white rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all"
                        value={form.experience}
                        onChange={e => setForm({ ...form, experience: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Bio / Teaching Approach */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Teaching Approach & Introduction (Optional)
                    </label>
                    <textarea
                      rows="2"
                      placeholder="Briefly describe your coaching style, homework help methods, or test preparation approach..."
                      className="w-full px-4 py-3 bg-white rounded-2xl border border-slate-200 text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all resize-none"
                      value={form.bio}
                      onChange={e => setForm({ ...form, bio: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* TERMS AGREEMENT */}
              <div className="p-4 bg-sky-50/50 rounded-2xl border border-sky-100">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={e => setAgreed(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded text-sky-600 bg-white border-slate-300 focus:ring-sky-500"
                  />
                  <span className="text-xs text-slate-600 leading-relaxed font-medium">
                    I confirm that all provided details are authentic and accurate. I understand that my profile will be submitted to the School Principal for background review and will only appear in the Parent Tutor Pool once approved.
                  </span>
                </label>
                {errors.agreed && <p className="text-[10px] font-bold text-red-500 mt-1">{errors.agreed}</p>}
              </div>

              {/* SUBMIT BUTTON */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4.5 bg-gradient-to-r from-sky-600 via-indigo-600 to-blue-600 hover:from-sky-700 hover:via-indigo-700 hover:to-blue-700 text-white rounded-2xl font-black text-sm uppercase tracking-wider transition-all shadow-xl shadow-sky-600/20 flex items-center justify-center gap-3 disabled:opacity-50 active:scale-[0.99] cursor-pointer"
              >
                {isLoading ? (
                  <span>Submitting Application to Principal...</span>
                ) : (
                  <>
                    <span>Submit Application to Principal</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-150 text-center">
              <p className="text-xs text-slate-500 font-medium">
                Already registered and approved as a Tutor?{' '}
                <Link to="/" className="text-sky-600 font-bold hover:underline">
                  Sign In here
                </Link>
              </p>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-200/80 bg-white/60 py-6 text-center text-xs text-slate-500 font-medium">
        Online School Diary Management System • Home Tuition Network
      </footer>
    </div>
  );
};

export default TutorSignup;
