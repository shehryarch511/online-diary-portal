import React, { useState, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import AlertMessage from '../../components/AlertMessage';
import Footer from '../../components/Footer';
import { LogOut, Save, FileText, User } from 'lucide-react';

const StudentDashboard = () => {
  const { user, data, logout, updateStudent } = useContext(AuthContext);
  const navigate = useNavigate();
  const [activeTab, setActiveTabState] = useState(() => {
    try { return sessionStorage.getItem('diaryportal_tab_student') || 'diaries'; } catch { return 'diaries'; }
  });
  const setActiveTab = (next) => {
    setActiveTabState(next);
    try { sessionStorage.setItem('diaryportal_tab_student', next); } catch {}
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState(null);

  const [studentForm, setStudentForm] = useState({
    sname: user?.details?.sname || '',
    email: user?.details?.email || '',
    password: ''
  });

  const currentStudentId = user?.details?.sid || user?.details?.id;
  const studentClassId = user?.details?.cid;
  const currentStudentName = user?.details?.sname || user?.details?.name || user?.username;

  const studentClassName = useMemo(() => {
    if (!studentClassId && !user?.details?.class) return "";
    const matchedClass = (data?.classes || []).find(c => String(c.cid || c.id || c.Cid) === String(studentClassId));
    return matchedClass ? (matchedClass.cname || matchedClass.name) : (user?.details?.class || "");
  }, [data?.classes, studentClassId, user?.details]);
  
  const studentDiaries = useMemo(() => {
    if (!data?.diaries) return [];
    return data.diaries.filter(d => {
      // 1. If it's targeted to a single student:
      if (d.targetType === "student" || d.studentId || d.studentName) {
        const idMatches = currentStudentId && d.studentId && String(d.studentId) === String(currentStudentId);
        const nameMatches = currentStudentName && d.studentName && d.studentName.toLowerCase().trim() === currentStudentName.toLowerCase().trim();
        return idMatches || nameMatches;
      }
      
      // 2. If it's a whole class diary:
      if (studentClassId && String(d.class) === String(studentClassId)) return true;
      if (studentClassName) {
        const dClassLower = String(d.class || "").toLowerCase().trim();
        const sClassLower = studentClassName.toLowerCase().trim();
        if (dClassLower === sClassLower || dClassLower.includes(sClassLower) || sClassLower.includes(dClassLower)) {
          return true;
        }
      }
      return false;
    }).filter(d => {
      if (!searchQuery) return true;
      return (
        (d.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.subject || "").toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [data?.diaries, currentStudentId, currentStudentName, studentClassId, studentClassName, searchQuery]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    const payload = { ...studentForm, sid: user?.details?.sid || user?.details?.id };
    if (!payload.password) delete payload.password;
    
    const success = await updateStudent(payload);
    if (success) setToast({ message: 'Profile updated!', type: 'success' });
    else setToast({ message: 'Update failed', type: 'error' });
  };

  return (
    <div className="min-h-screen bg-campus-canvas font-sans flex flex-col">
      {/* HEADER */}
      <header className="glass-nav sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 sm:h-[68px] items-center gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
                <Icon name="book" size={20} className="text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                    DiaryPortal
                  </h1>
                  <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200/80 text-[10px] font-extrabold text-blue-700 uppercase tracking-wider">
                    Student
                  </span>
                </div>
              </div>
            </div>

            {/* Tab Switcher */}
            <div className="flex bg-slate-100/90 border border-slate-200/70 p-1 rounded-2xl gap-1">
              <button
                onClick={() => setActiveTab('diaries')}
                className={`px-4 py-2 rounded-xl font-bold text-xs transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                  activeTab === 'diaries'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText size={15} />
                Diaries
              </button>
              <button
                onClick={() => setActiveTab('profile')}
                className={`px-4 py-2 rounded-xl font-bold text-xs transition-all duration-200 flex items-center gap-2 cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User size={15} />
                Profile
              </button>
            </div>

            {/* Profile Pill & Logout */}
            <div className="flex items-center gap-2.5">
              <div className="hidden md:flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-2xl bg-slate-50 border border-slate-200/70">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-display font-bold text-xs flex items-center justify-center">
                  {(currentStudentName || 'S').charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-extrabold text-slate-800">{currentStudentName || 'Student'}</span>
              </div>
              <button
                onClick={() => { logout(); navigate('/'); }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 hover:border-rose-600 font-bold text-xs rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                <LogOut size={15} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full animate-page-in">
        {toast && <AlertMessage message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

        {/* DIARIES TAB */}
        {activeTab === 'diaries' && (
          <>
            {/* Student Welcome Hero Banner (Light Theme) */}
            <section className="relative overflow-hidden rounded-[32px] bg-mesh-student text-slate-900 p-7 sm:p-8 shadow-[0_14px_40px_-15px_rgba(37,99,235,0.12)] border border-blue-100/90 mb-8">
              <div className="absolute inset-0 bg-dot-grid-light opacity-70 pointer-events-none" />
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/90 border border-blue-100 text-blue-700 text-[10px] font-extrabold uppercase tracking-[0.2em] shadow-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {studentClassName ? `Enrolled • ${studentClassName}` : studentClassId ? `Class ${studentClassId}` : 'Student Portal'}
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
                    My Daily <span className="text-gradient">Diaries</span>
                  </h2>
                </div>

                {/* Integrated Light Search */}
                <div className="relative group w-full lg:max-w-md">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
                    <Icon name="search" size={18} />
                  </div>
                  <input
                    type="text"
                    placeholder="Search by subject or topic..."
                    className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-200/80 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-2xl outline-none transition-all font-semibold text-sm text-slate-800 placeholder:text-slate-400 shadow-xs"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* Diary Cards */}
            {studentDiaries.length === 0 ? (
              <div className="surface-elevated rounded-3xl p-16 text-center">
                <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <FileText size={36} className="text-slate-300" />
                </div>
                <h3 className="font-display text-2xl font-extrabold text-slate-900 mb-3">No Diaries Found</h3>
                <p className="text-slate-400 font-medium max-w-xs mx-auto">Once your teacher posts diary entries, they'll appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {studentDiaries.map(diary => (
                  <div key={diary.id} className="surface-elevated rounded-3xl p-6 relative overflow-hidden group">
                    {/* Accent Bar */}
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-blue-500 to-indigo-600 rounded-r-full" />
                    
                    {/* Header */}
                    <div className="flex flex-wrap justify-between items-start gap-2 mb-5 ml-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex px-4 py-1.5 bg-blue-50 text-blue-700 text-[10px] font-black uppercase tracking-wider rounded-xl">{diary.subject}</span>
                        {diary.targetType === "student" || diary.studentName ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-50 text-amber-700 text-[10px] font-black rounded-xl border border-amber-200">
                            👤 Personal Note for You
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-black rounded-xl border border-emerald-200">
                            🏫 Class Homework ({diary.class})
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold text-slate-400 bg-slate-50 px-3 py-1 rounded-lg">{new Date(diary.date).toLocaleDateString()}</span>
                    </div>
                    
                    {/* Content */}
                    <h3 className="text-lg font-black text-slate-900 mb-3 ml-3 leading-snug">{diary.description}</h3>
                    
                    {/* Teacher Note */}
                    {diary.teacherNote && (
                       <div className="mt-5 ml-3 p-4 bg-amber-50/80 border border-amber-100 rounded-2xl">
                          <p className="text-[10px] font-black text-amber-700 uppercase tracking-wider mb-1.5 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                            Teacher's Note
                          </p>
                          <p className="text-sm font-medium text-amber-900 leading-relaxed">{diary.teacherNote}</p>
                       </div>
                    )}
                    
                    {/* Footer */}
                    <div className="mt-6 ml-3 flex items-center gap-3 pt-5 border-t border-slate-100/80">
                       <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center text-white text-[10px] font-black">
                         {diary.teacher[0]}
                       </div>
                       <span className="text-sm font-bold text-slate-700">{diary.teacher}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* PROFILE TAB */}
        {activeTab === 'profile' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200/60 overflow-hidden">
              {/* Profile Header */}
              <div className="p-10 border-b border-slate-100 bg-gradient-to-br from-slate-50 to-blue-50/30 text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-600" />
                <div className="w-24 h-24 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-3xl flex items-center justify-center text-white text-4xl font-black mx-auto mb-5 shadow-xl shadow-blue-500/25 rotate-3 hover:rotate-0 transition-transform">
                  {user?.details?.sname?.charAt(0) || 'S'}
                </div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Student Profile</h2>
                <p className="text-slate-500 font-medium mt-2">Update your account settings</p>
              </div>
              
              {/* Profile Form */}
              <form onSubmit={handleProfileUpdate} className="p-8 sm:p-10 space-y-7">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 mb-2.5 flex items-center gap-2 block">
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                    Student Name
                  </label>
                  <input 
                    type="text" 
                    required 
                    className="w-full px-6 py-4 bg-slate-50/80 border-2 border-slate-200/80 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-400 focus:bg-white transition-all font-medium" 
                    value={studentForm.sname} 
                    onChange={e => setStudentForm({...studentForm, sname: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 mb-2.5 flex items-center gap-2 block">
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                    Email Address
                  </label>
                  <input 
                    type="email" 
                    required 
                    className="w-full px-6 py-4 bg-slate-50/80 border-2 border-slate-200/80 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-400 focus:bg-white transition-all font-medium" 
                    value={studentForm.email} 
                    onChange={e => setStudentForm({...studentForm, email: e.target.value})} 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 mb-2.5 flex items-center gap-2 block">
                    <span className="w-1.5 h-1.5 bg-gray-300 rounded-full" />
                    Change Password <span className="text-slate-300 font-medium text-xs normal-case">(optional)</span>
                  </label>
                  <input 
                    type="password" 
                    placeholder="Leave blank to keep current" 
                    className="w-full px-6 py-4 bg-slate-50/80 border-2 border-slate-200/80 rounded-2xl outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-400 focus:bg-white transition-all font-medium placeholder:text-slate-300" 
                    value={studentForm.password} 
                    onChange={e => setStudentForm({...studentForm, password: e.target.value})} 
                  />
                </div>
                <button 
                  type="submit" 
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-blue-500/25 transition-all active:scale-[0.98] flex items-center justify-center gap-3 text-sm uppercase tracking-wider mt-4"
                >
                  <Save size={20} />
                  UPDATE MY PROFILE
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default StudentDashboard;
