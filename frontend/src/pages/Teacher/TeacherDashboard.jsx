import { useState, useContext, useMemo, useEffect } from "react";
import { AuthContext } from "../../context/AuthContext";
import SmartNav from "../../components/SmartNav";
import Badge from "../../components/Badge";
import Modal from "../../components/Modal";
import Select from "../../components/FormSelect";
import Icon from "../../components/Icon";
import Footer from "../../components/Footer";
import AlertMessage from "../../components/AlertMessage";
import VoiceRecorder from "../../components/VoiceRecorder";
import VoicePlayer from "../../components/VoicePlayer";
import NotificationBell from "../../components/NotificationBell";
import { 
  Award, Calendar, Star, CheckCircle, XCircle, Image, 
  Plus, Bell, Users, User, BookOpen, Search, Send, Check, 
  GraduationCap, ArrowRight, Filter, Mic, MessageCircle, Volume2,
  Clock, FileText, CheckCheck
} from "lucide-react";

const TeacherDashboard = () => {
  const {
    user,
    data,
    logout,
    addDiary,
    addDiaryBatch,
    updateDiary,
    deleteDiary,
    deleteAllDiaries,
    updateStudent,
    updateTeacher,
    addComplaint,
    updateLeaveStatus,
    toggleChartPhoto,
    addExamResult,
    addSchoolNotice,
    updatePTMStatus,
    replyParentMessage,
    fetchDashboardData
  } = useContext(AuthContext);

  // States for tab navigation (persisted across reloads/HMR)
  const [tab, setTabState] = useState(() => {
    try { return sessionStorage.getItem("diaryportal_tab_teacher") || "home"; } catch { return "home"; }
  });
  const setTab = (next) => {
    setTabState(next);
    try { sessionStorage.setItem("diaryportal_tab_teacher", next); } catch {}
    if (next === "parentMessages" || next === "diary" || next === "home") {
      fetchDashboardData();
    }
  };
  const [diaryFilter, setDiaryFilter] = useState("All");
  const [diaryTargetFilter, setDiaryTargetFilter] = useState("all"); // 'all', 'class', 'student'
  const [diarySearchQuery, setDiarySearchQuery] = useState("");

  // Modals
  const [showAddDiary, setShowAddDiary] = useState(false);
  const [diaryModalMode, setDiaryModalMode] = useState("diary"); // 'diary' | 'note'
  const [showUpdateHW, setShowUpdateHW] = useState(null);
  const [showDetailDiary, setShowDetailDiary] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showStudentDetail, setShowStudentDetail] = useState(null);
  const [showStudentUpdate, setShowStudentUpdate] = useState(null);
  const [showAddResultModal, setShowAddResultModal] = useState(false);
  const [showAddNoticeModal, setShowAddNoticeModal] = useState(false);
  const [toast, setToast] = useState(null);
  
  // Dashboard & Students view filters
  const [dashboardView, setDashboardView] = useState("both"); // 'both', 'classes', 'students'
  const [selectedClassForStudents, setSelectedClassForStudents] = useState("");
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  // Multi-student selection state for Diary & Notes
  const [selectedStudentIdsForDiary, setSelectedStudentIdsForDiary] = useState([]);
  const [studentSearchInModal, setStudentSearchInModal] = useState("");
  const [isSendingDiary, setIsSendingDiary] = useState(false);
  const [diaryFormError, setDiaryFormError] = useState("");

  // Parent Voice Message Reply Modal State
  const [selectedMessageForReply, setSelectedMessageForReply] = useState(null);
  const [teacherReplyText, setTeacherReplyText] = useState("");
  const [teacherReplyVoice, setTeacherReplyVoice] = useState(null);

  // Form states for Diary
  const [newDiary, setNewDiary] = useState({ 
    targetType: "class", // 'class' (Puri Class) or 'student' (Single Student)
    class: "", 
    studentId: "",
    studentName: "",
    subject: "", 
    type: "Homework", 
    description: "",
    teacherNote: "",
    voiceNote: ""
  });

  const [editDiaryForm, setEditDiaryForm] = useState({ 
    targetType: "class",
    class: "", 
    studentId: "",
    studentName: "",
    subject: "", 
    type: "Homework", 
    description: "", 
    teacherNote: "",
    voiceNote: ""
  });
  const [editDescription, setEditDescription] = useState("");
  const [editActivityNote, setEditActivityNote] = useState("");

  const [resultForm, setResultForm] = useState({ 
    studentName: '', className: '', examTitle: '', subject: '', 
    marksObtained: '', totalMarks: '100', grade: 'A', teacherComments: '' 
  });
  const [noticeForm, setNoticeForm] = useState({ 
    title: '', content: '', targetAudience: 'Class Parents', category: 'Notice' 
  });

  const teacherId = user?.details?.tid || user?.details?.id;
  const liveTeacherRecord = useMemo(() => {
    if (!teacherId || !Array.isArray(data?.teachers)) return user?.details || {};
    return data.teachers.find(t => String(t.tid ?? t.id) === String(teacherId)) || user?.details || {};
  }, [data?.teachers, teacherId, user?.details]);
  const teacherName = liveTeacherRecord?.tname || liveTeacherRecord?.name || user?.username || "Teacher";
  const teacherType = liveTeacherRecord?.teacherType || (liveTeacherRecord?.cid ? "ClassTeacher" : "SubjectTeacher");
  const teacherQualification = liveTeacherRecord?.qualification || user?.details?.qualification || "";
  const teacherExperience = liveTeacherRecord?.experience || user?.details?.experience || "";
  const isClassTeacher = teacherType === "ClassTeacher";

  // Subjects taught by this teacher across classes (checks liveTeacherRecord + Teaches/Subject tables)
  const mySubjects = useMemo(() => {
    const subjectsList = [];

    // 1. From liveTeacherRecord.subject
    const raw = liveTeacherRecord?.subject || liveTeacherRecord?.Subject || user?.details?.subject || user?.details?.Subject || "";
    if (raw) {
      raw.split(",").map(s => s.trim()).filter(Boolean).forEach(s => {
        if (!subjectsList.includes(s)) subjectsList.push(s);
      });
    }

    // 2. From Teaches table (data.teaches linked to data.subjects)
    const teachesData = Array.isArray(data?.teaches) ? data.teaches : (data?.teaches?.value || []);
    const allSubjects = Array.isArray(data?.subjects) ? data.subjects : (data?.subjects?.value || []);
    const directClassId = liveTeacherRecord?.cid || liveTeacherRecord?.Cid;
    if (teacherId && teachesData.length > 0) {
      const myTeaches = teachesData.filter(t => {
        if (String(t.tid || t.Tid || t.teacherId) !== String(teacherId)) return false;
        if (isClassTeacher && directClassId) {
          return String(t.cid || t.Cid || t.classId) === String(directClassId);
        }
        return true;
      });
      myTeaches.forEach(t => {
        const sid = String(t.sid || t.Sid || t.subjectId || "");
        const sub = allSubjects.find(s => String(s.sid || s.id || s.Sid) === sid);
        if (sub) {
          const sname = sub.sname || sub.name || sub.subject;
          if (sname && !subjectsList.includes(sname)) subjectsList.push(sname);
        }
      });
    }

    if (subjectsList.length > 0) return subjectsList;
    return isClassTeacher ? ["General Subject", "Mathematics", "Science"] : ["English", "General Subject"];
  }, [liveTeacherRecord, user?.details, teacherId, data?.teaches, data?.subjects, isClassTeacher]);

  const [profileData, setProfileData] = useState({
    name: teacherName,
    email: user?.details?.email || "",
    phone: user?.details?.phone || "",
    subject: user?.details?.subject || "Mathematics",
    department: user?.details?.department || "Academic Faculty"
  });

  // Teacher specific diaries & assigned classes
  const myDiaries = useMemo(() => {
    const tNameLower = (teacherName || "").toLowerCase().trim();
    return (data?.diaries || []).filter(d => {
      if (!d.teacher) return false;
      const dTeacherLower = d.teacher.toLowerCase().trim();
      return dTeacherLower === tNameLower || dTeacherLower.includes(tNameLower) || tNameLower.includes(dTeacherLower);
    });
  }, [data?.diaries, teacherName]);

  const myParentMessages = useMemo(() => {
    if (!data?.parentMessages) return [];
    const aliases = [
      teacherName,
      user?.details?.tname,
      user?.details?.name,
      user?.username
    ]
      .map(s => String(s || "").toLowerCase().trim())
      .filter(Boolean);

    const directClsObj = user?.details?.cid
      ? (data?.classes || []).find(c => String(c.cid ?? c.id) === String(user.details.cid))
      : null;
    const directClassLabel = directClsObj
      ? `${directClsObj.cname || directClsObj.name || ""}${directClsObj.section ? ` (${directClsObj.section})` : ""}`.toLowerCase().trim()
      : "";

    return data.parentMessages.filter(m => {
      const mTeacher = String(m.teacherName || "").toLowerCase().trim();
      if (!mTeacher || mTeacher === "teacher") {
        // Generic fallback: show if class matches or if no class specified
        const mCls = String(m.className || "").toLowerCase().trim();
        return !mCls || !directClassLabel || mCls === directClassLabel;
      }
      return aliases.some(a => mTeacher === a || mTeacher.includes(a) || a.includes(mTeacher));
    });
  }, [data?.parentMessages, teacherName, user?.details, user?.username, data?.classes]);

  const myAssignedClassIds = useMemo(() => {
    const directClassId = liveTeacherRecord?.cid || liveTeacherRecord?.Cid;
    // A Class Teacher is assigned strictly to their single incharge class
    if (isClassTeacher && directClassId) {
      return [String(directClassId)];
    }

    const ids = [];
    if (directClassId) ids.push(String(directClassId));

    const teachesData = Array.isArray(data?.teaches) ? data.teaches : (data?.teaches?.value || []);
    if (teacherId && teachesData.length > 0) {
      const teachesFiltered = teachesData.filter(t => String(t.tid || t.Tid || t.teacherId) === String(teacherId));
      teachesFiltered.forEach(t => {
        const c = t.cid || t.Cid || t.classId;
        if (c) ids.push(String(c));
      });
    }
    return [...new Set(ids)];
  }, [data?.teaches, teacherId, liveTeacherRecord, isClassTeacher]);

  const myClasses = useMemo(() => {
    if (!data?.classes || data.classes.length === 0) return [];

    const directCid = liveTeacherRecord?.cid || liveTeacherRecord?.Cid;

    // A Class Teacher with an assigned cid should see ONLY their assigned class
    if (isClassTeacher && directCid) {
      return data.classes.filter(c => String(c.cid || c.id || c.Cid || "") === String(directCid));
    }

    const teacherNameLower = (teacherName || "").toLowerCase().trim();
    const userClass = (liveTeacherRecord?.class || "").toLowerCase().trim();

    // Filter classes strictly to those taught by this Subject Teacher
    const assigned = data.classes.filter(c => {
      const cCid = String(c.cid || c.id || c.Cid || "");
      const cName = (c.cname || c.name || c.Cname || "").toLowerCase().trim();
      const cTeacher = (c.teacher || c.tname || "").toLowerCase().trim();
      const cTid = String(c.tid || c.Tid || c.classTeacherId || "");

      // 1. Matched in teaches table or direct cid
      if (myAssignedClassIds.includes(cCid)) return true;
      if (directCid && cCid === String(directCid)) return true;
      // 2. Class teacher ID on class object
      if (teacherId && cTid && cTid === String(teacherId)) return true;
      // 3. Teacher name matches class's teacher field (e.g. mock data or DB name)
      if (teacherNameLower && cTeacher && (cTeacher === teacherNameLower || teacherNameLower.includes(cTeacher) || cTeacher.includes(teacherNameLower))) return true;
      // 4. Class name matches user's assigned class string
      if (userClass && (cName === userClass || userClass.includes(cName) || cName.includes(userClass))) return true;

      return false;
    });

    return assigned;
  }, [data?.classes, myAssignedClassIds, teacherId, teacherName, liveTeacherRecord, isClassTeacher]);

  // Helper to get subjects this teacher teaches to a specific class
  const getTeacherSubjectsForClass = (cls) => {
    if (!cls) return mySubjects;
    const clsId = String(cls.cid || cls.id || cls.Cid || "");
    const teachesData = Array.isArray(data?.teaches) ? data.teaches : (data?.teaches?.value || []);
    const allSubjects = Array.isArray(data?.subjects) ? data.subjects : (data?.subjects?.value || []);

    const subs = [];
    if (teacherId && teachesData.length > 0) {
      const classTeaches = teachesData.filter(t => 
        String(t.tid || t.Tid || t.teacherId) === String(teacherId) &&
        String(t.cid || t.Cid || t.classId) === clsId
      );
      classTeaches.forEach(t => {
        const sid = String(t.sid || t.Sid || t.subjectId || "");
        const sub = allSubjects.find(s => String(s.sid || s.id || s.Sid) === sid);
        if (sub) {
          const sname = sub.sname || sub.name || sub.subject;
          if (sname && !subs.includes(sname)) subs.push(sname);
        }
      });
    }

    // Check user.details.subject
    if (subs.length === 0 && user?.details?.subject) {
      user.details.subject.split(",").map(s => s.trim()).filter(Boolean).forEach(s => {
        if (!subs.includes(s)) subs.push(s);
      });
    }

    return subs.length > 0 ? subs : mySubjects;
  };

  // Diary Status Matrix per Class and Subject (Shows whether diary has been given today)
  const classSubjectDiaryStatus = useMemo(() => {
    const list = [];
    const todayDateStr = new Date().toISOString().split("T")[0];

    myClasses.forEach(cls => {
      const clsName = cls.cname || cls.name || cls.Cname || "Class";
      const sec = cls.section || cls.Section;
      const fullClsName = sec ? `${clsName} (${sec})` : clsName;
      const subs = getTeacherSubjectsForClass(cls);

      subs.forEach(subj => {
        const matchingDiaries = myDiaries.filter(d => {
          const dCls = (d.class || "").toLowerCase().trim();
          const dSubj = (d.subject || "").toLowerCase().trim();
          const targetSubj = subj.toLowerCase().trim();
          const targetCls = clsName.toLowerCase().trim();
          const targetFull = fullClsName.toLowerCase().trim();

          const matchClass = dCls === targetCls || dCls === targetFull || dCls.includes(targetCls) || targetCls.includes(dCls) || String(d.cid || "") === String(cls.cid || cls.id);
          const matchSub = dSubj === targetSubj || dSubj.includes(targetSubj) || targetSubj.includes(dSubj);
          return matchClass && matchSub;
        });

        const todayDiary = matchingDiaries.find(d => {
          if (!d.date) return false;
          if (d.date.toLowerCase().includes("today")) return true;
          return d.date.startsWith(todayDateStr);
        });

        const latestDiary = matchingDiaries[0] || null;

        list.push({
          cls,
          className: fullClsName,
          subject: subj,
          isGivenToday: !!todayDiary,
          todayDiary: todayDiary || null,
          latestDiary: latestDiary || null,
          totalGiven: matchingDiaries.length,
          lastGivenDate: latestDiary ? (latestDiary.date || "Recent") : "Never"
        });
      });
    });

    return list;
  }, [myClasses, myDiaries, data?.teaches, data?.subjects]);

  // All students belonging to any of this teacher's assigned classes
  const myStudents = useMemo(() => {
    if (!data?.students || myClasses.length === 0) return [];
    const myClassCids = myClasses.map(c => String(c.cid || c.id || c.Cid || ""));
    const myClassNames = myClasses.map(c => (c.cname || c.name || c.Cname || "").toLowerCase().trim());

    return data.students.filter(s => {
      const sCid = String(s.cid || s.classId || s.Cid || "");
      const sClass = (s.class || "").toLowerCase().trim();
      return myClassCids.includes(sCid) || (sClass && myClassNames.includes(sClass));
    });
  }, [data?.students, myClasses]);

  // Format classes with sections for dropdowns
  const classOptions = useMemo(() => {
    const list = myClasses;
    if (!list || list.length === 0) return [];
    return list.map(c => {
      const name = c.cname || c.name || c.Cname || 'Class';
      const sec = c.section || c.Section;
      return sec ? `${name} (${sec})` : name;
    });
  }, [myClasses]);

  // Helper to format class name
  const getClassName = (cidOrVal) => {
    if (!cidOrVal) return "N/A";
    const cls = data?.classes?.find(c => 
      String(c.cid || c.id || c.Cid) === String(cidOrVal) ||
      (c.cname && c.cname.toLowerCase() === String(cidOrVal).toLowerCase()) ||
      (c.name && c.name.toLowerCase() === String(cidOrVal).toLowerCase())
    );
    if (!cls) return String(cidOrVal);
    const name = cls.cname || cls.name || cls.Cname;
    const sec = cls.section || cls.Section;
    return sec ? `${name} (${sec})` : name;
  };

  // Helper to resolve parent object for a student via pid or parent.sid
  const getParentForStudent = (student) => {
    if (!student || !data?.parents) return null;
    const pid = student.pid ?? student.Pid;
    if (pid != null) {
      const byPid = data.parents.find(p => String(p.pid ?? p.id) === String(pid));
      if (byPid) return byPid;
    }
    const sid = student.sid ?? student.id;
    if (sid != null) {
      return data.parents.find(p => String(p.sid ?? p.Sid) === String(sid)) || null;
    }
    return null;
  };

  // Helper to calculate student count in class
  const getClassStudentCount = (cls) => {
    if (!data?.students) return 0;
    const cid = String(cls.cid || cls.id || cls.Cid || "");
    const cname = (cls.cname || cls.name || cls.Cname || "").toLowerCase();
    return data.students.filter(s => {
      const sCid = String(s.cid || s.classId || s.Cid || "");
      const sClass = (s.class || "").toLowerCase();
      if (cid && sCid === cid) return true;
      if (cname && sClass === cname) return true;
      return false;
    }).length;
  };

  // Auto-select class if teacher has only 1 assigned class
  useEffect(() => {
    if (myClasses.length === 1 && !selectedClassForStudents) {
      setSelectedClassForStudents(String(myClasses[0].cid || myClasses[0].id));
    }
  }, [myClasses, selectedClassForStudents]);

  // Currently selected class object for UI headers
  const selectedClassObj = useMemo(() => {
    if (!selectedClassForStudents) return null;
    return myClasses.find(c => String(c.cid || c.id || c.Cid) === String(selectedClassForStudents)) || null;
  }, [myClasses, selectedClassForStudents]);

  // Filtered Students for directory / dashboard (only among this teacher's students!)
  const filteredStudents = useMemo(() => {
    const baseList = myStudents;
    if (baseList.length === 0) return [];

    return baseList.filter(s => {
      // Filter by selected class
      if (selectedClassForStudents) {
        const sCid = String(s.cid || s.classId || s.Cid || "");
        const sClass = (s.class || "").toLowerCase().trim();
        const selObj = myClasses.find(c => String(c.cid || c.id || c.Cid) === String(selectedClassForStudents));
        const selName = (selObj?.cname || selObj?.name || selObj?.Cname || "").toLowerCase().trim();
        
        const matchCid = sCid && sCid === String(selectedClassForStudents);
        const matchName = selName && sClass === selName;
        if (!matchCid && !matchName) return false;
      }

      // Filter by search query
      if (studentSearchQuery) {
        const q = studentSearchQuery.toLowerCase().trim();
        const name = (s.name || s.sname || "").toLowerCase();
        const email = (s.email || "").toLowerCase();
        const father = (s.father || "").toLowerCase();
        const clsName = getClassName(s.cid || s.classId || s.class).toLowerCase();
        if (!name.includes(q) && !email.includes(q) && !father.includes(q) && !clsName.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [myStudents, myClasses, selectedClassForStudents, studentSearchQuery]);

  // Filtered Diaries for Diaries tab
  const filteredDiaries = useMemo(() => {
    return myDiaries.filter(d => {
      // Type filter (Homework, Note, Announcement)
      if (diaryFilter !== "All") {
        const dTypeLower = (d.type || "Homework").toLowerCase();
        if (diaryFilter === "Note") {
          if (!dTypeLower.includes("note")) return false;
        } else if (dTypeLower !== diaryFilter.toLowerCase()) {
          return false;
        }
      }

      // Target filter (Whole Class vs Single Student)
      if (diaryTargetFilter === "class" && (d.targetType === "student" || d.studentId || d.studentName)) return false;
      if (diaryTargetFilter === "student" && !(d.targetType === "student" || d.studentId || d.studentName)) return false;

      // Search query filter
      if (diarySearchQuery) {
        const q = diarySearchQuery.toLowerCase();
        const desc = (d.description || "").toLowerCase();
        const subj = (d.subject || "").toLowerCase();
        const cls = (d.class || "").toLowerCase();
        const sName = (d.studentName || "").toLowerCase();
        if (!desc.includes(q) && !subj.includes(q) && !cls.includes(q) && !sName.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [myDiaries, diaryFilter, diaryTargetFilter, diarySearchQuery]);

  // Students available for the Create / Edit Diary modal
  const getStudentsForClassName = (classLabel) => {
    if (!data?.students) return [];
    if (!classLabel) return myStudents.length > 0 ? myStudents : data.students;

    const selectedClassLower = classLabel.toLowerCase().trim();
    const clsObj = (data?.classes || []).find(c => {
      const name = (c.cname || c.name || "").toLowerCase().trim();
      const full = c.section ? `${name} (${c.section.toLowerCase().trim()})` : name;
      return full === selectedClassLower || name === selectedClassLower || String(c.cid || c.id) === selectedClassLower;
    });
    const clsCid = clsObj ? String(clsObj.cid || clsObj.id) : null;
    const clsName = clsObj ? (clsObj.cname || clsObj.name).toLowerCase().trim() : null;

    const matched = data.students.filter(s => {
      const sCid = String(s.cid || s.classId || s.Cid || "");
      const sClass = (s.class || "").toLowerCase().trim();
      if (clsCid && sCid === clsCid) return true;
      if (clsName && sClass === clsName) return true;
      if (sClass && selectedClassLower.includes(sClass)) return true;
      return false;
    });

    if (clsObj) return matched;
    return matched.length > 0 ? matched : data.students;
  };

  const studentsForModal = useMemo(
    () => getStudentsForClassName(newDiary.class),
    [data?.students, data?.classes, myStudents, newDiary.class]
  );

  // Other entities
  const leaveApplications = data?.leaveApplications || [];
  const nurseryPhotos = data?.nurseryPhotos || [];
  const examResults = data?.examResults || [];
  const schoolNotices = data?.schoolNotices || [];
  const ptmAppointments = data?.ptmAppointments || [];
  const teacherReviews = (data?.teacherReviews || []).filter(r => (r.teacherName || "").toLowerCase().includes(teacherName.toLowerCase()) || true);

  // Principal Notifications strictly targeted to Teachers (NEVER Finance, NEVER Parent-only)
  const teacherNotifications = useMemo(() => {
    return (data?.schoolNotices || [])
      .filter((n) => {
        const sentBy = String(n.sentBy || "").toLowerCase().trim();
        const isFromPrincipal = !sentBy || sentBy.includes("principal") || sentBy.includes("admin");
        if (!isFromPrincipal) return false;

        const aud = String(n.targetAudience || "").toLowerCase().trim();
        return (
          aud.includes("teacher") ||
          aud.includes("faculty") ||
          aud.includes("staff") ||
          aud.includes("everyone") ||
          aud.includes("both")
        );
      })
      .map((n) => ({
        uid: `tnot-${n.id}`,
        kind: "notice",
        badge: "Principal",
        title: n.title || "Principal Notification",
        message: n.content || "",
        meta: `From ${n.sentBy || "Principal"}`,
        date: n.date || "",
        sortTime: new Date(n.date || 0).getTime() || 0,
        sortId: Number(n.id) || 0,
      }))
      .sort((a, b) => {
        if (b.sortTime !== a.sortTime) return b.sortTime - a.sortTime;
        return b.sortId - a.sortId;
      });
  }, [data?.schoolNotices]);

  // Teacher's own Class Broadcast Notices (excludes Principal notices, which arrive strictly as Notifications)
  const classBroadcastNotices = useMemo(() => {
    return (data?.schoolNotices || []).filter((n) => {
      const sentBy = String(n.sentBy || "").toLowerCase().trim();
      return sentBy !== "principal" && !sentBy.includes("admin");
    });
  }, [data?.schoolNotices]);

  // Unified helper to open Create Diary / Note modal cleanly
  const openDiaryModal = ({ className = "", diaryType = "Homework", subject = "", preselectMode = "none", preselectStudent = null } = {}) => {
    const isNoteMode = (diaryType || "").toLowerCase().includes("note");
    setDiaryModalMode(isNoteMode ? "note" : "diary");
    const resolvedType = isNoteMode
      ? ((diaryType || "").toLowerCase() === "complaint note" ? "Complaint Note" : "Study Note")
      : diaryType;
    const resolvedClass = className || classOptions[0] || "";
    const classStudents = getStudentsForClassName(resolvedClass);
    let initialSelectedIds = [];
    let firstStudent = preselectStudent;

    if (preselectStudent) {
      initialSelectedIds = [String(preselectStudent.sid || preselectStudent.id)];
    } else if (preselectMode === "all" && classStudents.length > 0) {
      initialSelectedIds = classStudents.map(s => String(s.sid || s.id));
    } else if (preselectMode === "first" && classStudents.length > 0) {
      firstStudent = classStudents[0];
      initialSelectedIds = [String(firstStudent.sid || firstStudent.id)];
    }

    setNewDiary({
      targetType: "student",
      class: resolvedClass,
      studentId: initialSelectedIds.length === 1 ? initialSelectedIds[0] : "",
      studentName: initialSelectedIds.length === 1 && firstStudent ? (firstStudent.name || firstStudent.sname || "") : "",
      subject: subject || mySubjects[0] || "",
      type: resolvedType,
      description: "",
      teacherNote: "",
      voiceNote: ""
    });
    setSelectedStudentIdsForDiary(initialSelectedIds);
    setStudentSearchInModal("");
    setDiaryFormError("");
    setShowAddDiary(true);
  };

  // Quick Action: Write Diary / Note for Class
  const handleOpenDiaryForClass = (cls, diaryType = "Homework", targetSubject = "") => {
    const className = cls.cname || cls.name || cls.Cname;
    const sec = cls.section || cls.Section;
    const fullCls = sec ? `${className} (${sec})` : className;
    const classSubs = getTeacherSubjectsForClass(cls);
    const chosenSubject = targetSubject || classSubs[0] || mySubjects[0] || "";
    const isNote = (diaryType || "").toLowerCase() === "note";
    openDiaryModal({
      className: fullCls,
      diaryType,
      subject: chosenSubject,
      preselectMode: isNote ? "none" : "all"
    });
  };

  // Quick Action: Write Diary / Note for Single Student
  const handleOpenDiaryForStudent = (student, diaryType = "Homework", targetSubject = "") => {
    const studentCls = getClassName(student.cid || student.classId || student.class);
    const sCid = String(student.cid || student.classId || student.Cid || "");
    const clsObj = myClasses.find(c => String(c.cid || c.id || c.Cid) === sCid);
    const classSubs = clsObj ? getTeacherSubjectsForClass(clsObj) : mySubjects;
    const chosenSubject = targetSubject || classSubs[0] || mySubjects[0] || "";
    openDiaryModal({
      className: studentCls,
      diaryType,
      subject: chosenSubject,
      preselectStudent: student
    });
  };

  // Student selection helpers for Diary / Note modal
  const handleToggleStudentInModal = (sid) => {
    const sStr = String(sid);
    setDiaryFormError("");
    setSelectedStudentIdsForDiary(prev =>
      prev.includes(sStr) ? prev.filter(id => id !== sStr) : [...prev, sStr]
    );
  };

  const handleSelectAllStudentsInModal = () => {
    setDiaryFormError("");
    const allIds = studentsForModal.map(s => String(s.sid || s.id));
    setSelectedStudentIdsForDiary(allIds);
  };

  const handleDeselectAllStudentsInModal = () => {
    setSelectedStudentIdsForDiary([]);
    setNewDiary(d => ({ ...d, studentId: "", studentName: "" }));
  };

  // Submit New Diary / Note
  const handleAddDiary = async () => {
    if (isSendingDiary) return;
    setDiaryFormError("");

    const entryType = newDiary.type || "Homework";
    const isNote = entryType.toLowerCase().includes("note") || entryType.toLowerCase() === "announcement";

    if (!newDiary.class) {
      const msg = "Please select a class first.";
      setDiaryFormError(msg);
      setToast({ message: msg, type: "error" });
      return;
    }

    if (selectedStudentIdsForDiary.length === 0) {
      const msg = "No student selected — please check at least 1 student from the list above.";
      setDiaryFormError(msg);
      setToast({ message: msg, type: "error" });
      return;
    }

    const finalSubject = (newDiary.subject || "").trim() || (isNote ? (mySubjects[0] || "General Note") : "");
    if (!finalSubject) {
      const msg = "Subject is required (e.g. Mathematics, Urdu).";
      setDiaryFormError(msg);
      setToast({ message: msg, type: "error" });
      return;
    }

    const finalDescription =
      (newDiary.description || "").trim() ||
      (newDiary.teacherNote || "").trim() ||
      (newDiary.voiceNote ? "Voice Note attached" : "");

    if (!finalDescription) {
      const msg = isNote
        ? "Please write a note message or record a voice note."
        : "Please enter homework details or record a voice note.";
      setDiaryFormError(msg);
      setToast({ message: msg, type: "error" });
      return;
    }

    setIsSendingDiary(true);
    try {
      const isPuriClass = studentsForModal.length > 1 && selectedStudentIdsForDiary.length === studentsForModal.length;
      const nowIso = new Date().toISOString();

      let successCount = 0;
      if (isPuriClass) {
        const broadcastEntry = {
          ...newDiary,
          subject: finalSubject,
          description: finalDescription,
          targetType: "class",
          studentId: null,
          studentName: null,
          date: nowIso,
          teacher: teacherName,
          teacherNote: newDiary.teacherNote || "",
          voiceNote: newDiary.voiceNote || null
        };
        const ok = await addDiary(broadcastEntry);
        if (ok) successCount = selectedStudentIdsForDiary.length;
      } else {
        const entries = selectedStudentIdsForDiary.map(sid => {
          const studentObj = (data?.students || []).find(s => String(s.sid || s.id) === String(sid));
          return {
            ...newDiary,
            subject: finalSubject,
            description: finalDescription,
            targetType: "student",
            studentId: parseInt(sid),
            studentName: studentObj?.name || studentObj?.sname || "Student",
            date: nowIso,
            teacher: teacherName,
            teacherNote: newDiary.teacherNote || "",
            voiceNote: newDiary.voiceNote || null
          };
        });
        successCount = await addDiaryBatch(entries);
      }

      if (successCount > 0) {
        setToast({
          message: isPuriClass
            ? `${entryType} sent successfully to the Whole Class (${newDiary.class})!`
            : `${entryType} sent successfully to ${successCount} selected student(s)!`,
          type: "success"
        });
        setNewDiary({
          targetType: "student",
          class: "",
          studentId: "",
          studentName: "",
          subject: "",
          type: "Homework",
          description: "",
          teacherNote: "",
          voiceNote: ""
        });
        setSelectedStudentIdsForDiary([]);
        setStudentSearchInModal("");
        setDiaryFormError("");
        setShowAddDiary(false);
      } else {
        const errMsg = "Could not save entry to the server. Please verify the backend server (port 5294) is running.";
        setDiaryFormError(errMsg);
        setToast({ message: errMsg, type: "error" });
      }
    } catch (err) {
      console.error("handleAddDiary error:", err);
      const errMsg = "An error occurred while sending the entry. Please try again.";
      setDiaryFormError(errMsg);
      setToast({ message: errMsg, type: "error" });
    } finally {
      setIsSendingDiary(false);
    }
  };

  // Update Diary
  const handleSaveUpdate = async () => {
    if (!showUpdateHW) return;
    const isSingleStudent = (editDiaryForm.targetType || showUpdateHW.targetType) === "student";
    const rawSid = editDiaryForm.studentId ?? showUpdateHW.studentId;
    const entry = {
      ...showUpdateHW,
      targetType: editDiaryForm.targetType || showUpdateHW.targetType || "class",
      studentId: isSingleStudent && rawSid ? parseInt(rawSid) : null,
      studentName: isSingleStudent ? (editDiaryForm.studentName ?? showUpdateHW.studentName ?? null) : null,
      class: editDiaryForm.class || showUpdateHW.class,
      subject: editDiaryForm.subject || showUpdateHW.subject,
      type: editDiaryForm.type || showUpdateHW.type,
      description: editDiaryForm.description || editDescription,
      teacherNote: editDiaryForm.teacherNote || editActivityNote,
      voiceNote: editDiaryForm.voiceNote ?? showUpdateHW.voiceNote ?? null
    };
    const success = await updateDiary(entry);
    if (success) {
      setToast({ message: "Diary log updated successfully!", type: "success" });
      setShowUpdateHW(null);
    } else {
      setToast({ message: "Failed to update diary. Check backend.", type: "error" });
    }
  };

  const handleSendTeacherReply = async () => {
    if (!selectedMessageForReply) return;
    if (!teacherReplyText.trim() && !teacherReplyVoice) {
      setToast({ message: "Please enter text or record a voice note for reply.", type: "error" });
      return;
    }
    const result = await replyParentMessage(selectedMessageForReply.id, teacherReplyText.trim(), teacherReplyVoice);
    if (result?.success) {
      setToast({ message: "Reply sent to parent successfully!", type: "success" });
      setSelectedMessageForReply(null);
      setTeacherReplyText("");
      setTeacherReplyVoice(null);
    } else {
      setToast({ message: result?.message || "Failed to send reply.", type: "error" });
    }
  };

  const handleDeleteDiary = async (id) => {
    if (window.confirm("Delete this diary entry?")) {
      const success = await deleteDiary(id);
      if (success) setToast({ message: "Diary entry deleted!", type: "success" });
    }
  };

  const handleResultSubmit = (e) => {
    e.preventDefault();
    if (!resultForm.studentName || !resultForm.marksObtained) {
      setToast({ message: 'Please enter student name and marks.', type: 'error' });
      return;
    }
    addExamResult({
      studentName: resultForm.studentName,
      className: resultForm.className || 'Grade 6-A',
      examTitle: resultForm.examTitle || 'Class Quiz',
      subject: resultForm.subject || 'Mathematics',
      marksObtained: parseInt(resultForm.marksObtained),
      totalMarks: parseInt(resultForm.totalMarks || 100),
      grade: resultForm.grade,
      teacherComments: resultForm.teacherComments
    });
    setToast({ message: 'Quiz / Exam result recorded!', type: 'success' });
    setShowAddResultModal(false);
    setResultForm({ studentName: '', className: '', examTitle: '', subject: '', marksObtained: '', totalMarks: '100', grade: 'A', teacherComments: '' });
  };

  const handleNoticeSubmit = async (e) => {
    e.preventDefault();
    if (!noticeForm.title || !noticeForm.content) {
      setToast({ message: 'Please fill notice title and content.', type: 'error' });
      return;
    }
    await addSchoolNotice({
      title: noticeForm.title,
      content: noticeForm.content,
      targetAudience: noticeForm.targetAudience,
      sentBy: teacherName,
      category: noticeForm.category
    });
    setToast({ message: 'Notice sent to class parents!', type: 'success' });
    setShowAddNoticeModal(false);
    setNoticeForm({ title: '', content: '', targetAudience: 'Class Parents', category: 'Notice' });
  };

  const navItems = [
    { key: "home", label: "Dashboard", icon: "home" },
    { key: "diary", label: "Diaries", icon: "book" },
    { key: "parentMessages", label: "Voice Notes", icon: "mic", badge: myParentMessages.length },
    { key: "students", label: "Students", icon: "users" },
    { key: "leaves", label: "Leaves", icon: "calendar" },
    { key: "nursery", label: "Nursery Chart", icon: "users" },
    { key: "results", label: "Quiz Results", icon: "award" },
    { key: "notices", label: "Notices", icon: "bell" },
    { key: "ptm", label: "PTM Schedule", icon: "calendar" },
    { key: "reviews", label: "Reviews", icon: "message" },
    { key: "profile", label: "Profile", icon: "user" },
  ];

  const popularSubjects = ["Mathematics", "Science", "English", "Urdu", "Computer", "Islamiyat", "Social Studies"];

  return (
    <div className="min-h-screen flex flex-col bg-campus-canvas font-sans">
      {toast && <AlertMessage message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* NAVBAR */}
      <header className="w-full glass-nav sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Icon name="book" size={21} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-extrabold text-slate-900 tracking-tight leading-none">
                  DiaryPortal
                </span>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider">
                  Faculty
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <NotificationBell
              notifications={teacherNotifications}
              storageKey={`teacher_${teacherId || teacherName}`}
              onOpen={fetchDashboardData}
              onNewNotification={(item) =>
                setToast({
                  message: `Principal Notification: ${item.title}`,
                  type: "info",
                })
              }
            />

            <div className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-2xl bg-slate-50/90 border border-slate-200/70">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-display font-bold text-xs flex items-center justify-center shadow-sm">
                {(teacherName || "T").charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-extrabold text-slate-900 leading-none">{teacherName}</p>
                <p className="text-[10px] font-semibold text-slate-400 mt-0.5 leading-none">
                  {teacherQualification || (isClassTeacher ? "Class Teacher" : "Subject Teacher")}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => { logout(); window.location.href = "/"; }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 hover:border-rose-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              <Icon name="logout" size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        <SmartNav items={navItems} active={tab} onSelect={setTab} accent="emerald" />
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-grow pt-8 px-4 sm:px-6 lg:px-8 space-y-8 max-w-7xl mx-auto w-full pb-12">

        {/* ======================================================== */}
        {/* HOME DASHBOARD TAB — WITH CLASSES & STUDENTS DIRECTORY   */}
        {/* ======================================================== */}
        {tab === "home" && (
          <div className="space-y-8 animate-page-in">
            {/* Faculty Control Hero Banner (Light Theme) */}
            <div className="relative overflow-hidden rounded-[32px] bg-mesh-faculty text-slate-900 p-7 sm:p-9 shadow-[0_14px_40px_-15px_rgba(37,99,235,0.12)] border border-blue-100/90">
              <div className="absolute inset-0 bg-dot-grid-light opacity-70 pointer-events-none" />
              <div className="absolute -top-20 -right-20 w-80 h-80 bg-emerald-200/35 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-3">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1 bg-white/90 border border-blue-100 shadow-xs rounded-full text-blue-700 font-extrabold uppercase text-[10px] tracking-[0.2em]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Faculty Dashboard
                  </span>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
                    Hello, <span className="text-gradient">{teacherName}</span>
                  </h1>
                  <div className="flex flex-wrap items-center gap-2">
                    {teacherQualification && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/95 text-slate-800 border border-slate-200/80 rounded-xl text-xs font-bold shadow-xs">
                        🎓 {teacherQualification}
                      </span>
                    )}
                    {teacherExperience && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold">
                        💼 {teacherExperience}
                      </span>
                    )}
                    {isClassTeacher ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-extrabold">
                          🎓 Class Teacher: {getClassName(user?.details?.cid)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-xl text-xs font-bold">
                          📚 Subjects ({mySubjects.length}): {mySubjects.join(", ")}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-extrabold">
                          📖 Subject Teacher ({myClasses.length} {myClasses.length === 1 ? 'Class' : 'Classes'})
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-violet-50 text-violet-800 border border-violet-200 rounded-xl text-xs font-bold">
                          📚 Subjects ({mySubjects.length}): {mySubjects.join(", ")}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => openDiaryModal({ diaryType: "Homework", preselectMode: "all" })}
                    className="px-5 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-2xl font-display font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 active:scale-95 cursor-pointer"
                  >
                    <Users size={16} /> + Broadcast Class Diary
                  </button>

                  <button
                    type="button"
                    onClick={() => openDiaryModal({ diaryType: "Note", preselectMode: "none" })}
                    className="px-5 py-3.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 rounded-2xl font-display font-bold text-xs uppercase tracking-wider transition-all shadow-sm flex items-center gap-2 active:scale-95 cursor-pointer"
                  >
                    <User size={16} className="text-indigo-600" /> Send Student Note
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              <div className="surface-elevated p-5 sm:p-6 rounded-3xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Active Diaries</p>
                  <p className="font-display text-3xl font-extrabold text-slate-900 mt-1">{myDiaries.length}</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
                  <BookOpen size={21} />
                </div>
              </div>

              <div className="surface-elevated p-5 sm:p-6 rounded-3xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Classes Assigned</p>
                  <p className="font-display text-3xl font-extrabold text-slate-900 mt-1">{myClasses.length}</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
                  <GraduationCap size={21} />
                </div>
              </div>

              <div className="surface-elevated p-5 sm:p-6 rounded-3xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Enrolled Students</p>
                  <p className="font-display text-3xl font-extrabold text-slate-900 mt-1">{myStudents.length}</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/25">
                  <Users size={21} />
                </div>
              </div>

              <div className="surface-elevated p-5 sm:p-6 rounded-3xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Pending Leaves</p>
                  <p className="font-display text-3xl font-extrabold text-slate-900 mt-1">{leaveApplications.filter(l => l.status === 'Pending').length}</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-500/25">
                  <Calendar size={21} />
                </div>
              </div>
            </div>

            {/* ======================================================== */}
            {/* CLASSES & STUDENTS DIRECTORY ON TEACHER HOME DASHBOARD   */}
            {/* ======================================================== */}
            <div className="bg-white p-8 md:p-10 rounded-[36px] border border-slate-200/80 shadow-sm space-y-8">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 bg-blue-600 rounded-full" />
                    <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Classes & Students Hub</h2>
                  </div>
                </div>

                {/* View switcher */}
                <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1">
                  <button
                    onClick={() => setDashboardView("both")}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                      dashboardView === "both" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    All Overview
                  </button>
                  <button
                    onClick={() => setDashboardView("classes")}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                      dashboardView === "classes" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Classes ({myClasses.length})
                  </button>
                  <button
                    onClick={() => setDashboardView("students")}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                      dashboardView === "students" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Students ({myStudents.length})
                  </button>
                </div>
              </div>

              {/* 1. TODAY'S DIARY & NOTE STATUS TRACKER (Light Theme) */}
              <div className="bg-gradient-to-br from-indigo-50/70 via-white to-emerald-50/50 p-6 md:p-8 rounded-[30px] text-slate-900 border border-indigo-100 shadow-sm space-y-6">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-indigo-100/80 pb-5">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <h3 className="font-display text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight">Today's Diary &amp; Note Status Tracker</h3>
                    </div>
                  </div>

                  {/* Summary Counters */}
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="px-3.5 py-1.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2">
                      <CheckCircle size={15} className="text-emerald-600" />
                      <span className="text-xs font-extrabold text-emerald-700">
                        {classSubjectDiaryStatus.filter(s => s.isGivenToday).length} Given Today
                      </span>
                    </div>
                    <div className="px-3.5 py-1.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2">
                      <Clock size={15} className="text-amber-600" />
                      <span className="text-xs font-extrabold text-amber-700">
                        {classSubjectDiaryStatus.filter(s => !s.isGivenToday).length} Pending Today
                      </span>
                    </div>
                  </div>
                </div>

                {classSubjectDiaryStatus.length === 0 ? (
                  <div className="text-center py-6 text-slate-500 text-xs font-semibold bg-white/80 rounded-2xl border border-dashed border-slate-200">
                    No assigned classes or subjects found.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {classSubjectDiaryStatus.map((item, idx) => (
                      <div
                        key={idx}
                        className={`p-5 rounded-3xl border bg-white transition-all shadow-xs ${
                          item.isGivenToday
                            ? "border-emerald-200 hover:border-emerald-300"
                            : "border-slate-200/90 hover:border-amber-300"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Class &amp; Subject</span>
                            <h4 className="font-display text-base font-extrabold text-slate-900">{item.className}</h4>
                            <span className="inline-block px-2.5 py-0.5 mt-1 bg-indigo-50 text-indigo-700 border border-indigo-200/70 rounded-lg text-xs font-bold">
                              📚 {item.subject}
                            </span>
                          </div>

                          {item.isGivenToday ? (
                            <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full text-[11px] font-extrabold flex items-center gap-1">
                              <CheckCircle size={13} /> Given Today
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-700 rounded-full text-[11px] font-extrabold flex items-center gap-1">
                              <Clock size={13} /> Pending Today
                            </span>
                          )}
                        </div>

                        {/* Status detail / Preview */}
                        {item.isGivenToday && item.todayDiary ? (
                          <div className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-100 text-xs text-slate-700 space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                              <span className="uppercase text-emerald-700 font-extrabold">{item.todayDiary.type || "Homework"}</span>
                              <span>{item.todayDiary.date || "Today"}</span>
                            </div>
                            <p className="line-clamp-2 italic font-medium text-slate-700">&quot;{item.todayDiary.description}&quot;</p>
                          </div>
                        ) : (
                          <div className="p-3 bg-amber-50/60 rounded-2xl border border-dashed border-amber-200 text-xs text-slate-600">
                            <p className="font-semibold text-amber-800">⚠️ Today's diary has not been posted yet.</p>
                            {item.latestDiary && (
                              <p className="text-[10px] text-slate-500 mt-1">Last given: {item.lastGivenDate}</p>
                            )}
                          </div>
                        )}

                        {/* Quick action buttons */}
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                          <button
                            onClick={() => handleOpenDiaryForClass(item.cls, "Homework", item.subject)}
                            className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[11px] font-extrabold tracking-wide flex items-center justify-center gap-1 transition-all shadow-xs cursor-pointer"
                          >
                            <Plus size={13} /> + Homework
                          </button>
                          <button
                            onClick={() => handleOpenDiaryForClass(item.cls, "Note", item.subject)}
                            className="py-2 px-3 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/80 rounded-xl text-[11px] font-extrabold tracking-wide flex items-center justify-center gap-1 transition-all cursor-pointer"
                          >
                            <FileText size={13} /> Note
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. CLASSES GRID */}
              {(dashboardView === "both" || dashboardView === "classes") && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                        <GraduationCap size={20} className="text-blue-600" />
                        My Assigned Classes ({myClasses.length})
                      </h3>
                    </div>
                    {selectedClassForStudents && (
                      <button
                        onClick={() => setSelectedClassForStudents("")}
                        className="text-xs font-black text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1.5 rounded-xl transition-all"
                      >
                        Reset Class Filter ✕
                      </button>
                    )}
                  </div>

                  {myClasses.length === 0 ? (
                    <div className="p-8 text-center bg-amber-50/70 border border-amber-200 rounded-3xl">
                      <GraduationCap size={40} className="mx-auto text-amber-500 mb-2" />
                      <h4 className="text-base font-black text-slate-800">No Assigned Classes Found</h4>
                      <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                        No classes have been assigned to you yet. Please contact the Principal to get a class assigned.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {myClasses.map(cls => {
                        const studentCount = getClassStudentCount(cls);
                        const isSelected = String(selectedClassForStudents) === String(cls.cid || cls.id);
                        const classSubjects = getTeacherSubjectsForClass(cls);
                        return (
                          <div 
                            key={cls.cid || cls.id} 
                            onClick={() => {
                              setSelectedClassForStudents(isSelected ? "" : String(cls.cid || cls.id));
                            }}
                            className={`p-6 rounded-3xl border transition-all duration-300 relative flex flex-col justify-between cursor-pointer group select-none ${
                              isSelected 
                                ? "bg-blue-50/90 border-blue-500 shadow-md ring-2 ring-blue-500/30 scale-[1.01]" 
                                : "bg-slate-50/70 hover:bg-white border-slate-200/80 hover:shadow-lg hover:border-blue-300"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between mb-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shadow-md transition-all ${
                                  isSelected ? "bg-slate-900 text-white" : "bg-blue-600 text-white shadow-blue-500/20"
                                }`}>
                                  {(cls.cname || cls.name || "C")[0]}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {isSelected && (
                                    <span className="px-2.5 py-1 bg-blue-600 text-white rounded-full text-[10px] font-black shadow-sm">
                                      Active ✓
                                    </span>
                                  )}
                                  <span className="px-3 py-1 bg-white border border-slate-200 rounded-full text-[10px] font-black text-slate-600">
                                    👥 {studentCount} Students
                                  </span>
                                </div>
                              </div>

                              <h4 className="text-xl font-black text-slate-900">{cls.cname || cls.name}</h4>
                              <p className="text-xs font-bold text-slate-500 mt-0.5">{cls.section || cls.Section || "General Section"}</p>
                              {cls.room && <p className="text-[11px] font-medium text-slate-400 mt-1">Room: {cls.room}</p>}

                              {/* Teaching Subjects */}
                              <div className="mt-3 pt-3 border-t border-slate-200/60">
                                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                                  <BookOpen size={12} className="text-blue-600" /> Teaching Subjects:
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {classSubjects.map((subj, sIdx) => (
                                    <span key={sIdx} className="px-2.5 py-1 bg-blue-50 border border-blue-200/80 text-blue-700 rounded-xl text-xs font-black flex items-center gap-1">
                                      📖 {subj}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="mt-5 pt-3 border-t border-slate-200/60 flex flex-wrap items-center gap-2" onClick={e => e.stopPropagation()}>
                              <button
                                onClick={() => handleOpenDiaryForClass(cls, "Homework")}
                                className="flex-1 min-w-[85px] py-2 px-2.5 bg-blue-600 hover:bg-slate-900 text-white rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 shadow-sm"
                                title="Write homework for this class"
                              >
                                <Plus size={13} /> Homework
                              </button>
                              <button
                                onClick={() => handleOpenDiaryForClass(cls, "Note")}
                                className="flex-1 min-w-[75px] py-2 px-2 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 shadow-sm"
                                title="Post note for this class"
                              >
                                <FileText size={13} /> + Note
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedClassForStudents(isSelected ? "" : String(cls.cid || cls.id));
                                }}
                                className={`py-2 px-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all border ${
                                  isSelected 
                                    ? "bg-slate-900 text-white border-slate-900 shadow-sm" 
                                    : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
                                }`}
                                title="Filter students of this class"
                              >
                                {isSelected ? "Students Shown ✓" : "View Students"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 3. STUDENTS DIRECTORY GRID */}
              {(dashboardView === "both" || dashboardView === "students") && (
                <div className="space-y-5 pt-4">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Users size={22} className="text-indigo-600" />
                        <h3 className="text-xl font-black text-slate-900">
                          {selectedClassObj 
                            ? `Students of ${selectedClassObj.cname || selectedClassObj.name} (${filteredStudents.length})`
                            : `All My Students (${filteredStudents.length})`
                          }
                        </h3>
                        {selectedClassObj && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-full text-xs font-black">
                              {selectedClassObj.section || "Active Class"}
                            </span>
                            <span className="px-3 py-1 bg-blue-50 border border-blue-200 text-blue-700 rounded-full text-xs font-black">
                              Teaching: {getTeacherSubjectsForClass(selectedClassObj).join(", ")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Filter & Search Bar */}
                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                      {/* Search */}
                      <div className="relative flex-1 md:w-64">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder={selectedClassObj ? `Search in ${selectedClassObj.cname || selectedClassObj.name}...` : "Search student..."}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold outline-none focus:border-blue-500 focus:bg-white transition-all"
                          value={studentSearchQuery}
                          onChange={e => setStudentSearchQuery(e.target.value)}
                        />
                      </div>

                      {/* Class Filter */}
                      <select
                        className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold outline-none focus:border-blue-500 text-slate-700"
                        value={selectedClassForStudents}
                        onChange={e => setSelectedClassForStudents(e.target.value)}
                      >
                        <option value="">All My Classes ({myStudents.length} Students)</option>
                        {myClasses.map(c => (
                          <option key={c.cid || c.id} value={c.cid || c.id}>
                            {c.cname || c.name} {c.section ? `(${c.section})` : ''}
                          </option>
                        ))}
                      </select>

                      {selectedClassForStudents && (
                        <button
                          onClick={() => setSelectedClassForStudents("")}
                          className="text-xs font-black text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-xl transition-all flex items-center gap-1"
                        >
                          Show All Classes ✕
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Student Cards */}
                  {filteredStudents.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-3xl border border-dashed border-slate-200">
                      <User size={36} className="mx-auto text-slate-300 mb-2" />
                      <p className="text-sm font-bold text-slate-600">
                        {selectedClassObj 
                          ? `No students found in ${selectedClassObj.cname || selectedClassObj.name}`
                          : "No students match your criteria"
                        }
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Try selecting another class or clearing search.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                      {filteredStudents.map(student => {
                        const studentClassName = getClassName(student.cid || student.classId || student.class);
                        return (
                          <div 
                            key={student.sid || student.id}
                            className="bg-slate-50/80 hover:bg-white p-6 rounded-3xl border border-slate-200/80 hover:border-indigo-300 hover:shadow-lg transition-all duration-300 flex flex-col justify-between group"
                          >
                            <div className="space-y-3">
                              <div className="flex items-start justify-between">
                                <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center font-black text-white text-xl shadow-md shadow-indigo-500/20">
                                  {(student.name || student.sname || "S")[0]}
                                </div>
                                <span className="px-3 py-1 bg-white border border-slate-200 rounded-full text-[10px] font-black text-indigo-600">
                                  {studentClassName}
                                </span>
                              </div>

                              <div>
                                <h4 className="font-black text-slate-900 text-base group-hover:text-indigo-600 transition-colors">
                                  {student.name || student.sname}
                                </h4>
                                {(() => {
                                  const parentObj = getParentForStudent(student);
                                  const parentName = student.father || parentObj?.pname || parentObj?.name;
                                  const parentId = student.pid ?? parentObj?.pid ?? parentObj?.id;
                                  return parentName ? (
                                    <p className="text-xs text-slate-500 font-semibold mt-0.5">
                                      Parent: {parentName}{parentId ? ` (PID: ${parentId})` : ''}
                                    </p>
                                  ) : null;
                                })()}
                                {student.email && (
                                  <p className="text-[11px] text-slate-400 font-medium truncate mt-0.5">{student.email}</p>
                                )}
                              </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-slate-200/60 flex items-center gap-2">
                              <button
                                onClick={() => handleOpenDiaryForStudent(student, "Homework")}
                                className="flex-1 py-2 px-2 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 shadow-sm active:scale-95"
                              >
                                <User size={13} /> Diary
                              </button>
                              <button
                                onClick={() => handleOpenDiaryForStudent(student, "Note")}
                                className="py-2 px-2.5 bg-slate-100 hover:bg-slate-800 text-slate-700 hover:text-white rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1"
                                title="Send private note to student"
                              >
                                <FileText size={13} /> Note
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Recent Diaries Grid */}
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Recent Posted Diaries</h3>
                </div>
                <button onClick={() => setTab("diary")} className="text-blue-600 hover:text-blue-800 text-xs font-black uppercase flex items-center gap-1">
                  View All Diaries ({myDiaries.length}) <ArrowRight size={14} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {myDiaries.slice(0, 3).map(d => {
                  const isSingleStudent = d.targetType === "student" || d.studentId || d.studentName;
                  return (
                    <div key={d.id} className="bg-white p-6 rounded-3xl border border-slate-200/70 shadow-sm space-y-4 hover:shadow-md transition-all">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase">{d.subject}</span>
                        {isSingleStudent ? (
                          <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200/80 rounded-lg text-[10px] font-black flex items-center gap-1">
                            <User size={12} /> Student: {d.studentName || 'Single'}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded-lg text-[10px] font-black flex items-center gap-1">
                            <Users size={12} /> Whole Class
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-slate-700 line-clamp-2">{d.description}</p>
                      {d.teacherNote && (
                        <p className="text-xs text-slate-500 italic font-medium line-clamp-1">"{d.teacherNote}"</p>
                      )}
                      <p className="text-[10px] font-bold text-slate-400 pt-2 border-t border-slate-100">{d.class} • {d.date}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* DIARIES TAB — WITH TARGET FILTER & TARGET BADGES         */}
        {/* ======================================================== */}
        {tab === "diary" && (
          <div className="space-y-8 animate-page-in">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Class & Student Diary Management</h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button 
                  type="button"
                  onClick={() => openDiaryModal({ diaryType: "Homework", preselectMode: "all" })} 
                  className="px-6 py-4 bg-blue-600 hover:bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-xl shadow-blue-500/20 flex items-center gap-2"
                >
                  <Users size={16} /> + Broadcast Class Diary
                </button>
                <button 
                  type="button"
                  onClick={() => openDiaryModal({ diaryType: "Note", preselectMode: "none" })} 
                  className="px-6 py-4 bg-indigo-600 hover:bg-indigo-900 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-xl shadow-indigo-500/20 flex items-center gap-2"
                >
                  <User size={16} /> 📝 Send Note to Student(s)
                </button>
              </div>
            </div>

            {/* Filter controls */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              {/* Target Type Filter Pills */}
              <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1">
                <button
                  onClick={() => setDiaryTargetFilter("all")}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                    diaryTargetFilter === "all" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  All Diaries ({myDiaries.length})
                </button>
                <button
                  onClick={() => setDiaryTargetFilter("class")}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    diaryTargetFilter === "class" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Users size={14} /> Whole Class ({myDiaries.filter(d => !(d.targetType === 'student' || d.studentId || d.studentName)).length})
                </button>
                <button
                  onClick={() => setDiaryTargetFilter("student")}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    diaryTargetFilter === "student" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <User size={14} /> Single Student ({myDiaries.filter(d => d.targetType === 'student' || d.studentId || d.studentName).length})
                </button>
              </div>

              {/* Search and Category Filter */}
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:w-60">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search subject or description..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold outline-none focus:border-blue-500"
                    value={diarySearchQuery}
                    onChange={e => setDiarySearchQuery(e.target.value)}
                  />
                </div>

                <select
                  className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold outline-none text-slate-700"
                  value={diaryFilter}
                  onChange={e => setDiaryFilter(e.target.value)}
                >
                  <option value="All">All Types</option>
                  <option value="Homework">Homework</option>
                  <option value="Note">Note</option>
                  <option value="Announcement">Announcement</option>
                </select>
              </div>
            </div>

            {/* Diaries Grid */}
            {filteredDiaries.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-[36px] border border-dashed border-slate-200">
                <BookOpen size={48} className="mx-auto text-slate-300 mb-3" />
                <h3 className="text-xl font-black text-slate-800">No Diaries Found</h3>
                <p className="text-xs text-slate-400 font-medium mt-1">Try adjusting the filter pills or broadcast a new diary entry.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredDiaries.map(d => {
                  const isSingleStudent = d.targetType === "student" || d.studentId || d.studentName;
                  return (
                    <div key={d.id} className="bg-white p-8 rounded-[32px] border border-slate-200/80 shadow-sm space-y-6 flex flex-col justify-between hover:shadow-xl transition-all duration-300">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase">{d.subject}</span>
                          <span className="text-[10px] font-bold text-slate-400">{d.date}</span>
                        </div>

                        {/* Target Delivery Badge */}
                        <div>
                          {isSingleStudent ? (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-black">
                              <User size={14} className="text-amber-600" />
                              <span>Single Student: <span className="underline">{d.studentName || 'Student'}</span> ({d.class})</span>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-xl text-xs font-black">
                              <Users size={14} className="text-blue-600" />
                              <span>Whole Class: <span className="font-extrabold">{d.class}</span> (All Students)</span>
                            </div>
                          )}
                        </div>

                        <p className="text-slate-800 font-bold text-base leading-relaxed">{d.description}</p>
                        
                        {d.teacherNote && (
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs font-bold text-slate-600 italic">
                            <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-1">Teacher Instructions:</span>
                            "{d.teacherNote}"
                          </div>
                        )}

                        {d.voiceNote && (
                          <div className="pt-1">
                            <VoicePlayer
                              audioUrl={d.voiceNote}
                              title="Your Voice Note to Parents"
                              speaker="You (Teacher)"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 pt-4 border-t border-slate-100">
                        <button 
                          onClick={() => { 
                            setShowUpdateHW(d); 
                            setEditDescription(d.description || ''); 
                            setEditActivityNote(d.teacherNote || ''); 
                            setEditDiaryForm({
                              targetType: d.targetType || (d.studentName ? "student" : "class"),
                              class: d.class || '',
                              studentId: d.studentId || '',
                              studentName: d.studentName || '',
                              subject: d.subject || '',
                              type: d.type || 'Homework',
                              description: d.description || '',
                              teacherNote: d.teacherNote || '',
                              voiceNote: d.voiceNote || ''
                            });
                          }} 
                          className="flex-1 py-3 bg-blue-600 hover:bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase transition-all shadow-sm"
                        >
                          Edit
                        </button>
                        <button onClick={() => handleDeleteDiary(d.id)} className="px-4 py-3 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl text-[10px] font-black uppercase transition-all">
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* STUDENTS TAB — FULL DIRECTORY & WRITE DIARY SHORTCUTS   */}
        {/* ======================================================== */}
        {tab === "students" && (
          <div className="space-y-8 animate-page-in">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-8 rounded-[36px] border border-slate-200/80 shadow-sm">
              <div>
                <h2 className="text-3xl font-black text-slate-900">Enrolled Student Directory</h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search student..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold outline-none"
                    value={studentSearchQuery}
                    onChange={e => setStudentSearchQuery(e.target.value)}
                  />
                </div>

                <select 
                  className="px-6 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-black outline-none" 
                  value={selectedClassForStudents} 
                  onChange={e => setSelectedClassForStudents(e.target.value)}
                >
                  <option value="">All Assigned Classes ({myStudents.length} Students)</option>
                  {myClasses.map(c => (
                    <option key={c.cid || c.id} value={c.cid || c.id}>{c.cname || c.name} {c.section ? `(${c.section})` : ''}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredStudents.map(s => {
                const sClass = getClassName(s.cid || s.classId || s.class);
                return (
                  <div key={s.id || s.sid} className="bg-white p-6 rounded-[32px] border border-slate-200/80 shadow-sm flex flex-col justify-between hover:shadow-lg transition-all space-y-4">
                    <div className="text-center space-y-3">
                      <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl mx-auto flex items-center justify-center font-black text-white text-2xl shadow-md shadow-blue-500/20">
                        { (s.name || s.sname || 'S')[0] }
                      </div>
                      <div>
                        <h4 className="font-black text-slate-900 text-lg">{s.name || s.sname}</h4>
                        {s.father && <p className="text-xs text-slate-400 font-medium">S/D/O {s.father}</p>}
                      </div>
                      <p className="text-[10px] font-black text-blue-600 uppercase bg-blue-50 px-3 py-1 rounded-full inline-block">
                        {sClass}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                      <button
                        onClick={() => handleOpenDiaryForStudent(s)}
                        className="w-full py-2.5 px-3 bg-blue-600 hover:bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
                      >
                        <User size={14} /> Send Diary
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* LEAVES TAB */}
        {tab === "leaves" && (
          <div className="space-y-8 animate-page-in">
            <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Student Leave Applications</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {leaveApplications.map(leave => (
                <div key={leave.id} className="bg-white p-8 rounded-[36px] border border-slate-200/80 shadow-sm space-y-6">
                  <div className="flex items-center justify-between">
                    <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase ${
                      leave.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' : leave.status === 'Rejected' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {leave.status}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">Applied: {leave.appliedDate}</span>
                  </div>

                  <div>
                    <h3 className="text-xl font-black text-slate-900">{leave.studentName} ({leave.className})</h3>
                    <p className="text-xs text-slate-500 font-bold mt-1">Parent: {leave.parentName}</p>
                    <p className="text-sm text-slate-700 font-medium italic mt-3">"{leave.reason}"</p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-600">
                    <span>From: {leave.fromDate}</span>
                    <span>To: {leave.toDate}</span>
                  </div>

                  {leave.status === 'Pending' && (
                    <div className="flex gap-4 pt-2">
                      <button onClick={() => { updateLeaveStatus(leave.id, 'Approved'); setToast({ message: 'Leave Approved!', type: 'success' }); }} className="flex-1 py-3 bg-emerald-600 text-white font-black rounded-xl text-xs uppercase flex items-center justify-center gap-2">
                        <CheckCircle size={16} /> Approve
                      </button>
                      <button onClick={() => { updateLeaveStatus(leave.id, 'Rejected'); setToast({ message: 'Leave Rejected', type: 'error' }); }} className="flex-1 py-3 bg-red-600 text-white font-black rounded-xl text-xs uppercase flex items-center justify-center gap-2">
                        <XCircle size={16} /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NURSERY CHART TAB */}
        {tab === "nursery" && (
          <div className="space-y-8 animate-page-in">
            <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Nursery Class Activity Chart Manager</h2>
              <p className="text-slate-400 text-sm font-medium">Select and feature parent-uploaded family event photos on the Nursery class chart.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {nurseryPhotos.map(photo => (
                <div key={photo.id} className="bg-white rounded-[36px] border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between">
                  <div className="relative h-48 bg-slate-100">
                    <img src={photo.photoUrl} alt={photo.caption} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-6 space-y-4">
                    <div>
                      <h4 className="font-black text-slate-900 text-base">{photo.caption}</h4>
                      <p className="text-xs text-slate-500 font-bold mt-1">Student: {photo.studentName} • {photo.uploadedBy}</p>
                    </div>
                    <button
                      onClick={() => { toggleChartPhoto(photo.id); setToast({ message: photo.includedInChart ? 'Removed from Class Chart' : 'Featured on Class Chart!', type: 'success' }); }}
                      className={`w-full py-3.5 rounded-2xl text-xs font-black uppercase ${
                        photo.includedInChart ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white hover:bg-indigo-600'
                      }`}
                    >
                      {photo.includedInChart ? 'Featured on Class Chart ✓' : 'Pin to Class Chart'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EXAM RESULTS TAB */}
        {tab === "results" && (
          <div className="space-y-8 animate-page-in">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Quiz & Exam Marksheets</h2>
                <p className="text-slate-400 text-sm font-medium">Record quiz scores and add personalized teacher comments.</p>
              </div>
              <button onClick={() => setShowAddResultModal(true)} className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-slate-900 transition-all shadow-xl shadow-blue-500/20 flex items-center gap-2">
                <Plus size={16} /> Enter New Score
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {examResults.map(res => (
                <div key={res.id} className="bg-white p-8 rounded-[36px] border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase">{res.subject}</span>
                      <h4 className="text-xl font-black text-slate-900 mt-2">{res.studentName}</h4>
                      <p className="text-xs font-bold text-slate-400">{res.examTitle} ({res.className})</p>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl font-black text-blue-600">{res.marksObtained}/{res.totalMarks}</span>
                      <p className="text-[10px] font-black text-emerald-600 uppercase mt-1">Grade: {res.grade}</p>
                    </div>
                  </div>
                  {res.teacherComments && (
                    <div className="p-4 bg-slate-50 rounded-2xl text-xs font-bold text-slate-600 italic">
                      "{res.teacherComments}"
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NOTICES TAB */}
        {tab === "notices" && (
          <div className="space-y-8 animate-page-in">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Class Broadcast Notices</h2>
              </div>
              <button onClick={() => setShowAddNoticeModal(true)} className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 flex items-center gap-2 cursor-pointer">
                <Bell size={16} /> Broadcast Notice
              </button>
            </div>

            {classBroadcastNotices.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {classBroadcastNotices.map(notice => (
                  <div key={notice.id} className="bg-white p-8 rounded-[36px] border border-slate-200/80 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 bg-purple-50 text-purple-600 rounded-xl text-[10px] font-black uppercase">{notice.category}</span>
                      <span className="text-[10px] font-bold text-slate-400">{notice.date}</span>
                    </div>
                    <h4 className="text-xl font-black text-slate-900">{notice.title}</h4>
                    <p className="text-xs text-slate-600 font-medium leading-relaxed">{notice.content}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase pt-2 border-t border-slate-50">By: {notice.sentBy} • Target: {notice.targetAudience}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-16 text-center bg-white rounded-[36px] border-2 border-dashed border-slate-200 space-y-2">
                <Bell size={40} className="mx-auto text-slate-300" />
                <h4 className="text-lg font-black text-slate-900">No Class Broadcasts Yet</h4>
              </div>
            )}
          </div>
        )}

        {/* PTM TAB */}
        {tab === "ptm" && (
          <div className="space-y-8 animate-page-in">
            <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Parent Teacher Meeting (PTM) Schedule</h2>
              <p className="text-slate-400 text-sm font-medium">Manage parent meeting requests and appointment slots.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {ptmAppointments.map(ptm => (
                <div key={ptm.id} className="bg-white p-8 rounded-[36px] border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase ${
                      ptm.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      {ptm.status}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{ptm.requestedDate} @ {ptm.requestedTime}</span>
                  </div>

                  <div>
                    <h4 className="text-xl font-black text-slate-900">Parent: {ptm.parentName}</h4>
                    <p className="text-xs font-bold text-slate-500 mt-1">Student: {ptm.studentName} ({ptm.className})</p>
                    <p className="text-xs text-slate-600 font-medium italic mt-2">Topic: "{ptm.topic}"</p>
                  </div>

                  {ptm.status === 'Pending' && (
                    <button onClick={() => { updatePTMStatus(ptm.id, 'Confirmed'); setToast({ message: 'Meeting slot confirmed!', type: 'success' }); }} className="w-full py-3 bg-emerald-600 text-white rounded-xl font-black text-xs uppercase">
                      Confirm Appointment Slot
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REVIEWS TAB */}
        {tab === "reviews" && (
          <div className="space-y-8 animate-page-in">
            <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Parent Feedback & Ratings</h2>
              <p className="text-slate-400 text-sm font-medium">Reviews submitted by parents regarding daily homework and teaching guidance.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {teacherReviews.map(rev => (
                <div key={rev.id} className="bg-white p-8 rounded-[36px] border border-slate-200/80 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} size={16} className="text-amber-500 fill-amber-500" />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">{rev.date}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-700 italic">"{rev.comment}"</p>
                  <p className="text-[10px] font-black text-slate-400 uppercase pt-2 border-t border-slate-50">By: {rev.parentName} (Student: {rev.studentName})</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {tab === "profile" && (
          <div className="max-w-3xl mx-auto py-8 animate-page-in">
            <div className="bg-white p-10 sm:p-12 rounded-[40px] border border-slate-200/80 shadow-sm text-center space-y-6">
              <div className="w-24 h-24 bg-blue-600 rounded-3xl mx-auto flex items-center justify-center text-white text-4xl font-black shadow-lg shadow-blue-500/20">{teacherName[0]}</div>
              <div>
                <h2 className="text-3xl font-black text-slate-900">{teacherName}</h2>
                <p className="text-xs font-bold text-slate-400 uppercase mt-1">
                  {isClassTeacher ? `Class Teacher · ${getClassName(liveTeacherRecord?.cid)}` : 'Subject Teacher'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left pt-2">
                <div className="p-4 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-indigo-600 tracking-wider">🎓 Degree / Qualification</p>
                  <p className="text-sm font-black text-slate-900 mt-1">{teacherQualification || 'Not specified'}</p>
                </div>
                <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-emerald-700 tracking-wider">💼 Teaching Experience</p>
                  <p className="text-sm font-black text-slate-900 mt-1">{teacherExperience || 'Not specified'}</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">📚 Subjects Taught</p>
                  <p className="text-sm font-bold text-slate-800 mt-1">{mySubjects.join(", ")}</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">✉️ Contact Info</p>
                  <p className="text-sm font-bold text-slate-800 mt-1 break-all">{liveTeacherRecord?.email || 'N/A'}</p>
                  {liveTeacherRecord?.phoneno && (
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">📞 {liveTeacherRecord.phoneno}</p>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button onClick={() => { logout(); window.location.href = "/"; }} className="px-8 py-4 bg-red-600 text-white rounded-2xl font-black text-xs uppercase hover:bg-red-700 transition-all">Sign Out Account</button>
              </div>
            </div>
          </div>
        )}

        {/* PARENT VOICE NOTES TAB */}
        {tab === "parentMessages" && (
          <div className="space-y-8 animate-page-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
                <span className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <Mic size={21} />
                </span>
                Parent Voice Notes
              </h2>
              <div className="flex items-center gap-2">
                <span className="px-4 py-2 bg-purple-50 text-purple-700 rounded-2xl text-xs font-black border border-purple-200">
                  {myParentMessages.length} Received
                </span>
              </div>
            </div>

            {myParentMessages.length === 0 ? (
              <div className="bg-white rounded-[32px] p-16 border-2 border-dashed border-slate-200 text-center space-y-3">
                <div className="w-16 h-16 rounded-3xl bg-purple-50 text-purple-500 mx-auto flex items-center justify-center">
                  <Mic size={30} />
                </div>
                <h3 className="font-display text-xl font-extrabold text-slate-800">No Parent Voice Notes Yet</h3>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {myParentMessages.map(msg => (
                  <div key={msg.id} className="surface-elevated rounded-[28px] p-6 space-y-4">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-xl bg-purple-50 text-purple-700 text-[10px] font-black uppercase tracking-wider">
                            Parent: {msg.parentName || "Parent"}
                          </span>
                          <span className="text-xs font-bold text-slate-400">
                            {msg.createdAt ? new Date(msg.createdAt).toLocaleDateString() : ""}
                          </span>
                        </div>
                        <h4 className="text-base font-black text-slate-900 mt-1">
                          {msg.studentName} {msg.className ? <span className="text-xs font-bold text-slate-400">({msg.className})</span> : null}
                        </h4>
                        {msg.subject && (
                          <p className="text-xs font-bold text-blue-600 mt-0.5">
                            {msg.subject}
                          </p>
                        )}
                      </div>
                      <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase shrink-0 ${
                        msg.replyText || msg.replyVoiceNote
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {msg.replyText || msg.replyVoiceNote ? "Replied" : "Awaiting Reply"}
                      </span>
                    </div>

                    {/* MESSAGE BODY / VOICE NOTE */}
                    <div className="space-y-2.5">
                      {msg.voiceNote && (
                        <VoicePlayer
                          audioUrl={msg.voiceNote}
                          textFallback={msg.messageText}
                          speaker={msg.parentName || "Parent"}
                          title="Parent's Voice Note"
                        />
                      )}

                      {msg.messageText && msg.messageText !== "Voice note sent by parent" && (
                        <p className="text-xs font-bold text-slate-700 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                          {msg.messageText}
                        </p>
                      )}
                    </div>

                    {/* EXISTING TEACHER REPLY */}
                    {(msg.replyText || msg.replyVoiceNote) && (
                      <div className="bg-blue-50/60 p-4 rounded-2xl border border-blue-200/60 space-y-2">
                        <span className="text-[10px] font-black text-blue-800 uppercase tracking-wider flex items-center gap-1">
                          <CheckCircle size={13} className="text-blue-600" /> Your Reply
                        </span>
                        {msg.replyVoiceNote && (
                          <VoicePlayer
                            audioUrl={msg.replyVoiceNote}
                            textFallback={msg.replyText}
                            speaker="You (Teacher)"
                            title="Your Voice Reply"
                          />
                        )}
                        {msg.replyText && (
                          <p className="text-xs font-bold text-slate-700 bg-white/80 p-3 rounded-xl border border-blue-100">
                            {msg.replyText}
                          </p>
                        )}
                      </div>
                    )}

                    {/* ACTION BUTTON */}
                    <div className="pt-2 border-t border-slate-100 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMessageForReply(msg);
                          setTeacherReplyText(msg.replyText || "");
                          setTeacherReplyVoice(msg.replyVoiceNote || null);
                        }}
                        className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-sm cursor-pointer"
                      >
                        <MessageCircle size={15} />
                        {msg.replyText || msg.replyVoiceNote ? "Update Reply" : "Reply to Parent"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* ======================================================== */}
      {/* CREATE NEW DIARY / SEND NOTE MODAL                       */}
      {/* ======================================================== */}
      {showAddDiary && (() => {
        const isNoteModal = diaryModalMode === "note";
        const singleSelectedStudent = selectedStudentIdsForDiary.length === 1
          ? studentsForModal.find(s => String(s.sid || s.id) === selectedStudentIdsForDiary[0])
          : null;
        const singleSelectedName = singleSelectedStudent?.name || singleSelectedStudent?.sname || "Student";
        const isComplaintNote = (newDiary.type || "").toLowerCase().includes("complaint");
        const actionLabel = isNoteModal
          ? (isComplaintNote ? "Complaint Note" : "Study Note")
          : (newDiary.type || "Diary");

        return (
        <Modal 
          title={isNoteModal ? "📝 Send Note" : "📚 Create Diary Entry"}
          onClose={() => setShowAddDiary(false)}
        >
          <div className="space-y-5 p-1">

            {/* ── CLASS SELECTOR ── */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen size={14} className="text-blue-600" /> Select Class
              </label>
              <Select 
                options={classOptions.length > 0 ? classOptions : [
                  "Grade 6-A", "Grade 6-B", "Grade 10-A", "Grade 10-B", "Nursery-A"
                ]} 
                value={newDiary.class} 
                onChange={val => {
                  setNewDiary({ ...newDiary, class: val, studentId: "", studentName: "" });
                  setSelectedStudentIdsForDiary([]);
                }} 
                placeholder="Select Class..." 
              />
            </div>

            {/* ── STUDENT SELECTION PANEL ── */}
            {newDiary.class && (
              <div className="bg-white border border-indigo-200/90 rounded-2xl overflow-hidden">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-indigo-50/70 border-b border-indigo-200/60">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Users size={14} className="text-indigo-600" />
                    Students of {newDiary.class} ({selectedStudentIdsForDiary.length}/{studentsForModal.length})
                  </h4>
                  {/* SELECT ALL / CLEAR ALL */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleSelectAllStudentsInModal}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                    >
                      <CheckCheck size={13} /> Select All ({studentsForModal.length})
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAllStudentsInModal}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      ✕ Clear
                    </button>
                  </div>
                </div>

                {/* Search box (only if >5 students) */}
                {studentsForModal.length > 5 && (
                  <div className="px-4 pt-3">
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search student by name..."
                        value={studentSearchInModal}
                        onChange={e => setStudentSearchInModal(e.target.value)}
                        className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-400"
                      />
                    </div>
                  </div>
                )}

                {/* Student list */}
                <div className="p-3">
                  {studentsForModal.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center font-medium">
                      No enrolled students found in this class.
                    </p>
                  ) : (
                    <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                      {studentsForModal
                        .filter(st => {
                          if (!studentSearchInModal) return true;
                          const q = studentSearchInModal.toLowerCase().trim();
                          const sName = (st.name || st.sname || "").toLowerCase();
                          const sFather = (st.father || "").toLowerCase();
                          return sName.includes(q) || sFather.includes(q);
                        })
                        .map(st => {
                          const sid = String(st.sid || st.id);
                          const isChecked = selectedStudentIdsForDiary.includes(sid);
                          return (
                            <div
                              key={sid}
                              onClick={() => handleToggleStudentInModal(sid)}
                              className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                                isChecked
                                  ? "bg-indigo-50/90 border-indigo-400 text-indigo-900 shadow-sm"
                                  : "bg-slate-50/60 hover:bg-slate-100 border-slate-200 text-slate-700"
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                                  isChecked
                                    ? "bg-indigo-600 border-indigo-600"
                                    : "bg-white border-slate-300"
                                }`}>
                                  {isChecked && (
                                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                  )}
                                </div>
                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs text-white ${
                                  isChecked ? "bg-indigo-600" : "bg-slate-400"
                                }`}>
                                  {(st.name || st.sname || "S")[0]}
                                </div>
                                <div>
                                  <span className="text-xs font-black block">
                                    {st.name || st.sname}
                                  </span>
                                  {(() => {
                                    const parentObj = getParentForStudent(st);
                                    const pName = st.father || parentObj?.pname || parentObj?.name;
                                    return pName ? (
                                      <span className="text-[10px] text-slate-500 font-medium block">
                                        Parent: {pName}
                                      </span>
                                    ) : null;
                                  })()}
                                </div>
                              </div>
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-500">
                                #{sid}
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              </div>
            )}

            <input type="hidden" value={newDiary.targetType} />

            {/* NOTE CATEGORY SELECTOR (ONLY IN NOTE MODE — STUDY NOTE VS PARENT-ONLY COMPLAINT) */}
            {isNoteModal && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Note Category</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setNewDiary({ ...newDiary, type: "Study Note" })}
                    className={`py-3 px-4 rounded-2xl border-2 text-xs font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      !isComplaintNote
                        ? "bg-indigo-50 border-indigo-500 text-indigo-800 shadow-xs"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-white"
                    }`}
                  >
                    <span>📚 Study Note</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white/80 text-indigo-600 border border-indigo-100">
                      Parent &amp; Tutor
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewDiary({ ...newDiary, type: "Complaint Note" })}
                    className={`py-3 px-4 rounded-2xl border-2 text-xs font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      isComplaintNote
                        ? "bg-rose-50 border-rose-500 text-rose-800 shadow-xs"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-white"
                    }`}
                  >
                    <span>🔒 Complaint / Personal</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white/80 text-rose-600 border border-rose-100">
                      Parent Only
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* SUBJECT (AND ENTRY TYPE ONLY FOR DIARY MODE — HIDDEN WHEN WRITING A NOTE) */}
            <div className={`grid grid-cols-1 ${isNoteModal ? '' : 'sm:grid-cols-2'} gap-4`}>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Subject
                </label>

                <input 
                  type="text" 
                  required
                  placeholder="e.g. Mathematics, Science..." 
                  className="w-full px-5 py-3.5 rounded-2xl border bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-blue-500 outline-none font-bold text-sm transition-all"
                  value={newDiary.subject} 
                  onChange={e => setNewDiary({ ...newDiary, subject: e.target.value })} 
                />

                {(() => {
                  const matchedCls = myClasses.find(c => {
                    const name = c.cname || c.name || c.Cname || '';
                    const sec = c.section || c.Section;
                    const label = sec ? `${name} (${sec})` : name;
                    return label.toLowerCase() === (newDiary.class || '').toLowerCase() || name.toLowerCase() === (newDiary.class || '').toLowerCase();
                  });
                  const classSpecificSubs = matchedCls ? getTeacherSubjectsForClass(matchedCls) : mySubjects;
                  const subjectOptions = classSpecificSubs.length > 0 ? classSpecificSubs : mySubjects;
                  if (subjectOptions.length === 0) return null;
                  return (
                    <div className="flex flex-wrap gap-1.5">
                      {subjectOptions.map(sub => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => setNewDiary({ ...newDiary, subject: sub })}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                            (newDiary.subject || '').toLowerCase() === sub.toLowerCase()
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/60'
                          }`}
                        >
                          <span>{(newDiary.subject || '').toLowerCase() === sub.toLowerCase() ? '✓' : '•'}</span>
                          <span>{sub}</span>
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {!isNoteModal && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 block">Entry Type</label>
                  <Select 
                    options={["Homework", "Announcement", "Test Preparation"]} 
                    value={newDiary.type} 
                    onChange={val => setNewDiary({ ...newDiary, type: val })} 
                    placeholder="Select Type..." 
                  />
                </div>
              )}
            </div>

            {/* MESSAGE / DETAILS */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 block">
                {isNoteModal ? "Note Message" : "Homework Details"}
              </label>
              <textarea 
                rows="4" 
                placeholder={isNoteModal
                  ? "Write your note here..."
                  : "Write homework details, page numbers, exercises..."} 
                className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none focus:bg-white focus:border-blue-500" 
                value={newDiary.description} 
                onChange={e => {
                  setDiaryFormError("");
                  setNewDiary({ ...newDiary, description: e.target.value });
                }} 
              />
            </div>

            {/* OPTIONAL REMARKS (DIARY MODE ONLY) */}
            {!isNoteModal && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Teacher Remarks (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. Bring geometry box tomorrow" 
                  className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm focus:bg-white focus:border-blue-500" 
                  value={newDiary.teacherNote} 
                  onChange={e => {
                    setDiaryFormError("");
                    setNewDiary({ ...newDiary, teacherNote: e.target.value });
                  }} 
                />
              </div>
            )}

            {/* VOICE NOTE RECORDER */}
            <VoiceRecorder 
              label="Voice Note (Optional)"
              onAudioReady={(base64) => {
                setDiaryFormError("");
                setNewDiary(prev => ({ ...prev, voiceNote: base64 }));
              }}
              onAudioClear={() => setNewDiary(prev => ({ ...prev, voiceNote: "" }))}
              existingAudio={newDiary.voiceNote || null}
            />

            {/* INLINE FORM VALIDATION / ERROR MESSAGE */}
            {diaryFormError && (
              <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs font-bold flex items-center gap-2">
                <span>⚠️</span>
                <span>{diaryFormError}</span>
              </div>
            )}

            {/* SUBMIT BUTTON */}
            <button 
              type="button"
              onClick={handleAddDiary} 
              disabled={isSendingDiary || !newDiary.class || selectedStudentIdsForDiary.length === 0}
              className="w-full py-4 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSendingDiary
                ? `⏳ Sending ${actionLabel}...`
                : !newDiary.class
                ? `Select a Class First`
                : selectedStudentIdsForDiary.length === 0
                ? `Select Student(s) Above`
                : studentsForModal.length > 1 && selectedStudentIdsForDiary.length === studentsForModal.length
                ? `Send ${actionLabel} to Whole Class (${selectedStudentIdsForDiary.length})`
                : selectedStudentIdsForDiary.length === 1
                ? `Send ${actionLabel} to ${singleSelectedName}`
                : `Send ${actionLabel} to ${selectedStudentIdsForDiary.length} Students`
              }
            </button>
          </div>
        </Modal>
        );
      })()}

      {/* ======================================================== */}
      {/* UPDATE / EDIT DIARY MODAL                                */}
      {/* ======================================================== */}
      {showUpdateHW && (
        <Modal title={`Edit Diary Entry — ${editDiaryForm.subject || showUpdateHW.subject || 'Class Diary'}`} onClose={() => setShowUpdateHW(null)}>
          <div className="space-y-6 p-2">
            {/* Target Selector in Edit */}
            <div className="grid grid-cols-2 gap-3 p-1.5 bg-slate-100 rounded-2xl">
              <button
                type="button"
                onClick={() => setEditDiaryForm({ ...editDiaryForm, targetType: "class", studentId: "", studentName: "" })}
                className={`py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  editDiaryForm.targetType === "class"
                    ? "bg-white text-blue-600 shadow-md shadow-blue-500/10"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Users size={16} /> 🏫 Whole Class
              </button>
              <button
                type="button"
                onClick={() => setEditDiaryForm({ ...editDiaryForm, targetType: "student" })}
                className={`py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  editDiaryForm.targetType === "student"
                    ? "bg-white text-indigo-600 shadow-md shadow-indigo-500/10"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <User size={16} /> 👤 Single Student
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Target Class</label>
                <Select 
                  options={classOptions.length > 0 ? classOptions : [
                    "Grade 6-A", "Grade 6-B", "Grade 10-A", "Grade 10-B", "Nursery-A"
                  ]} 
                  value={editDiaryForm.class || showUpdateHW.class} 
                  onChange={val => setEditDiaryForm({ ...editDiaryForm, class: val })} 
                  placeholder="Select Class..." 
                />
              </div>

              {editDiaryForm.targetType === "student" && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Target Student</label>
                  <select
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-bold outline-none text-slate-800"
                    value={editDiaryForm.studentId}
                    onChange={e => {
                      const sid = e.target.value;
                      const sObj = (data?.students || []).find(s => String(s.sid || s.id) === String(sid));
                      setEditDiaryForm({
                        ...editDiaryForm,
                        studentId: sid,
                        studentName: sObj?.name || sObj?.sname || ""
                      });
                    }}
                  >
                    <option value="">Select Student...</option>
                    {(data?.students || []).map(st => (
                      <option key={st.sid || st.id} value={st.sid || st.id}>
                        {st.name || st.sname}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {!(editDiaryForm.type || showUpdateHW.type || "").toLowerCase().includes("note") ? (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Entry Type</label>
                  <Select 
                    options={["Homework", "Announcement", "Test Preparation"]} 
                    value={editDiaryForm.type || showUpdateHW.type || "Homework"} 
                    onChange={val => setEditDiaryForm({ ...editDiaryForm, type: val })} 
                    placeholder="Select Type..." 
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500">Note Category</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditDiaryForm({ ...editDiaryForm, type: "Study Note" })}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold cursor-pointer ${
                        !(editDiaryForm.type || showUpdateHW.type || "").toLowerCase().includes("complaint")
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      📚 Study Note
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditDiaryForm({ ...editDiaryForm, type: "Complaint Note" })}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold cursor-pointer ${
                        (editDiaryForm.type || showUpdateHW.type || "").toLowerCase().includes("complaint")
                          ? "bg-rose-600 text-white border-rose-600"
                          : "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      🔒 Parent Only
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Subject</label>
              <input 
                type="text" 
                placeholder="e.g. Mathematics, Science..." 
                className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" 
                value={editDiaryForm.subject} 
                onChange={e => setEditDiaryForm({ ...editDiaryForm, subject: e.target.value })} 
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">
                {(editDiaryForm.type || showUpdateHW.type || "").toLowerCase().includes("note") ? "Note Message" : "Homework Details"}
              </label>
              <textarea 
                rows="4" 
                placeholder={(editDiaryForm.type || showUpdateHW.type || "").toLowerCase().includes("note") ? "Write note message..." : "Type homework assignment details..."} 
                className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" 
                value={editDiaryForm.description} 
                onChange={e => {
                  setEditDiaryForm({ ...editDiaryForm, description: e.target.value });
                  setEditDescription(e.target.value);
                }} 
              />
            </div>

            {!(editDiaryForm.type || showUpdateHW.type || "").toLowerCase().includes("note") && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Teacher Remarks (Optional)</label>
                <input 
                  type="text" 
                  placeholder="e.g. Bring geometry box tomorrow" 
                  className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" 
                  value={editDiaryForm.teacherNote} 
                  onChange={e => {
                    setEditDiaryForm({ ...editDiaryForm, teacherNote: e.target.value });
                    setEditActivityNote(e.target.value);
                  }} 
                />
              </div>
            )}

            {/* VOICE NOTE RECORDER (UPDATE) */}
            <VoiceRecorder 
              label="Voice Note (Optional)"
              onAudioReady={(base64) => setEditDiaryForm(prev => ({ ...prev, voiceNote: base64 }))}
              onAudioClear={() => setEditDiaryForm(prev => ({ ...prev, voiceNote: "" }))}
              existingAudio={editDiaryForm.voiceNote || null}
            />

            <div className="flex gap-3">
              <button 
                onClick={handleSaveUpdate} 
                className="flex-1 py-4 bg-blue-600 hover:bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all"
              >
                Save Changes
              </button>
              <button 
                onClick={() => setShowUpdateHW(null)} 
                className="px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-wider transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ENTER EXAM RESULT MODAL */}
      {showAddResultModal && (
        <Modal title="Enter Quiz / Exam Result" onClose={() => setShowAddResultModal(false)}>
          <form onSubmit={handleResultSubmit} className="space-y-4 p-2">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Student Name</label>
              <input type="text" required placeholder="Full student name" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={resultForm.studentName} onChange={e => setResultForm({ ...resultForm, studentName: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Exam Title</label>
                <input type="text" placeholder="e.g. Quiz 1, Midterm" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={resultForm.examTitle} onChange={e => setResultForm({ ...resultForm, examTitle: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Subject</label>
                <input type="text" placeholder="Subject name" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={resultForm.subject} onChange={e => setResultForm({ ...resultForm, subject: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Marks Obtained</label>
                <input type="number" required placeholder="48" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={resultForm.marksObtained} onChange={e => setResultForm({ ...resultForm, marksObtained: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Total Marks</label>
                <input type="number" placeholder="50" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={resultForm.totalMarks} onChange={e => setResultForm({ ...resultForm, totalMarks: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Grade</label>
                <input type="text" placeholder="A+" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={resultForm.grade} onChange={e => setResultForm({ ...resultForm, grade: e.target.value })} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Teacher Remarks / Comments</label>
              <textarea rows="3" placeholder="Remarks visible to parent..." className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" value={resultForm.teacherComments} onChange={e => setResultForm({ ...resultForm, teacherComments: e.target.value })} />
            </div>

            <button type="submit" className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase">Record Score & Remarks</button>
          </form>
        </Modal>
      )}

      {/* BROADCAST NOTICE MODAL */}
      {showAddNoticeModal && (
        <Modal title="Broadcast Class Notice" onClose={() => setShowAddNoticeModal(false)}>
          <form onSubmit={handleNoticeSubmit} className="space-y-4 p-2">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Notice Title</label>
              <input type="text" required placeholder="Headline..." className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={noticeForm.title} onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })} />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Detailed Message</label>
              <textarea required rows="4" placeholder="Notice content for parents..." className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" value={noticeForm.content} onChange={e => setNoticeForm({ ...noticeForm, content: e.target.value })} />
            </div>

            <button type="submit" className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase">Send Circular to Parents</button>
          </form>
        </Modal>
      )}

      {/* TEACHER REPLY MODAL */}
      {selectedMessageForReply && (
        <Modal 
          title={`Reply to Parent: ${selectedMessageForReply.parentName || "Parent"}`} 
          onClose={() => {
            setSelectedMessageForReply(null);
            setTeacherReplyText("");
            setTeacherReplyVoice(null);
          }}
        >
          <div className="space-y-5 p-2">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1">
              <p className="font-bold text-slate-500">Student: <span className="text-slate-800 font-black">{selectedMessageForReply.studentName} ({selectedMessageForReply.className})</span></p>
              {selectedMessageForReply.subject && (
                <p className="font-bold text-slate-500">Subject: <span className="text-slate-800 font-black">{selectedMessageForReply.subject}</span></p>
              )}
            </div>

            {selectedMessageForReply.voiceNote && (
              <div className="p-4 bg-purple-50/60 border border-purple-200 rounded-2xl space-y-2">
                <span className="text-[10px] font-black text-purple-900 uppercase tracking-wider">Original Parent Voice Note:</span>
                <VoicePlayer 
                  audioUrl={selectedMessageForReply.voiceNote} 
                  speaker={selectedMessageForReply.parentName || "Parent"}
                  textFallback={selectedMessageForReply.messageText}
                />
              </div>
            )}

            {/* RECORD TEACHER VOICE REPLY */}
            <VoiceRecorder
              label="Voice Reply (Optional)"
              onAudioReady={(b64) => setTeacherReplyVoice(b64)}
              onAudioClear={() => setTeacherReplyVoice(null)}
              existingAudio={teacherReplyVoice}
            />

            {/* TEXT REPLY (OPTIONAL) */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">Written Reply / Text Message (Optional)</label>
              <textarea 
                rows="3" 
                placeholder="Type your written response here..." 
                className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none focus:bg-white focus:border-purple-500" 
                value={teacherReplyText} 
                onChange={e => setTeacherReplyText(e.target.value)} 
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button 
                onClick={handleSendTeacherReply} 
                className="flex-1 py-4 bg-purple-600 hover:bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-500/20"
              >
                Send Reply to Parent
              </button>
              <button 
                onClick={() => {
                  setSelectedMessageForReply(null);
                  setTeacherReplyText("");
                  setTeacherReplyVoice(null);
                }} 
                className="px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-wider transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}

      <Footer />
    </div>
  );
};

export default TeacherDashboard;