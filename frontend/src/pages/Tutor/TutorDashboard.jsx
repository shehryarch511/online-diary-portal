import React, { useState, useContext, useMemo, useEffect } from 'react';
import { BookOpen, Search, CheckCircle, User, Award, LogOut, ShieldCheck, MessageSquare, AlertTriangle, RefreshCw, Clock, MapPin, DollarSign, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import Icon from '../../components/Icon';
import AlertMessage from '../../components/AlertMessage';
import Footer from '../../components/Footer';
import VoicePlayer from '../../components/VoicePlayer';

const API_URL = "http://localhost:5294/api";

const TutorDashboard = () => {
  const { user, data, logout, fetchDashboardData, replyTutorInquiry } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeTab, setActiveTabState] = useState(() => {
    try {
      const saved = sessionStorage.getItem('diaryportal_tab_tutor') || 'inquiries';
      return saved === 'complaints' ? 'homework' : saved;
    } catch {
      return 'inquiries';
    }
  });
  const setActiveTab = (next) => {
    setActiveTabState(next);
    try { sessionStorage.setItem('diaryportal_tab_tutor', next); } catch {}
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [completedDiaries, setCompletedDiaries] = useState({});
  const [toast, setToast] = useState(null);
  const [liveTutorDetails, setLiveTutorDetails] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [replyTexts, setReplyTexts] = useState({});
  const [filterMySubjectOnly, setFilterMySubjectOnly] = useState(false);

  const tutorDetails = liveTutorDetails || user?.details;

  // On mount: fetch fresh tutor record from DB so we get updated sid/parentId
  const refreshTutorRecord = async () => {
    const tutorId = user?.details?.id || user?.details?.Id;
    if (!tutorId) return;
    try {
      setIsRefreshing(true);
      const res = await fetch(`${API_URL}/Tutor`);
      if (res.ok) {
        const allTutors = await res.json();
        const myRecord = allTutors.find(t => String(t.id) === String(tutorId));
        if (myRecord) setLiveTutorDetails(myRecord);
      }
      await fetchDashboardData();
    } catch (e) {
      console.warn("Could not refresh tutor record", e);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    refreshTutorRecord();
  }, []);

  // The tutor is assigned to a specific student via sid (set when parent selects them)
  const assignedSid = tutorDetails?.sid || tutorDetails?.Sid;
  const assignedParentId = tutorDetails?.parentId || tutorDetails?.ParentId;
  const students = data?.students || [];
  const parents = data?.parents || [];
  const classes = data?.classes || [];
  const diaries = data?.diaries || [];
  const examResults = data?.examResults || [];
  const complaints = data?.complaints || [];

  // Find the parent who selected this tutor first
  const assignedParent = useMemo(() => {
    if (!assignedParentId) return null;
    return parents.find(
      p => String(p.pid) === String(assignedParentId) || String(p.id) === String(assignedParentId)
    ) || null;
  }, [parents, assignedParentId]);

  const [selectedStudentIdForTutor, setSelectedStudentIdForTutor] = useState(null);

  // Resolve ALL students assigned to this tutor (supports comma-separated studentIds or single sid)
  const assignedStudents = useMemo(() => {
    const rawIds = tutorDetails?.studentIds || tutorDetails?.StudentIds || '';
    const idList = rawIds
      ? rawIds.split(',').map(x => x.trim()).filter(Boolean)
      : (assignedSid ? [String(assignedSid)] : []);

    if (idList.length > 0) {
      const matched = students.filter(s => idList.includes(String(s.sid ?? s.id)));
      if (matched.length > 0) return matched;
    }
    if (assignedParent?.sid) {
      const match = students.find(
        s => String(s.sid) === String(assignedParent.sid) || String(s.id) === String(assignedParent.sid)
      );
      if (match) return [match];
    }
    if (assignedParentId) {
      const match = students.find(
        s => String(s.pid) === String(assignedParentId) || String(s.Pid) === String(assignedParentId)
      );
      if (match) return [match];
    }
    return [];
  }, [students, tutorDetails, assignedSid, assignedParent, assignedParentId]);

  const assignedStudent = useMemo(() => {
    if (assignedStudents.length === 0) return null;
    if (selectedStudentIdForTutor) {
      const found = assignedStudents.find(s => String(s.sid ?? s.id) === String(selectedStudentIdForTutor));
      if (found) return found;
    }
    return assignedStudents[0];
  }, [assignedStudents, selectedStudentIdForTutor]);

  const parentName = assignedParent?.pname || assignedParent?.name || 'A Parent';
  const parentPhone = assignedParent?.phoneno || assignedParent?.phone || null;
  const parentEmail = assignedParent?.email || null;

  const studentName = assignedStudent?.sname || assignedStudent?.name || 'Student';

  // Get the class name for this student
  const studentClass = useMemo(() => {
    if (!assignedStudent) return null;
    const classObj = classes.find(
      c => String(c.cid) === String(assignedStudent.cid) || String(c.id) === String(assignedStudent.cid) || c.name === assignedStudent.class || c.cname === assignedStudent.class
    );
    if (!classObj) return assignedStudent.class || null;
    if (classObj.section) return `${classObj.cname || classObj.name} (${classObj.section})`;
    return classObj.cname || classObj.name;
  }, [assignedStudent, classes]);

  const tutorSubject = tutorDetails?.subject || tutorDetails?.Subject || 'All Subjects';
  const isSubjectSpecific = tutorSubject !== 'All Subjects';

  const getDiarySubject = (d) => d?.subject || d?.Subject || d?.subjectName || d?.SubjectName || 'General Subject';
  const getDiaryClass = (d) => d?.class || d?.Class || d?.className || d?.ClassName || '';
  const getDiaryDesc = (d) => d?.description || d?.Description || '';
  const getDiaryDate = (d) => d?.date || d?.Date || 'Today';
  const getDiaryTeacher = (d) => d?.teacher || d?.Teacher || d?.teacherName || 'Subject Teacher';
  const getDiaryTeacherNote = (d) => d?.teacherNote || d?.TeacherNote || d?.note || d?.Note || '';
  const getDiaryType = (d) => d?.type || d?.Type || 'Homework';

  // Strict privacy filter: Tutors see ONLY Homework and study-related notes.
  // Child complaints, behavior/discipline remarks, and non-study personal notes are visible ONLY to Parents.
  const isStudyRelevantForTutor = (d) => {
    const rawType = getDiaryType(d).toLowerCase().trim();
    const combinedText = `${getDiaryDesc(d)} ${getDiaryTeacherNote(d)}`.toLowerCase();

    // 1. Always block explicit complaints / personal / conduct / fee entries
    const blockedTypeTerms = ['complaint', 'personal', 'behavior', 'behaviour', 'discipline', 'conduct', 'fee', 'incident', 'warning'];
    if (blockedTypeTerms.some(term => rawType.includes(term))) {
      return false;
    }

    // 2. Always allow explicit Homework / Test Prep / Study Note entries
    const allowedStudyTypes = ['homework', 'test preparation', 'study note', 'academic note', 'classwork'];
    if (allowedStudyTypes.includes(rawType)) {
      return true;
    }

    // 3. For generic "Note" / "Announcement": block complaint/non-study language and allow only study-related notes
    const complaintKeywords = [
      'complaint', 'shikayat', 'misbehav', 'fight', 'larai', 'discipline', 'conduct',
      'punish', 'warning', 'disrespect', 'bully', 'suspend', 'late to school', 'absent',
      'uniform', 'fee', 'fees', 'voucher', 'rude', 'cheating', 'mobile phone',
      'principal office', 'call parent', 'bad behavior', 'bad behaviour', 'parent meeting'
    ];
    if (complaintKeywords.some(k => combinedText.includes(k))) {
      return false;
    }

    const studyKeywords = [
      'homework', 'study', 'test', 'exam', 'quiz', 'chapter', 'page', 'exercise', 'ex ',
      'revise', 'revision', 'learn', 'memorize', 'practice', 'practise', 'book', 'notebook',
      'copy', 'syllabus', 'question', 'answer', 'assignment', 'project', 'reading', 'writing',
      'dictation', 'formula', 'worksheet', 'diagram', 'prepare', 'classwork', 'lesson', 'topic',
      'weak in', 'focus on', 'geometry', 'solve', 'math', 'science', 'english', 'urdu',
      'physics', 'chemistry', 'biology', 'computer', 'islamiyat', 'spelling', 'table', 'essay'
    ];
    return studyKeywords.some(k => combinedText.includes(k));
  };

  const studentHomework = useMemo(() => {
    if (!assignedStudent) return [];

    const classObj = classes.find(
      c => String(c.cid) === String(assignedStudent.cid) || String(c.id) === String(assignedStudent.cid) || c.name === assignedStudent.class || c.cname === assignedStudent.class
    );

    const validClassStrings = new Set();
    if (assignedStudent.class) validClassStrings.add(String(assignedStudent.class).toLowerCase().trim());
    if (classObj) {
      if (classObj.cname) validClassStrings.add(String(classObj.cname).toLowerCase().trim());
      if (classObj.name) validClassStrings.add(String(classObj.name).toLowerCase().trim());
      if (classObj.section) {
        validClassStrings.add(`${classObj.cname || classObj.name} (${classObj.section})`.toLowerCase().trim());
        validClassStrings.add(`${classObj.cname || classObj.name} - ${classObj.section}`.toLowerCase().trim());
        validClassStrings.add(`${classObj.cname || classObj.name}-${classObj.section}`.toLowerCase().trim());
        validClassStrings.add(`${classObj.cname || classObj.name} ${classObj.section}`.toLowerCase().trim());
      }
    }

    const currentSid = assignedStudent.sid || assignedStudent.id;
    const currentName = (assignedStudent.sname || assignedStudent.name || '').toLowerCase().trim();
    const normalize = (str) => String(str || "").toLowerCase().replace(/[^a-z0-9]/g, "");

    return diaries.filter(d => {
      // 0. Privacy & Study Relevance Gate — only Homework & study-related notes
      if (!isStudyRelevantForTutor(d)) return false;

      const dClass = getDiaryClass(d);
      const dSubject = getDiarySubject(d);
      const dDesc = getDiaryDesc(d);

      // 1. Single student diary match
      const isTargetStudent = d.targetType === 'student' || d.studentId || d.studentName;
      let matchTarget = false;
      if (isTargetStudent) {
        const idMatches = currentSid && d.studentId && String(d.studentId) === String(currentSid);
        const nameMatches = currentName && d.studentName && d.studentName.toLowerCase().trim() === currentName;
        matchTarget = idMatches || nameMatches;
      } else {
        // 2. Whole class diary match
        if (!dClass || dClass.toLowerCase() === 'all') {
          matchTarget = true;
        } else {
          const normDClass = normalize(dClass);
          for (const cls of validClassStrings) {
            const normCls = normalize(cls);
            if (normDClass === normCls || normDClass.includes(normCls) || normCls.includes(normDClass)) {
              matchTarget = true;
              break;
            }
          }
        }
      }

      if (!matchTarget) return false;

      // 3. Subject filter if tutor enabled "Only My Subject"
      if (filterMySubjectOnly && isSubjectSpecific) {
        const matchSubject = dSubject.toLowerCase().includes(tutorSubject.toLowerCase()) || tutorSubject.toLowerCase().includes(dSubject.toLowerCase());
        if (!matchSubject) return false;
      }

      // 4. Search query filter
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!dSubject.toLowerCase().includes(q) && !dDesc.toLowerCase().includes(q)) return false;
      }

      return true;
    });
  }, [diaries, assignedStudent, classes, searchQuery, tutorSubject, isSubjectSpecific, filterMySubjectOnly]);

  const studentResults = useMemo(() => {
    if (!assignedStudent) return [];
    const name = assignedStudent.sname || assignedStudent.name || '';
    return examResults.filter(r => (r.studentName || '').toLowerCase().includes(name.toLowerCase()));
  }, [examResults, assignedStudent]);

  const toggleTuitionCompletion = (id) => {
    setCompletedDiaries(prev => {
      const next = { ...prev, [id]: !prev[id] };
      if (next[id]) setToast({ message: 'Homework marked as reviewed & practiced in home tuition!', type: 'success' });
      return next;
    });
  };

  const tutorName = tutorDetails?.name || tutorDetails?.Name || 'Home Tuition Tutor';

  const tutorStatus = tutorDetails?.status || tutorDetails?.Status || 'Approved';
  const isPending = String(tutorStatus).trim().toLowerCase() === 'pending';
  const isSuspended = String(tutorStatus).trim().toLowerCase() === 'suspended';

  const currentTutorId = tutorDetails?.id || tutorDetails?.Id || user?.details?.id;
  const currentTutorEmail = (tutorDetails?.email || user?.email || '').toLowerCase().trim();
  const currentTutorName = (tutorDetails?.name || user?.username || '').toLowerCase().trim();

  // Inquiries sent by parents to this tutor
  const myInquiries = useMemo(() => {
    if (!data?.tutorInquiries) return [];
    return data.tutorInquiries.filter(inq => {
      const idMatch = currentTutorId && String(inq.tutorId) === String(currentTutorId);
      const emailMatch = currentTutorEmail && inq.parentEmail && inq.parentEmail.toLowerCase().trim() === currentTutorEmail;
      const nameMatch = currentTutorName && inq.tutorName && inq.tutorName.toLowerCase().trim() === currentTutorName;
      return idMatch || emailMatch || nameMatch;
    });
  }, [data?.tutorInquiries, currentTutorId, currentTutorEmail, currentTutorName]);

  const pendingInquiriesCount = myInquiries.filter(i => i.status !== 'Replied' && !i.reply).length;

  const handleSendReply = async (inquiryId) => {
    const reply = replyTexts[inquiryId];
    if (!reply || !reply.trim()) {
      setToast({ message: 'Please write your reply message.', type: 'error' });
      return;
    }
    await replyTutorInquiry(inquiryId, reply);
    setToast({ message: 'Reply sent to Parent successfully!', type: 'success' });
    setReplyTexts(prev => ({ ...prev, [inquiryId]: '' }));
  };

  const navTabs = [
    { id: 'inquiries', label: 'Parent Inquiries & Chat', count: pendingInquiriesCount, icon: 'message' },
    { id: 'homework', label: 'Homework & Study Notes', icon: 'book' },
    { id: 'results', label: 'Exam Results', icon: 'activity' },
    { id: 'profile', label: 'My Tutor Profile', icon: 'user' }
  ];

  return (
    <div className="min-h-screen bg-campus-canvas text-slate-900 font-sans flex flex-col">
      {toast && <AlertMessage message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* HEADER NAVBAR */}
      <header className="w-full glass-nav sticky top-0 z-[100]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/25">
              <BookOpen size={20} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-extrabold tracking-tight leading-none text-slate-900">
                  DiaryPortal
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[10px] font-extrabold text-sky-700 uppercase tracking-wider">
                  Tutor Hub
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-2xl bg-slate-50/90 border border-slate-200/70">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white font-display font-bold text-xs flex items-center justify-center shadow-sm">
                {(tutorName || 'T').charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-extrabold text-slate-900 leading-none">{tutorName}</p>
                <p className="text-[10px] font-semibold text-sky-600 mt-0.5 leading-none">{tutorSubject}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => { logout(); navigate('/'); }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 hover:border-rose-600 text-xs font-bold transition-all cursor-pointer"
              title="Logout"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Clean Single-Row Light Pill Rail */}
        <nav className="w-full py-2.5 px-4 sm:px-6 lg:px-8 border-t border-slate-100/90 bg-white/75">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {navTabs.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative px-3.5 py-2 rounded-xl flex items-center gap-2 text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-sky-500/25'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/90'
                    }`}
                  >
                    <Icon name={tab.icon} size={14} />
                    <span>{tab.label}</span>
                    {tab.count > 0 && (
                      <span className={`px-1.5 py-0.5 text-[10px] font-extrabold rounded-full leading-none ${
                        isSelected ? 'bg-white/25 text-white' : 'bg-amber-500 text-white'
                      }`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-8 flex-grow w-full animate-page-in">

        {/* TOP STATUS BANNER */}
        {isSuspended ? (
          <div className="bg-rose-50 border border-rose-200 rounded-[28px] p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 bg-rose-100 border border-rose-200 rounded-2xl flex items-center justify-center text-rose-600 shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-extrabold uppercase tracking-wider rounded-md border border-rose-200">
                    Account Suspended
                  </span>
                  <span className="text-[11px] text-rose-600 font-bold">Action by Principal</span>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  Your tutor account has been suspended by the Principal. Your profile is hidden from parents until the Principal approves it again.
                </p>
              </div>
            </div>
            <button
              onClick={refreshTutorRecord}
              disabled={isRefreshing}
              className="px-4 py-2 bg-white hover:bg-rose-100 text-rose-900 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 border border-rose-200 shadow-xs cursor-pointer"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              Check Status
            </button>
          </div>
        ) : isPending ? (
          <div className="bg-amber-50 border border-amber-200 rounded-[28px] p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 bg-amber-100 border border-amber-200 rounded-2xl flex items-center justify-center text-amber-600 shrink-0">
                <Clock size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-extrabold uppercase tracking-wider rounded-md border border-amber-200">
                    Application Pending Review
                  </span>
                  <span className="text-[11px] text-slate-500 font-bold">Waiting for Principal</span>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  Your home tutor profile is under review by the Principal.
                </p>
                <div className="flex flex-wrap gap-4 text-xs text-amber-900/80 font-semibold mt-1">
                  <span>📍 Area: <strong>{tutorDetails?.location || 'Not set'}</strong></span>
                  <span>⏰ Slots: <strong>{tutorDetails?.availableSlots || 'Not set'}</strong></span>
                  <span>💰 Fees: <strong>{tutorDetails?.fees || 'Not set'}</strong></span>
                </div>
              </div>
            </div>
            <button
              onClick={refreshTutorRecord}
              disabled={isRefreshing}
              className="px-4 py-2 bg-white hover:bg-amber-100 text-amber-900 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 border border-amber-200 shadow-xs cursor-pointer"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              Check Approval Status
            </button>
          </div>
        ) : assignedStudent ? (
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-[28px] p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 bg-emerald-100 border border-emerald-200 rounded-2xl flex items-center justify-center text-emerald-600 shrink-0">
                  <CheckCircle size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider rounded-md border border-emerald-200">
                      Active Assignment · {assignedStudents.length} {assignedStudents.length > 1 ? 'Students' : 'Student'}
                    </span>
                    <span className="text-[11px] text-slate-500 font-bold">Selected by Parent</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">
                    Parent <span className="text-emerald-700 underline font-extrabold">{parentName}</span> has assigned you as home tutor for{' '}
                    <span className="text-sky-700 font-extrabold">
                      {assignedStudents.map(s => s.sname || s.name).join(', ')}
                    </span>.
                  </p>
                </div>
              </div>
              <button
                onClick={refreshTutorRecord}
                disabled={isRefreshing}
                className="px-4 py-2 bg-white hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 border border-emerald-200 shadow-xs cursor-pointer"
              >
                <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
                Sync Status
              </button>
            </div>

            {assignedStudents.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-emerald-200/70">
                <span className="text-[11px] font-extrabold text-emerald-800 uppercase tracking-wider">Switch Student:</span>
                {assignedStudents.map(st => {
                  const sId = String(st.sid ?? st.id);
                  const isAct = String(assignedStudent?.sid ?? assignedStudent?.id) === sId;
                  const cObj = classes.find(c => String(c.cid) === String(st.cid) || String(c.id) === String(st.cid));
                  const cLabel = cObj ? (cObj.section ? `${cObj.cname || cObj.name} (${cObj.section})` : (cObj.cname || cObj.name)) : (st.class || '');
                  return (
                    <button
                      key={sId}
                      type="button"
                      onClick={() => setSelectedStudentIdForTutor(sId)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                        isAct
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-white text-slate-700 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      👤 {st.sname || st.name}{cLabel ? ` (${cLabel})` : ''}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-sky-50/80 border border-sky-200 rounded-[28px] p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 bg-sky-100 border border-sky-200 rounded-2xl flex items-center justify-center text-sky-600 shrink-0">
                <ShieldCheck size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-sky-100 text-sky-800 text-[10px] font-extrabold uppercase tracking-wider rounded-md border border-sky-200">
                    ✓ Approved in Public Pool
                  </span>
                  <span className="text-[11px] text-slate-500 font-bold">Visible to All Parents</span>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  Your profile is active in the Parent Tutor Pool.
                </p>
              </div>
            </div>
            <button
              onClick={refreshTutorRecord}
              disabled={isRefreshing}
              className="px-4 py-2 bg-white hover:bg-sky-100 text-sky-800 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all flex items-center gap-2 shrink-0 border border-sky-200 shadow-xs cursor-pointer"
            >
              <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
              Sync Status
            </button>
          </div>
        )}

        {/* HERO SECTION (LIGHT THEME) */}
        <div className="bg-mesh-tutor border border-sky-100 rounded-[32px] p-7 sm:p-9 shadow-[0_14px_40px_-15px_rgba(2,132,199,0.12)] relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="absolute inset-0 bg-dot-grid-light opacity-70 pointer-events-none" />
          <div className="space-y-3 relative z-10">
            <div className="flex flex-wrap gap-2">
              <div className="px-3 py-1 bg-white/90 border border-sky-200 rounded-full text-[10px] font-extrabold text-sky-700 uppercase tracking-widest inline-flex items-center gap-1.5 shadow-xs">
                <ShieldCheck size={13} /> {isSuspended ? 'Suspended' : assignedStudent ? 'Student Assigned' : 'In Tutor Pool'}
              </div>
              <div className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest inline-flex items-center gap-1.5 border ${
                isSubjectSpecific
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}>
                📚 {tutorSubject}
              </div>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Welcome, <span className="text-gradient">{tutorName}</span>
            </h2>
            <p className="text-slate-600 text-sm max-w-xl font-medium">
              {assignedStudent ? (
                <>Coaching <span className="text-sky-700 font-bold">{studentName}</span> ({studentClass || 'Class'}) • Parent: <span className="text-emerald-700 font-bold">{parentName}</span></>
              ) : (
                <>Review parent inquiries regarding your teaching area, available slots, and monthly fees.</>
              )}
            </p>
          </div>

          {/* Student & Parent Info Card or Quick Profile Card */}
          {assignedStudent ? (
            <div className="w-full md:w-88 bg-white/95 p-5 rounded-3xl border border-slate-200/90 relative z-10 space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-extrabold text-sky-600 uppercase tracking-widest">Assigned Child &amp; Parent</p>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-extrabold uppercase rounded-lg border border-emerald-200">
                  Active Assignment
                </span>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-tr from-sky-500 to-blue-600 rounded-2xl flex items-center justify-center font-black text-white text-2xl shadow-md shrink-0">
                  {(studentName)[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h4 className="font-extrabold text-slate-900 text-lg leading-tight truncate">{studentName}</h4>
                  <p className="text-xs text-sky-600 font-bold mt-0.5">{studentClass || 'Assigned Class'}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-bold text-[10px] uppercase">Selected By Parent:</span>
                  <span className="text-emerald-700 font-extrabold">{parentName}</span>
                </div>
                {parentPhone && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-semibold text-[10px] uppercase">Parent Contact:</span>
                    <span className="text-slate-800 font-bold">{parentPhone}</span>
                  </div>
                )}
                {parentEmail && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-semibold text-[10px] uppercase">Parent Email:</span>
                    <span className="text-slate-800 font-bold truncate max-w-[150px]">{parentEmail}</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="w-full md:w-88 bg-white/95 p-5 rounded-3xl border border-slate-200/90 relative z-10 space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-extrabold text-sky-600 uppercase tracking-widest">Tutor Profile</p>
                <span className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold uppercase border ${isPending ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                  {isPending ? 'Pending' : 'Approved'}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Location</span>
                  <span className="font-bold text-slate-800 capitalize text-right">{tutorDetails?.location || 'Not specified'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Timings</span>
                  <span className="font-bold text-slate-800 text-right">{tutorDetails?.availableSlots || 'Flexible'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Monthly Fee</span>
                  <span className="font-bold text-emerald-700 text-right">{tutorDetails?.fees || 'Negotiable'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Experience</span>
                  <span className="font-bold text-slate-800 text-right">{tutorDetails?.experience || 'Experienced'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* TAB CONTENT: PARENT INQUIRIES */}
        {activeTab === 'inquiries' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <h3 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
                <MessageSquare className="text-sky-600" size={24} />
                Parent Inquiries &amp; Discussions
              </h3>
              <span className="px-4 py-2 bg-sky-50 text-sky-700 rounded-2xl text-xs font-extrabold uppercase border border-sky-200">
                {myInquiries.length} Inquiries Received
              </span>
            </div>

            {myInquiries.length > 0 ? (
              <div className="space-y-6">
                {myInquiries.map((inq) => {
                  const hasReplied = inq.status === 'Replied' || inq.reply;
                  return (
                    <div key={inq.id} className="surface-elevated rounded-[30px] p-7 space-y-6">
                      {/* Inquiry Header */}
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white font-black text-xl shadow-md">
                            {(inq.parentName || 'P')[0].toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-lg font-extrabold text-slate-900">{inq.parentName || 'Parent'}</h4>
                              <span className="text-xs text-slate-500 font-bold">• For Student: <span className="text-sky-700 font-bold">{inq.studentName || 'Student'}</span></span>
                            </div>
                            <div className="flex flex-wrap gap-4 text-xs text-slate-500 mt-0.5 font-medium">
                              {inq.parentPhone && <span>📞 {inq.parentPhone}</span>}
                              {inq.parentEmail && <span>✉️ {inq.parentEmail}</span>}
                              <span>📅 Date: {inq.date || 'Recent'}</span>
                            </div>
                          </div>
                        </div>

                        <div>
                          {hasReplied ? (
                            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-extrabold uppercase flex items-center gap-1.5">
                              <CheckCircle size={14} /> Replied
                            </span>
                          ) : (
                            <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-xs font-extrabold uppercase flex items-center gap-1.5">
                              <Clock size={14} /> Reply Pending
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Questions Raised By Parent */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                          <div className="flex items-center gap-1.5 text-sky-600 text-[10px] font-extrabold uppercase tracking-wider">
                            <MapPin size={13} /> Location / Area Inquiry
                          </div>
                          <p className="text-sm font-bold text-slate-800">{inq.locationQuery || 'Location details requested'}</p>
                        </div>

                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                          <div className="flex items-center gap-1.5 text-indigo-600 text-[10px] font-extrabold uppercase tracking-wider">
                            <Clock size={13} /> Free Slots &amp; Time Inquiry
                          </div>
                          <p className="text-sm font-bold text-slate-800">{inq.slotsQuery || 'Time availability requested'}</p>
                        </div>

                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                          <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-extrabold uppercase tracking-wider">
                            <DollarSign size={13} /> Fees Offer / Budget
                          </div>
                          <p className="text-sm font-extrabold text-emerald-700">{inq.feesOffer || 'Negotiable'}</p>
                        </div>
                      </div>

                      {inq.message && (
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/70 text-xs text-slate-700">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 block mb-1">Parent's Message</span>
                          {inq.message}
                        </div>
                      )}

                      {/* Reply Area */}
                      {hasReplied && (
                        <div className="p-5 bg-emerald-50/80 rounded-2xl border border-emerald-200 space-y-1">
                          <span className="text-[10px] font-extrabold uppercase text-emerald-700 flex items-center gap-1.5">
                            <CheckCircle size={13} /> Your Sent Reply
                          </span>
                          <p className="text-sm font-bold text-emerald-950 italic">&quot;{inq.reply}&quot;</p>
                        </div>
                      )}

                      {/* Reply Form */}
                      <div className="pt-2">
                        <label className="text-xs font-bold text-slate-600 mb-2 block">
                          {hasReplied ? "Send Another Message to Parent:" : "Write Reply to Parent:"}
                        </label>
                        <div className="flex flex-col sm:flex-row gap-3">
                          <textarea
                            rows="2"
                            placeholder="Write your reply regarding location, slots, and fees..."
                            className="flex-grow px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-sky-500 transition-all resize-none"
                            value={replyTexts[inq.id] || ''}
                            onChange={(e) => setReplyTexts({ ...replyTexts, [inq.id]: e.target.value })}
                          />
                          <button
                            type="button"
                            onClick={() => handleSendReply(inq.id)}
                            className="px-6 py-3.5 bg-gradient-to-r from-sky-500 to-indigo-600 text-white rounded-2xl font-extrabold text-xs uppercase tracking-wider hover:opacity-95 transition-all shadow-md shadow-sky-500/20 shrink-0 flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Send size={14} /> Send Reply
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200">
                <MessageSquare size={44} className="mx-auto text-slate-300 mb-3" />
                <h4 className="font-display text-lg font-extrabold text-slate-800">No Parent Inquiries Yet</h4>
              </div>
            )}
          </div>
        )}

        {/* TAB CONTENT: HOMEWORK */}
        {activeTab === 'homework' && (
          <div className="space-y-6">
            {!assignedStudent ? (
              <div className="py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200">
                <BookOpen size={44} className="mx-auto text-slate-300 mb-3" />
                <h4 className="font-display text-lg font-extrabold text-slate-800">No Student Assigned Yet</h4>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Homework &amp; Study Notes</h3>
                    <p className="text-xs text-slate-500 font-semibold">Student: <span className="text-sky-700 font-bold">{studentName}</span> ({studentClass})</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    {isSubjectSpecific && (
                      <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setFilterMySubjectOnly(false)}
                          className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                            !filterMySubjectOnly ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          All Homework
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilterMySubjectOnly(true)}
                          className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                            filterMySubjectOnly ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tutorSubject} Only
                        </button>
                      </div>
                    )}

                    <div className="relative w-full sm:w-64">
                      <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Filter by keyword..."
                        className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-4 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-sky-500 transition-all shadow-xs"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {studentHomework.map((diary) => {
                const isDone = completedDiaries[diary.id];
                const subjectName = getDiarySubject(diary);
                const desc = getDiaryDesc(diary);
                const date = getDiaryDate(diary);
                const teacher = getDiaryTeacher(diary);
                const teacherNote = getDiaryTeacherNote(diary);
                const type = getDiaryType(diary);

                const subjectStyleMap = {
                  'mathematics': { bg: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)', badgeBg: '#eff6ff', badgeText: '#1d4ed8', emoji: '➕' },
                  'math':        { bg: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)', badgeBg: '#eff6ff', badgeText: '#1d4ed8', emoji: '➕' },
                  'english':     { bg: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)', badgeBg: '#ecfdf5', badgeText: '#047857', emoji: '🔤' },
                  'science':     { bg: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)', badgeBg: '#f5f3ff', badgeText: '#6d28d9', emoji: '🔬' },
                  'urdu':        { bg: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)', badgeBg: '#fff7ed', badgeText: '#c2410c', emoji: '🖊️' },
                  'physics':     { bg: 'linear-gradient(135deg, #d97706 0%, #b45309 100%)', badgeBg: '#fffbeb', badgeText: '#b45309', emoji: '⚡' },
                  'chemistry':   { bg: 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)', badgeBg: '#fff1f2', badgeText: '#be123c', emoji: '🧪' },
                  'biology':     { bg: 'linear-gradient(135deg, #65a30d 0%, #4d7c0f 100%)', badgeBg: '#f7fee7', badgeText: '#4d7c0f', emoji: '🌿' },
                  'computer':    { bg: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', badgeBg: '#f0f9ff', badgeText: '#0369a1', emoji: '💻' },
                  'islamic':     { bg: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)', badgeBg: '#f0fdfa', badgeText: '#0f766e', emoji: '🕌' },
                  'social':      { bg: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)', badgeBg: '#eef2ff', badgeText: '#4338ca', emoji: '🌍' },
                };

                const key = subjectName.toLowerCase().split(' ')[0];
                const style = subjectStyleMap[key] || { bg: 'linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)', badgeBg: '#eef2ff', badgeText: '#4338ca', emoji: '📚' };

                return (
                  <div key={diary.id || Math.random()} className={`rounded-[28px] overflow-hidden border ${isDone ? 'border-emerald-400' : 'border-slate-200/90'} bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col`}>

                    {/* SUBJECT BANNER */}
                    <div style={{ background: style.bg }} className="px-6 py-4 flex items-center justify-between text-white">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl p-2 bg-white/15 rounded-xl backdrop-blur-md">{style.emoji}</span>
                        <div>
                          <p className="text-[9px] font-extrabold text-white/80 uppercase tracking-[0.2em]">Subject</p>
                          <h4 className="font-display text-lg font-extrabold text-white leading-tight tracking-tight">
                            {subjectName}
                          </h4>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-extrabold text-white/80 uppercase tracking-widest">Date</p>
                        <p className="text-xs font-extrabold text-white">{date}</p>
                      </div>
                    </div>

                    {/* CARD BODY (LIGHT) */}
                    <div className={`bg-white p-6 flex flex-col gap-4 flex-grow ${isDone ? 'bg-emerald-50/40' : ''}`}>

                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <span style={{ backgroundColor: style.badgeBg, color: style.badgeText }} className="px-3 py-1 rounded-xl text-xs font-extrabold uppercase tracking-wider">
                          {subjectName}
                        </span>
                        <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-xl text-[10px] font-extrabold uppercase tracking-wider">
                          {type}
                        </span>
                      </div>

                      <p className="text-sm font-bold text-slate-800 leading-relaxed">
                        {desc}
                      </p>

                      {teacherNote && (
                        <div className="p-4 bg-sky-50/70 rounded-2xl border border-sky-100">
                          <p className="text-[9px] font-extrabold uppercase tracking-widest mb-1 text-sky-700">
                            📌 Teacher Instructions
                          </p>
                          <p className="text-xs text-slate-700 italic font-medium leading-relaxed">
                            &quot;{teacherNote}&quot;
                          </p>
                        </div>
                      )}

                      {diary.voiceNote && (
                        <VoicePlayer
                          audioUrl={diary.voiceNote}
                          speaker={teacher}
                          title="Teacher's Voice Note"
                        />
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                          <User size={13} className="text-sky-600" />
                          <span>Teacher: <span className="text-slate-800">{teacher}</span></span>
                        </div>
                      </div>

                      <button
                        onClick={() => toggleTuitionCompletion(diary.id)}
                        className={`mt-auto w-full py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          isDone
                            ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                            : 'bg-slate-100 hover:bg-sky-600 text-slate-700 hover:text-white border border-slate-200 hover:border-sky-600'
                        }`}
                      >
                        <CheckCircle size={15} />
                        {isDone ? '✓ Tuition Practice Done' : 'Mark Practice Completed'}
                      </button>
                    </div>
                  </div>
                );
              })}

              {studentHomework.length === 0 && (
                <div className="col-span-full py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200">
                  <BookOpen size={44} className="mx-auto text-slate-300 mb-3" />
                  <h4 className="font-display text-lg font-extrabold text-slate-800">No Homework Entries Found</h4>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    )}

        {/* TAB CONTENT: EXAM RESULTS */}
        {activeTab === 'results' && (
          <div className="space-y-6">
            <div>
              <h3 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">Quiz &amp; Exam Marksheets</h3>
              <p className="text-xs text-slate-500 font-semibold">Student: <span className="text-sky-700 font-bold">{studentName}</span></p>
            </div>

            {!assignedStudent ? (
              <div className="py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200">
                <Award size={44} className="mx-auto text-slate-300 mb-3" />
                <h4 className="font-display text-lg font-extrabold text-slate-800">No Student Assigned Yet</h4>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {studentResults.map((res) => (
                  <div key={res.id} className="surface-elevated rounded-[28px] p-7 space-y-5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-xl text-[10px] font-extrabold uppercase tracking-widest">{res.subject}</span>
                        <h4 className="font-display text-xl font-extrabold text-slate-900 mt-2">{res.examTitle}</h4>
                      </div>
                      <div className="text-right">
                        <span className="font-display text-3xl font-extrabold text-sky-600">{res.marksObtained} / {res.totalMarks}</span>
                        <p className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest mt-1">Grade: {res.grade}</p>
                      </div>
                    </div>

                    {res.teacherComments && (
                      <div className="p-4 bg-sky-50/70 rounded-2xl border border-sky-100">
                        <p className="text-[10px] font-extrabold text-sky-700 uppercase tracking-widest mb-1">School Teacher Remarks</p>
                        <p className="text-xs text-slate-700 font-medium italic">&quot;{res.teacherComments}&quot;</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                      <span>Recorded Date: {res.date}</span>
                      <span className="text-sky-600">Class: {res.className}</span>
                    </div>
                  </div>
                ))}

                {studentResults.length === 0 && (
                  <div className="col-span-full py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200">
                    <Award size={44} className="mx-auto text-slate-300 mb-3" />
                    <h4 className="font-display text-lg font-extrabold text-slate-800">No Exam Results Recorded</h4>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB CONTENT: PROFILE */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            <h3 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
              <User className="text-sky-600" size={24} />
              My Tutor Profile
            </h3>

            <div className="surface-elevated rounded-[30px] p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white font-black text-3xl shadow-md">
                    {(tutorName)[0].toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-display text-2xl font-extrabold text-slate-900">{tutorName}</h4>
                    <p className="text-xs text-sky-600 font-bold mt-0.5">📚 {tutorSubject}</p>
                  </div>
                </div>

                <div>
                  <span className={`px-4 py-2 rounded-2xl text-xs font-extrabold uppercase border ${
                    isSuspended
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : isPending
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    {isSuspended ? 'Suspended by Principal' : isPending ? '⏳ Pending Principal Approval' : '✓ Approved in Tutor Pool'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400">Email Address</span>
                  <p className="text-sm font-bold text-slate-900">{tutorDetails?.email || user?.email}</p>
                </div>

                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400">Phone Number</span>
                  <p className="text-sm font-bold text-slate-900">{tutorDetails?.phoneno || 'Not provided'}</p>
                </div>

                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1.5">
                    <MapPin size={13} className="text-sky-600" /> Teaching Location / Area
                  </span>
                  <p className="text-sm font-bold text-slate-900">{tutorDetails?.location || 'Not specified'}</p>
                </div>

                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1.5">
                    <Clock size={13} className="text-indigo-600" /> Available Free Slots
                  </span>
                  <p className="text-sm font-bold text-slate-900">{tutorDetails?.availableSlots || 'Not specified'}</p>
                </div>

                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 flex items-center gap-1.5">
                    <DollarSign size={13} className="text-emerald-600" /> Expected Monthly Fees
                  </span>
                  <p className="text-sm font-extrabold text-emerald-700">{tutorDetails?.fees || 'Negotiable'}</p>
                </div>

                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-1">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400">Teaching Experience</span>
                  <p className="text-sm font-bold text-slate-900">{tutorDetails?.experience || 'Experienced'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
};

export default TutorDashboard;
