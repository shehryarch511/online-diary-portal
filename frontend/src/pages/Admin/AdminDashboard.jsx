import React, { useState, useContext, useMemo, useEffect } from 'react';
import { Users, Trash2, Edit, Plus, Search, FileText, UserPlus, School, LayoutDashboard, ShieldCheck, Activity, Settings, LogOut, Save, Bell, CheckCircle, AlertCircle, DollarSign, Calendar, MapPin, Clock, Award, BookOpen, Mail, Phone, GraduationCap } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import Modal from '../../components/Modal';
import Icon from '../../components/Icon';
import AlertMessage from '../../components/AlertMessage';
import SmartNav from '../../components/SmartNav';
import Badge from '../../components/Badge';
import Footer from '../../components/Footer';
import { validateStrongPassword, PASSWORD_RULE_HINT } from '../../utils/passwordValidator';

const AdminDashboard = () => {
  const {
    user,
    data,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    addStudent,
    updateStudent,
    deleteStudent,
    addParent,
    updateParent,
    deleteParent,
    addClass,
    updateClass,
    deleteClass,
    updateComplaintStatus,
    updatePrincipal,
    logout,
    fetchDashboardData,
    addFinanceNotice,
    updateFinanceNotice,
    deleteFinanceNotice,
    addSchoolNotice,
    updateNoticeStatus,
    deleteSchoolNotice,
    deleteAllSchoolNotices,
    updateLeaveStatus,
    updatePTMStatus,
    principalAddTutor,
    suspendTutor,
    approveTutor,
    rejectTutor
  } = useContext(AuthContext);
  
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSendingNotice, setIsSendingNotice] = useState(false);

  React.useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchDashboardData();
    setTimeout(() => setIsRefreshing(false), 500);
    setToast({ message: 'Database synchronized!', type: 'success' });
  };
  
  const [activeTab, setActiveTabState] = useState(() => {
    try { return sessionStorage.getItem('diaryportal_tab_principal') || 'teachers'; } catch { return 'teachers'; }
  });
  const setActiveTab = (next) => {
    setActiveTabState(next);
    try { sessionStorage.setItem('diaryportal_tab_principal', next); } catch {}
  };
  const [tutorSubTab, setTutorSubTab] = useState('approved'); // 'approved', 'pending', 'suspended', 'all'
  const [teacherRoleFilter, setTeacherRoleFilter] = useState('all'); // 'all', 'class', 'subject'
  const [selectedStudentClassId, setSelectedStudentClassId] = useState(''); // selected class cid in Students tab
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [editTeacher, setEditTeacher] = useState(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [showParentModal, setShowParentModal] = useState(false);
  const [editParent, setEditParent] = useState(null);
  const [showTutorModal, setShowTutorModal] = useState(false);
  const [tutorSourceMode, setTutorSourceMode] = useState('new'); // 'new' | 'teacher'
  const [selectedSchoolTeacherId, setSelectedSchoolTeacherId] = useState('');

  const [showFinanceModal, setShowFinanceModal] = useState(false);
  const [editFinance, setEditFinance] = useState(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showClassModal, setShowClassModal] = useState(false);
  const [editClass, setEditClass] = useState(null);
  const [classForm, setClassForm] = useState({
    cname: '',
    section: 'A',
    capacity: '',
    roomNo: '',
    classTeacherId: '',
    swapClassTeacher: true
  });
  const [classSearchQuery, setClassSearchQuery] = useState('');

  // Forms
  const [teacherForm, setTeacherForm] = useState({ 
    tname: '', 
    email: '', 
    subject: '', 
    password: '', 
    phoneno: '', 
    cid: '', 
    classIds: [],
    classSubjectMap: {},
    teacherType: 'ClassTeacher',
    qualification: '',
    experience: '',
    swapClassTeacher: true
  });
  const [studentForm, setStudentForm] = useState({
    sname: '',
    cid: '',
    className: '',
    section: '',
    pid: '',
    parentMode: 'new', // 'new' | 'existing'
    parentName: '',
    parentEmail: '',
    parentPhone: '',
    parentPassword: ''
  });
  const [existingParentSearch, setExistingParentSearch] = useState('');
  const [parentChildFilter, setParentChildFilter] = useState('all'); // 'all' | '1' | '2' | '3'
  const [parentSearchQuery, setParentSearchQuery] = useState('');
  const [parentForm, setParentForm] = useState({ pname: '', email: '', phoneno: '', password: '', cid: '', sid: '' });
  const [principalForm, setPrincipalForm] = useState({ 
    pname: user?.details?.pname || '', 
    email: user?.details?.email || '',
    password: '' 
  });
  const [tutorForm, setTutorForm] = useState({
    name: '',
    email: '',
    phoneno: '',
    password: '',
    subject: 'All Subjects',
    targetClasses: 'All Classes',
    location: '',
    availableSlots: '4:00 PM - 7:00 PM',
    fees: 'Rs. 10,000 / month',
    experience: ''
  });

  const [financeForm, setFinanceForm] = useState({ title: '', description: '', amount: '$50', dueDate: '', targetType: 'all', targetName: '' });
  const [noticeForm, setNoticeForm] = useState({ title: '', content: '', category: 'Notice', targetAudience: 'All Parents' });

  const [toast, setToast] = useState(null);

  const commonSubjects = [
    "Mathematics", "Science", "English", "Urdu", "Islamiyat", 
    "Computer Science", "Social Studies", "General Knowledge", "Art & Drawing"
  ];

  const specialistSubjects = [
    "Mathematics", "Physics", "Chemistry", "Biology", 
    "Computer Science", "English", "Urdu", "Islamiyat", "Social Studies"
  ];

  // Combined unique list of subjects for Tutor multi-subject selection
  const allTutorSubjects = useMemo(() => {
    const seen = new Set();
    const list = [];
    const addSub = (raw) => {
      const clean = String(raw || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    };
    (data?.subjects || []).forEach(s => addSub(s.sname || s.name || s.subject));
    commonSubjects.forEach(addSub);
    specialistSubjects.forEach(addSub);
    return list;
  }, [data?.subjects]);

  const tutorEmailSet = useMemo(() => {
    return new Set(
      (data?.tutors || [])
        .map(t => (t.email || '').toLowerCase().trim())
        .filter(Boolean)
    );
  }, [data?.tutors]);

  const parseSubjectsList = (raw) => {
    const seen = new Set();
    const list = [];
    String(raw || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .forEach(s => {
        const key = s.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          list.push(s);
        }
      });
    return list;
  };

  const handleToggleClassTeacherSubject = (sub) => {
    const currentSubs = parseSubjectsList(teacherForm.subject);
    const exists = currentSubs.some(s => s.toLowerCase() === sub.toLowerCase());
    const updated = exists
      ? currentSubs.filter(s => s.toLowerCase() !== sub.toLowerCase())
      : [...currentSubs, sub];

    // Keep any per-class subject overrides in sync when subjects are added/removed
    const nextMap = { ...(teacherForm.classSubjectMap || {}) };
    Object.keys(nextMap).forEach(cidKey => {
      if (exists) {
        nextMap[cidKey] = (nextMap[cidKey] || []).filter(s => s.toLowerCase() !== sub.toLowerCase());
      } else if (!(nextMap[cidKey] || []).some(s => s.toLowerCase() === sub.toLowerCase())) {
        nextMap[cidKey] = [...(nextMap[cidKey] || []), sub];
      }
    });

    setTeacherForm({ ...teacherForm, subject: updated.join(', '), classSubjectMap: nextMap });
  };

  const handleToggleSubjectTeacherClass = (cidVal) => {
    const cidStr = String(cidVal);
    const current = (teacherForm.classIds || []).map(String);
    const exists = current.includes(cidStr);
    const updated = exists ? current.filter(id => id !== cidStr) : [...current, cidStr];
    const nextMap = { ...(teacherForm.classSubjectMap || {}) };
    if (exists) delete nextMap[cidStr];
    setTeacherForm({ ...teacherForm, classIds: updated, classSubjectMap: nextMap });
  };

  const handleTogglePerClassSubject = (cidVal, sub) => {
    const cidStr = String(cidVal);
    const allSelectedSubs = parseSubjectsList(teacherForm.subject);
    const currentForClass = teacherForm.classSubjectMap?.[cidStr]
      ? [...teacherForm.classSubjectMap[cidStr]]
      : [...allSelectedSubs];
    const exists = currentForClass.some(s => s.toLowerCase() === sub.toLowerCase());
    let updated;
    if (exists) {
      if (currentForClass.length <= 1) return; // keep at least 1 subject per selected class
      updated = currentForClass.filter(s => s.toLowerCase() !== sub.toLowerCase());
    } else {
      updated = [...currentForClass, sub];
    }
    setTeacherForm({
      ...teacherForm,
      classSubjectMap: { ...(teacherForm.classSubjectMap || {}), [cidStr]: updated }
    });
  };

  // Helper to get formatted class name
  const getClassName = (cid) => {
    if (!cid) return 'Unassigned';
    const cls = (data?.classes || []).find(c => String(c.cid || c.id) === String(cid));
    if (!cls) return `Class ${cid}`;
    return `${cls.cname || cls.name}${cls.section ? ` (${cls.section})` : ''}`;
  };

  // Helper to gather all assigned subjects & classes for a teacher from Teacher + Teaches tables
  const getTeacherAssignmentsSummary = (teacher) => {
    const tId = String(teacher?.tid ?? teacher?.id ?? '');
    const teachesRows = (data?.teaches || []).filter(tr => String(tr.tid ?? tr.Tid ?? tr.teacherId) === tId);
    const allSubjects = data?.subjects || [];

    const subjectSeen = new Set();
    const subjects = [];
    const pushSub = (raw) => {
      const clean = String(raw || '').trim();
      if (clean && !subjectSeen.has(clean.toLowerCase())) {
        subjectSeen.add(clean.toLowerCase());
        subjects.push(clean);
      }
    };

    parseSubjectsList(teacher?.subject).forEach(pushSub);

    const isClassTeacher = teacher?.teacherType === 'ClassTeacher' && Boolean(teacher?.cid);

    const perClassMap = {};
    teachesRows.forEach(tr => {
      const cidVal = tr.cid ?? tr.Cid ?? tr.classId;
      if (isClassTeacher && String(cidVal) !== String(teacher.cid)) return;
      const sidVal = tr.sid ?? tr.Sid ?? tr.subjectId;
      const subObj = allSubjects.find(s => String(s.sid ?? s.id) === String(sidVal));
      const subName = subObj ? (subObj.sname || subObj.name || subObj.subject) : '';
      if (subName) pushSub(subName);
      if (cidVal) {
        const key = String(cidVal);
        if (!perClassMap[key]) perClassMap[key] = [];
        if (subName && !perClassMap[key].some(x => x.toLowerCase() === subName.toLowerCase())) {
          perClassMap[key].push(subName);
        }
      }
    });

    if (teacher?.cid && !perClassMap[String(teacher.cid)]) {
      perClassMap[String(teacher.cid)] = [...subjects];
    }

    const perClass = Object.keys(perClassMap).map(cidKey => ({
      cid: cidKey,
      className: getClassName(cidKey),
      subjects: perClassMap[cidKey]
    }));

    return { subjects, perClass };
  };

  // Lookup helpers for Parent <-> Student linkage
  const parentByIdMap = useMemo(() => {
    const map = {};
    (data?.parents || []).forEach(p => {
      const pid = p.pid ?? p.id;
      if (pid != null) map[String(pid)] = p;
    });
    return map;
  }, [data?.parents]);

  const getParentForStudent = (student) => {
    const pid = student?.pid ?? student?.Pid;
    if (pid != null && parentByIdMap[String(pid)]) return parentByIdMap[String(pid)];
    const sid = student?.sid ?? student?.id;
    if (sid != null) {
      return (data?.parents || []).find(p => String(p.sid ?? p.Sid) === String(sid)) || null;
    }
    return null;
  };

  const getChildrenForParent = (parent) => {
    const pid = parent?.pid ?? parent?.id;
    const directSid = parent?.sid ?? parent?.Sid;
    return (data?.students || []).filter(s =>
      (pid != null && String(s.pid ?? s.Pid) === String(pid)) ||
      (directSid != null && String(s.sid ?? s.id) === String(directSid))
    );
  };

  // Map of classes that already have a Class Teacher assigned
  const existingClassTeacherMap = useMemo(() => {
    const map = {};
    (data?.teachers || []).forEach(t => {
      const isCT = t.teacherType === 'ClassTeacher';
      const cId = t.cid ? String(t.cid) : null;
      if (isCT && cId) {
        map[cId] = t;
      }
    });
    return map;
  }, [data?.teachers]);

  // Map of (cid -> subjectLower -> [{ tid, tname }]) across ALL teachers (ClassTeacher + SubjectTeacher)
  const classSubjectOwnerMap = useMemo(() => {
    const map = {};
    const teachersList = data?.teachers || [];
    const subjectsList = data?.subjects || [];
    const teachesList = data?.teaches || [];

    const addOwner = (cidVal, subjectName, tidVal, tnameVal) => {
      if (!cidVal || !subjectName || !tidVal) return;
      const cidKey = String(cidVal);
      const subKey = String(subjectName).trim().toLowerCase();
      if (!subKey) return;
      if (!map[cidKey]) map[cidKey] = {};
      if (!map[cidKey][subKey]) map[cidKey][subKey] = [];
      if (!map[cidKey][subKey].some(o => String(o.tid) === String(tidVal))) {
        map[cidKey][subKey].push({ tid: tidVal, tname: tnameVal || `Teacher #${tidVal}` });
      }
    };

    // 1. From Teaches table
    teachesList.forEach(tr => {
      const cidVal = tr.cid ?? tr.Cid ?? tr.classId;
      const tidVal = tr.tid ?? tr.Tid ?? tr.teacherId;
      const sidVal = tr.sid ?? tr.Sid ?? tr.subjectId;
      const tObj = teachersList.find(t => String(t.tid ?? t.id) === String(tidVal));
      const sObj = subjectsList.find(s => String(s.sid ?? s.id) === String(sidVal));
      const subName = sObj ? (sObj.sname || sObj.name || sObj.subject) : '';
      if (tObj && subName) {
        addOwner(cidVal, subName, tidVal, tObj.tname || tObj.name);
      }
    });

    // 2. Fallback from Teacher.cid + Teacher.subject ONLY for legacy records with no Teaches rows
    const tidsWithTeaches = new Set(
      teachesList.map(tr => String(tr.tid ?? tr.Tid ?? tr.teacherId ?? '')).filter(Boolean)
    );
    teachersList.forEach(t => {
      const tidVal = t.tid ?? t.id;
      if (tidsWithTeaches.has(String(tidVal))) return;
      if (t.cid && t.subject) {
        parseSubjectsList(t.subject).forEach(sub => {
          addOwner(t.cid, sub, tidVal, t.tname || t.name);
        });
      }
    });

    return map;
  }, [data?.teachers, data?.subjects, data?.teaches]);

  const getSubjectConflictOwner = (cidVal, subjectName, excludeTid = null) => {
    if (!cidVal || !subjectName) return null;
    const owners = classSubjectOwnerMap[String(cidVal)]?.[String(subjectName).trim().toLowerCase()];
    if (!owners || owners.length === 0) return null;
    return owners.find(o => !excludeTid || String(o.tid) !== String(excludeTid)) || null;
  };

  const teacherCounts = useMemo(() => {
    const list = data?.teachers || [];
    const classCount = list.filter(t => t.teacherType === 'ClassTeacher' || (!t.teacherType && t.cid)).length;
    const subjectCount = list.filter(t => t.teacherType === 'SubjectTeacher' || (!t.teacherType && !t.cid)).length;
    return { all: list.length, class: classCount, subject: subjectCount };
  }, [data?.teachers]);

  // Filtering for main view
  const filteredTeachers = useMemo(() => {
    return (data?.teachers || []).filter(t => {
      const q = searchQuery.toLowerCase();
      const matchesSearch = 
        !searchQuery ||
        (t.tname || t.name || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q) ||
        (t.teacherType || '').toLowerCase().includes(q);

      if (!matchesSearch) return false;

      const isCT = t.teacherType === 'ClassTeacher' || (!t.teacherType && t.cid);
      if (teacherRoleFilter === 'class') return isCT;
      if (teacherRoleFilter === 'subject') return !isCT;
      return true;
    });
  }, [data?.teachers, searchQuery, teacherRoleFilter]);

  // Group classes by class name so Principal can pick Class and Section separately without dropdowns
  const classGroupsByName = useMemo(() => {
    const groups = [];
    const byName = {};
    (data?.classes || []).forEach(c => {
      const name = (c.cname || c.name || '').trim();
      const sec = (c.section || '').trim();
      const cid = String(c.cid ?? c.id ?? '');
      if (!name || !cid) return;
      if (!byName[name]) {
        byName[name] = { name, sections: [] };
        groups.push(byName[name]);
      }
      byName[name].sections.push({ section: sec || 'A', cid });
    });
    return groups;
  }, [data?.classes]);

  const handleSelectStudentClass = (className) => {
    const group = classGroupsByName.find(g => g.name === className);
    if (!group) return;
    const matchedSec = studentForm.section
      ? group.sections.find(s => s.section.toLowerCase() === studentForm.section.toLowerCase())
      : null;
    setStudentForm(prev => ({
      ...prev,
      className,
      section: matchedSec ? matchedSec.section : prev.section,
      cid: matchedSec ? matchedSec.cid : ''
    }));
  };

  const handleSelectStudentSection = (section) => {
    const group = classGroupsByName.find(g => g.name === studentForm.className);
    const matched = group
      ? group.sections.find(s => s.section.toLowerCase() === section.toLowerCase())
      : null;
    setStudentForm(prev => ({
      ...prev,
      section,
      cid: matched ? matched.cid : ''
    }));
  };

  // Only classes that actually have at least 1 enrolled student
  const classesWithStudents = useMemo(() => {
    const studentsList = data?.students || [];
    if (studentsList.length === 0) return [];
    const activeCidSet = new Set(
      studentsList
        .map(s => s.cid ?? s.Cid)
        .filter(cid => cid != null && String(cid) !== '')
        .map(String)
    );
    return (data?.classes || []).filter(c => activeCidSet.has(String(c.cid ?? c.id)));
  }, [data?.classes, data?.students]);

  // Keep selectedStudentClassId synced only to classes that have students
  useEffect(() => {
    if (classesWithStudents.length === 0) {
      if (selectedStudentClassId) setSelectedStudentClassId('');
      return;
    }
    if (selectedStudentClassId === 'all') return;
    const stillValid = classesWithStudents.some(c => String(c.cid ?? c.id) === String(selectedStudentClassId));
    if (!stillValid) {
      const firstCid = classesWithStudents[0].cid ?? classesWithStudents[0].id;
      if (firstCid != null) setSelectedStudentClassId(String(firstCid));
    }
  }, [classesWithStudents, selectedStudentClassId]);

  const selectedStudentClassObj = useMemo(() => {
    if (!selectedStudentClassId || selectedStudentClassId === 'all') return null;
    return classesWithStudents.find(c => String(c.cid ?? c.id) === String(selectedStudentClassId)) || null;
  }, [classesWithStudents, selectedStudentClassId]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return (data?.students || []).filter(s => {
      if (selectedStudentClassId && selectedStudentClassId !== 'all') {
        if (String(s.cid ?? s.Cid ?? '') !== String(selectedStudentClassId)) return false;
      }
      if (!q) return true;
      const parentObj = getParentForStudent(s);
      const clsName = getClassName(s.cid).toLowerCase();
      return (
        (s.sname || s.name || '').toLowerCase().includes(q) ||
        (parentObj?.pname || parentObj?.name || '').toLowerCase().includes(q) ||
        clsName.includes(q) ||
        String(s.pid || '').includes(q)
      );
    });
  }, [data?.students, data?.classes, parentByIdMap, searchQuery, selectedStudentClassId]);

  // Handlers
  const handleTeacherSubmit = async (e) => {
    e.preventDefault();
    if (!teacherForm.tname || !teacherForm.email) {
      setToast({ message: 'Name and Email are required.', type: 'error' });
      return;
    }

    // Class Teacher specific validation: must select a class
    if (teacherForm.teacherType === 'ClassTeacher' && !teacherForm.cid) {
      setToast({ message: 'Please select a class. A Class Teacher must be assigned to a class.', type: 'error' });
      return;
    }

    const selectedSubjectsList = parseSubjectsList(teacherForm.subject);
    const editingTid = editTeacher?.tid || editTeacher?.id || editTeacher?.Tid || null;

    if (selectedSubjectsList.length === 0) {
      setToast({ message: 'Please select or enter at least 1 subject.', type: 'error' });
      return;
    }

    if (!editTeacher || teacherForm.password) {
      const pwdCheck = validateStrongPassword(teacherForm.password);
      if (!pwdCheck.valid) {
        setToast({ message: pwdCheck.message, type: 'error' });
        return;
      }
    }

    const isCT = teacherForm.teacherType === 'ClassTeacher';
    const normalizedClassIds = isCT
      ? (teacherForm.cid ? [parseInt(teacherForm.cid)] : [])
      : (teacherForm.classIds || []).map(id => parseInt(id)).filter(Boolean);

    let assignments = [];
    let reassignedCount = 0;

    if (isCT) {
      if (teacherForm.cid) {
        selectedSubjectsList.forEach(sub => {
          if (getSubjectConflictOwner(teacherForm.cid, sub, editingTid)) reassignedCount++;
        });
        assignments = [{ Cid: parseInt(teacherForm.cid), Subjects: selectedSubjectsList }];
      }
    } else {
      for (const cidNum of normalizedClassIds) {
        const customSubs = teacherForm.classSubjectMap?.[String(cidNum)];
        const validCustom = (customSubs || []).filter(s => selectedSubjectsList.some(g => g.toLowerCase() === s.toLowerCase()));
        const candidateSubs = validCustom.length > 0 ? validCustom : selectedSubjectsList;
        candidateSubs.forEach(sub => {
          if (getSubjectConflictOwner(cidNum, sub, editingTid)) reassignedCount++;
        });
        assignments.push({ Cid: cidNum, Subjects: candidateSubs });
      }
    }

    const existingCT = isCT && teacherForm.cid ? existingClassTeacherMap[String(teacherForm.cid)] : null;
    const isReassigningCT = Boolean(
      existingCT && (!editingTid || String(editingTid) !== String(existingCT.tid ?? existingCT.id ?? existingCT.Tid))
    );
    const canSwapCT = Boolean(
      isReassigningCT &&
      editTeacher &&
      editTeacher.teacherType === 'ClassTeacher' &&
      editTeacher.cid &&
      String(editTeacher.cid) !== String(teacherForm.cid)
    );

    const assignedSubjectNames = [];
    const subSeen = new Set();
    const pushSub = (s) => {
      const k = s.toLowerCase();
      if (!subSeen.has(k)) { subSeen.add(k); assignedSubjectNames.push(s); }
    };
    if (assignments.length > 0) {
      assignments.forEach(a => a.Subjects.forEach(pushSub));
    } else {
      selectedSubjectsList.forEach(pushSub);
    }

    const payload = {
      Tid: editTeacher?.tid || editTeacher?.id || editTeacher?.Tid || 0,
      Tname: teacherForm.tname.trim(),
      Email: teacherForm.email.trim(),
      Subject: assignedSubjectNames.length > 0 ? assignedSubjectNames.join(', ') : (isCT ? 'All Subjects / Class Incharge' : 'General'),
      Password: teacherForm.password ? teacherForm.password.trim() : "",
      Phoneno: teacherForm.phoneno ? teacherForm.phoneno.trim() : null,
      Cid: isCT && teacherForm.cid ? parseInt(teacherForm.cid) : null,
      ClassIds: normalizedClassIds,
      Assignments: assignments,
      TeacherType: teacherForm.teacherType || 'SubjectTeacher',
      Qualification: teacherForm.qualification ? teacherForm.qualification.trim() : null,
      Experience: teacherForm.experience ? teacherForm.experience.trim() : null,
      AllowReassign: true,
      SwapClassTeacher: canSwapCT ? Boolean(teacherForm.swapClassTeacher) : false
    };

    if (editTeacher) {
      const result = await updateTeacher(payload);
      if(result?.success || result === true) {
        const msg = isReassigningCT
          ? (canSwapCT && teacherForm.swapClassTeacher
              ? `Class Teachers swapped cleanly between ${getClassName(editTeacher.cid)} and ${getClassName(teacherForm.cid)}!`
              : `Teacher updated and assigned as Class Teacher of ${getClassName(teacherForm.cid)}!`)
          : reassignedCount > 0
            ? 'Teacher updated and subject assignments reassigned cleanly!'
            : 'Teacher updated successfully!';
        setToast({ message: msg, type: 'success' });
        setShowTeacherModal(false);
      } else {
        setToast({ message: result?.message || 'Failed to update teacher.', type: 'error' });
      }
    } else {
      const result = await addTeacher(payload);
      if(result?.success || result === true) {
        setToast({ message: 'Teacher registered successfully!', type: 'success' });
        setTeacherForm({ tname: '', email: '', subject: '', password: '', phoneno: '', cid: '', classIds: [], classSubjectMap: {}, teacherType: 'ClassTeacher', qualification: '', experience: '', swapClassTeacher: true });
        setShowTeacherModal(false);
      } else {
        setToast({ message: result?.message || 'Failed to add teacher.', type: 'error' });
      }
    }
  };

  const handleStudentSubmit = async (e) => {
    e.preventDefault();

    if (!studentForm.sname || !studentForm.sname.trim()) {
      setToast({ message: 'Please enter the student full name.', type: 'error' });
      return;
    }

    if (!studentForm.cid) {
      setToast({ message: 'Please select both Class and Section.', type: 'error' });
      return;
    }

    const parsedCid = parseInt(studentForm.cid);

    // Check class student capacity before creating a new parent or enrolling
    const targetCls = (data?.classes || []).find(c => String(c.cid ?? c.id) === String(parsedCid));
    const isChangingClassOnEdit = editStudent && String(editStudent.cid ?? editStudent.Cid ?? '') !== String(parsedCid);
    if (targetCls?.capacity && targetCls.capacity > 0 && (!editStudent || isChangingClassOnEdit)) {
      const currentEnrolled = (data?.students || []).filter(s => String(s.cid ?? s.Cid ?? '') === String(parsedCid)).length;
      if (currentEnrolled >= targetCls.capacity) {
        setToast({
          message: `${targetCls.cname || targetCls.name}${targetCls.section ? ` (${targetCls.section})` : ''} is full (${currentEnrolled}/${targetCls.capacity} students).`,
          type: 'error'
        });
        return;
      }
    }

    if (editStudent) {
      let resolvedPid = studentForm.pid ? parseInt(studentForm.pid) : null;

      if (studentForm.parentMode === 'new') {
        if (!studentForm.parentName.trim() || !studentForm.parentEmail.trim()) {
          setToast({ message: 'Please enter Parent Name and Email.', type: 'error' });
          return;
        }
        const pwdCheck = validateStrongPassword(studentForm.parentPassword);
        if (!pwdCheck.valid) {
          setToast({ message: pwdCheck.message, type: 'error' });
          return;
        }
        const dupEmail = (data?.parents || []).find(
          p => (p.email || '').trim().toLowerCase() === studentForm.parentEmail.trim().toLowerCase()
        );
        if (dupEmail) {
          setToast({ message: `Parent email "${studentForm.parentEmail.trim()}" already exists. Select Existing Parent instead.`, type: 'error' });
          return;
        }
        const parentRes = await addParent({
          Pid: 0,
          Pname: studentForm.parentName.trim(),
          Email: studentForm.parentEmail.trim(),
          Phoneno: studentForm.parentPhone ? studentForm.parentPhone.trim() : '',
          Password: studentForm.parentPassword.trim(),
          Sid: null
        });
        if (!parentRes?.success) {
          setToast({ message: parentRes?.message || 'Failed to create parent account.', type: 'error' });
          return;
        }
        resolvedPid = parentRes.pid;
      }

      const payload = {
        Sid: editStudent?.sid || editStudent?.id || editStudent?.Sid || 0,
        Sname: studentForm.sname.trim(),
        Cid: parsedCid,
        Pid: resolvedPid
      };

      const success = await updateStudent(payload);
      if (success) {
        setSelectedStudentClassId(String(parsedCid));
        setToast({ message: 'Student information updated!', type: 'success' });
        setShowStudentModal(false);
      } else {
        setToast({ message: 'Failed to update student.', type: 'error' });
      }
      return;
    }

    // NEW STUDENT ENROLLMENT
    let parentPid = null;

    if (studentForm.parentMode === 'existing') {
      if (!studentForm.pid) {
        setToast({ message: 'Please select an existing parent.', type: 'error' });
        return;
      }
      parentPid = parseInt(studentForm.pid);
    } else {
      if (!studentForm.parentName.trim() || !studentForm.parentEmail.trim()) {
        setToast({ message: 'Please enter Parent Full Name and Email.', type: 'error' });
        return;
      }
      const pwdCheck = validateStrongPassword(studentForm.parentPassword);
      if (!pwdCheck.valid) {
        setToast({ message: pwdCheck.message, type: 'error' });
        return;
      }

      const dupEmail = (data?.parents || []).find(
        p => (p.email || '').trim().toLowerCase() === studentForm.parentEmail.trim().toLowerCase()
      );
      if (dupEmail) {
        setToast({ message: `A parent with email "${studentForm.parentEmail.trim()}" already exists. Switch to Existing Parent to select them.`, type: 'error' });
        return;
      }

      const parentRes = await addParent({
        Pid: 0,
        Pname: studentForm.parentName.trim(),
        Email: studentForm.parentEmail.trim(),
        Phoneno: studentForm.parentPhone ? studentForm.parentPhone.trim() : '',
        Password: studentForm.parentPassword.trim(),
        Sid: null
      });

      if (!parentRes?.success) {
        setToast({ message: parentRes?.message || 'Failed to create parent account.', type: 'error' });
        return;
      }
      parentPid = parentRes.pid;
    }

    const studentPayload = {
      Sid: 0,
      Sname: studentForm.sname.trim(),
      Cid: parsedCid,
      Pid: parentPid
    };

    const success = await addStudent(studentPayload);
    if (success) {
      setSelectedStudentClassId(String(parsedCid));
      setToast({
        message: studentForm.parentMode === 'existing'
          ? 'Student enrolled and linked to existing parent!'
          : 'Student enrolled and parent login account created!',
        type: 'success'
      });
      setStudentForm({
        sname: '',
        cid: '',
        className: '',
        section: '',
        pid: '',
        parentMode: 'new',
        parentName: '',
        parentEmail: '',
        parentPhone: '',
        parentPassword: ''
      });
      setExistingParentSearch('');
      setShowStudentModal(false);
    } else {
      setToast({ message: 'Failed to enroll student.', type: 'error' });
    }
  };

  const handleParentSubmit = async (e) => {
    e.preventDefault();

    if (!editParent || parentForm.password) {
      const pwdCheck = validateStrongPassword(parentForm.password);
      if (!pwdCheck.valid) {
        setToast({ message: pwdCheck.message, type: 'error' });
        return;
      }
    }

    const payload = {
      Pid: editParent?.pid || editParent?.id || editParent?.Pid || 0,
      Pname: parentForm.pname.trim(),
      Email: parentForm.email.trim(),
      Phoneno: parentForm.phoneno ? parentForm.phoneno.trim() : '',
      Password: parentForm.password ? parentForm.password.trim() : "",
      Sid: parentForm.sid ? parseInt(parentForm.sid) : null
    };

    if (editParent) {
      const result = await updateParent(payload);
      if (result?.success || result === true) {
        setToast({ message: 'Parent details updated!', type: 'success' });
        setParentForm({ pname: '', email: '', phoneno: '', password: '', cid: '', sid: '' });
        setShowParentModal(false);
      } else {
        setToast({ message: result?.message || 'Failed to update parent.', type: 'error' });
      }
      return;
    }

    const result = await addParent(payload);
    if (result.success) {
      setToast({
        message: parentForm.sid
          ? 'Parent added and student linked successfully!'
          : 'Parent registered successfully! You can link children anytime.',
        type: 'success'
      });
      setParentForm({ pname: '', email: '', phoneno: '', password: '', cid: '', sid: '' });
      setShowParentModal(false);
    } else {
      setToast({ message: result.message || 'Failed to add parent.', type: 'error' });
    }
  };

  const openFinanceModal = (notice = null) => {
    if (notice) {
      setEditFinance(notice);
      setFinanceForm({
        title: notice.title || '',
        description: notice.description || '',
        amount: notice.amount || '',
        dueDate: notice.dueDate || '',
        targetType: notice.targetType || 'all',
        targetName: notice.targetName || ''
      });
    } else {
      setEditFinance(null);
      setFinanceForm({ title: '', description: '', amount: '$50', dueDate: '', targetType: 'all', targetName: '' });
    }
    setShowFinanceModal(true);
  };

  const handleFinanceSubmit = async (e) => {
    e.preventDefault();
    if (!financeForm.title || !financeForm.amount) {
      setToast({ message: 'Please fill title and amount.', type: 'error' });
      return;
    }

    const defaultDue = new Date(Date.now() + 7 * 86400000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    if (editFinance) {
      const payload = {
        id: editFinance.id,
        title: financeForm.title,
        description: financeForm.description,
        amount: financeForm.amount,
        dueDate: financeForm.dueDate || defaultDue,
        targetType: financeForm.targetType,
        targetName: financeForm.targetName || (financeForm.targetType === 'all' ? 'All Parents' : ''),
        status: editFinance.status || "Unpaid"
      };
      await updateFinanceNotice(payload);
      setToast({ message: 'Finance notification updated for Parents!', type: 'success' });
    } else {
      await addFinanceNotice({
        title: financeForm.title,
        description: financeForm.description,
        amount: financeForm.amount,
        dueDate: financeForm.dueDate || defaultDue,
        targetType: financeForm.targetType,
        targetName: financeForm.targetName || (financeForm.targetType === 'all' ? 'All Parents' : ''),
        status: "Unpaid"
      });
      setToast({ message: 'Finance notification sent to Parents!', type: 'success' });
    }

    setShowFinanceModal(false);
    setEditFinance(null);
    setFinanceForm({ title: '', description: '', amount: '$50', dueDate: '', targetType: 'all', targetName: '' });
  };

  const handleDeleteFinance = async (id, title) => {
    if (!window.confirm(`Delete fee notice "${title}"?`)) return;
    await deleteFinanceNotice(id);
    setToast({ message: 'Fee notice deleted.', type: 'success' });
  };

  const handleNoticeSubmit = async (e) => {
    e.preventDefault();
    if (isSendingNotice) return;
    if (!noticeForm.title || !noticeForm.content) {
      setToast({ message: 'Please fill title and message.', type: 'error' });
      return;
    }
    setIsSendingNotice(true);
    try {
      const audience = noticeForm.targetAudience || 'All Parents';
      await addSchoolNotice({
        title: noticeForm.title,
        content: noticeForm.content,
        category: noticeForm.category || 'Notification',
        targetAudience: audience,
        sentBy: 'Principal'
      });
      setToast({ message: `Notification sent to ${audience}!`, type: 'success' });
      setShowNoticeModal(false);
      setNoticeForm({ title: '', content: '', category: 'Notification', targetAudience: 'All Parents' });
    } finally {
      setIsSendingNotice(false);
    }
  };

  const handleDeleteNotice = async (id, title) => {
    if (!window.confirm(`Delete notification "${title}"?`)) return;
    await deleteSchoolNotice(id);
    setToast({ message: 'Notification deleted.', type: 'success' });
  };

  const handleDeleteAllNotices = async () => {
    if (!window.confirm('Delete all notifications?')) return;
    await deleteAllSchoolNotices();
    setToast({ message: 'All notifications deleted.', type: 'success' });
  };

  const handleDeleteTeacher = async (id) => {
    if(window.confirm('Are you sure you want to delete this teacher?')) {
      await deleteTeacher(id);
      setToast({ message: 'Teacher removed from system.', type: 'success' });
    }
  };

  const handleDeleteStudent = async (id) => {
    if(window.confirm('Are you sure you want to delete this student record?')) {
      await deleteStudent(id);
      setToast({ message: 'Student removed from system.', type: 'success' });
    }
  };

  const handleDeleteParent = async (id) => {
    if(window.confirm('Are you sure you want to delete this parent account?')) {
      await deleteParent(id);
      setToast({ message: 'Parent removed from system.', type: 'success' });
    }
  };

  const openTeacherModal = (teacher = null) => {
    if (teacher) {
      const summary = getTeacherAssignmentsSummary(teacher);
      const classIds = summary.perClass.map(pc => String(pc.cid));
      const classSubjectMap = {};
      summary.perClass.forEach(pc => {
        if (pc.subjects && pc.subjects.length > 0) {
          classSubjectMap[String(pc.cid)] = pc.subjects;
        }
      });

      setEditTeacher(teacher);
      setTeacherForm({ 
        tname: teacher.tname || teacher.name || '', 
        email: teacher.email || '', 
        subject: summary.subjects.join(', ') || teacher.subject || '', 
        password: '', 
        phoneno: teacher.phoneno || '', 
        cid: teacher.cid || '',
        classIds,
        classSubjectMap,
        teacherType: teacher.teacherType || (teacher.cid ? 'ClassTeacher' : 'SubjectTeacher'),
        qualification: teacher.qualification || '',
        experience: teacher.experience || '',
        swapClassTeacher: true
      });
    } else {
      setEditTeacher(null);
      setTeacherForm({ 
        tname: '', 
        email: '', 
        subject: '', 
        password: '', 
        phoneno: '', 
        cid: '',
        classIds: [],
        classSubjectMap: {},
        teacherType: 'ClassTeacher',
        qualification: '',
        experience: '',
        swapClassTeacher: true
      });
    }
    setShowTeacherModal(true);
  };

  const openStudentModal = (student = null) => {
    setExistingParentSearch('');
    if (student) {
      const clsObj = (data?.classes || []).find(c => String(c.cid ?? c.id) === String(student.cid ?? student.Cid));
      setEditStudent(student);
      setStudentForm({
        sname: student.sname || student.name || '',
        cid: student.cid ? String(student.cid) : '',
        className: clsObj ? (clsObj.cname || clsObj.name || '') : '',
        section: clsObj ? (clsObj.section || '') : '',
        pid: student.pid ? String(student.pid) : '',
        parentMode: 'existing',
        parentName: '',
        parentEmail: '',
        parentPhone: '',
        parentPassword: ''
      });
    } else {
      setEditStudent(null);
      const defaultCid = selectedStudentClassId && selectedStudentClassId !== 'all' ? String(selectedStudentClassId) : '';
      const clsObj = defaultCid
        ? (data?.classes || []).find(c => String(c.cid ?? c.id) === defaultCid)
        : null;
      setStudentForm({
        sname: '',
        cid: defaultCid,
        className: clsObj ? (clsObj.cname || clsObj.name || '') : '',
        section: clsObj ? (clsObj.section || '') : '',
        pid: '',
        parentMode: 'new',
        parentName: '',
        parentEmail: '',
        parentPhone: '',
        parentPassword: ''
      });
    }
    setShowStudentModal(true);
  };
  
  const openParentModal = (parent = null) => {
    if (parent) {
      setEditParent(parent);
      setParentForm({ pname: parent.pname || parent.name || '', email: parent.email || '', phoneno: parent.phoneno || '', password: '', cid: '', sid: parent.sid || '' });
    } else {
      setEditParent(null);
      setParentForm({ pname: '', email: '', phoneno: '', password: '', cid: '', sid: '' });
    }
    setShowParentModal(true);
  };

  const handlePrincipalUpdate = async (e) => {
    e.preventDefault();
    if (principalForm.password) {
      const pwdCheck = validateStrongPassword(principalForm.password);
      if (!pwdCheck.valid) {
        setToast({ message: pwdCheck.message, type: 'error' });
        return;
      }
    }
    const pid = user?.details?.pid || user?.details?.id || 1;
    const payload = { pid, pname: principalForm.pname, email: principalForm.email, password: principalForm.password ? principalForm.password.trim() : '' };
    const success = await updatePrincipal(payload);
    if (success) {
      setToast({ message: 'Principal profile updated!', type: 'success' });
      setPrincipalForm(prev => ({ ...prev, password: '' }));
    } else {
      setToast({ message: 'Update failed (check password uniqueness/format).', type: 'error' });
    }
  };

  const handleLogout = () => {
    logout();
    window.location.href = "/";
  };


  const handleApproveTutor = async (id, name, wasSuspended = false) => {
    await approveTutor(id);
    setToast({
      message: wasSuspended
        ? `Tutor "${name}" unsuspended & approved! They are active in the pool again.`
        : `Tutor "${name}" approved & added to the pool! Parents can now see and contact them.`,
      type: 'success'
    });
  };

  const handleRejectTutor = async (id, name) => {
    await rejectTutor(id);
    setToast({ message: `Tutor "${name}" application rejected.`, type: 'info' });
  };

  const handleSuspendTutor = async (id, name) => {
    if (!window.confirm(`Suspend tutor "${name}"? They will stay in the database, hidden from parents, and you can approve them again anytime.`)) return;
    await suspendTutor(id);
    setToast({ message: `Tutor "${name}" suspended (kept in database). You can re-approve them anytime from the Suspended tab.`, type: 'info' });
  };

  const resetTutorModalForm = () => {
    setTutorForm({
      name: '',
      email: '',
      phoneno: '',
      password: '',
      subject: '',
      targetClasses: 'All Classes',
      location: '',
      availableSlots: '4:00 PM - 7:00 PM',
      fees: 'Rs. 10,000 / month',
      experience: ''
    });
    setSelectedSchoolTeacherId('');
  };

  const populateTutorFromTeacher = (teacher) => {
    if (!teacher) return;
    const tId = String(teacher.tid ?? teacher.id ?? '');
    const teachesRows = (data?.teaches || []).filter(tr => String(tr.tid ?? tr.Tid ?? tr.teacherId) === tId);

    // Gather all subjects taught by this school teacher
    const subs = [];
    const pushSub = (s) => {
      const clean = String(s || '').trim();
      if (clean && !subs.some(x => x.toLowerCase() === clean.toLowerCase())) subs.push(clean);
    };
    if (teacher.subject) teacher.subject.split(',').forEach(pushSub);
    teachesRows.forEach(tr => {
      const sid = String(tr.sid ?? tr.Sid ?? tr.subjectId ?? '');
      const subObj = (data?.subjects || []).find(s => String(s.sid ?? s.id) === sid);
      if (subObj) pushSub(subObj.sname || subObj.name);
    });

    // Gather all classes taught by this teacher
    const clsLabels = [];
    const pushCls = (cidVal) => {
      if (!cidVal) return;
      const lbl = getClassName(cidVal);
      if (lbl && lbl !== 'Unassigned' && !clsLabels.includes(lbl)) clsLabels.push(lbl);
    };
    if (teacher.cid) pushCls(teacher.cid);
    teachesRows.forEach(tr => pushCls(tr.cid ?? tr.Cid ?? tr.classId));

    setTutorSourceMode('teacher');
    setSelectedSchoolTeacherId(tId);
    setTutorForm({
      name: teacher.tname || teacher.name || '',
      email: teacher.email || '',
      phoneno: teacher.phoneno || '',
      password: teacher.password || '',
      subject: subs.join(', ') || 'All Subjects',
      targetClasses: clsLabels.join(', ') || 'All Classes',
      location: '',
      availableSlots: '4:00 PM - 7:00 PM',
      fees: 'Rs. 10,000 / month',
      experience: [teacher.qualification, teacher.experience].filter(Boolean).join(' • ') || 'School Faculty Teacher'
    });
  };

  const openTutorModalForNew = () => {
    setTutorSourceMode('new');
    resetTutorModalForm();
    setShowTutorModal(true);
  };

  const openTutorModalFromTeacher = (teacher) => {
    populateTutorFromTeacher(teacher);
    setShowTutorModal(true);
  };

  const handleToggleTutorSubject = (sub) => {
    if (sub === 'All Subjects') {
      setTutorForm(prev => ({ ...prev, subject: 'All Subjects' }));
      return;
    }
    setTutorForm(prev => {
      const current = (prev.subject || '')
        .split(',')
        .map(s => s.trim())
        .filter(s => s && s.toLowerCase() !== 'all subjects');
      const exists = current.some(s => s.toLowerCase() === sub.toLowerCase());
      const updated = exists
        ? current.filter(s => s.toLowerCase() !== sub.toLowerCase())
        : [...current, sub];
      return { ...prev, subject: updated.join(', ') };
    });
  };

  const handleToggleTutorTargetClass = (clsLabel) => {
    if (clsLabel === 'All Classes') {
      setTutorForm(prev => ({ ...prev, targetClasses: 'All Classes' }));
      return;
    }
    setTutorForm(prev => {
      const current = (prev.targetClasses || '')
        .split(',')
        .map(c => c.trim())
        .filter(c => c && c.toLowerCase() !== 'all classes');
      const exists = current.some(c => c.toLowerCase() === clsLabel.toLowerCase());
      const updated = exists
        ? current.filter(c => c.toLowerCase() !== clsLabel.toLowerCase())
        : [...current, clsLabel];
      return { ...prev, targetClasses: updated.join(', ') };
    });
  };

  const handleTutorSubmit = async (e) => {
    e.preventDefault();
    if (!tutorForm.name || !tutorForm.email || !tutorForm.password) {
      setToast({ message: 'Name, Email, and Password are required!', type: 'error' });
      return;
    }
    const pwdCheck = validateStrongPassword(tutorForm.password);
    if (!pwdCheck.valid) {
      setToast({ message: pwdCheck.message, type: 'error' });
      return;
    }
    if (!tutorForm.subject || !tutorForm.subject.trim()) {
      setToast({ message: 'Please select at least 1 subject that this tutor will teach!', type: 'error' });
      return;
    }
    if (tutorEmailSet.has(tutorForm.email.toLowerCase().trim())) {
      setToast({ message: `"${tutorForm.name}" is already registered in the Tutor Pool!`, type: 'error' });
      return;
    }
    const cleanedTargetClasses = (tutorForm.targetClasses || '')
      .split(',')
      .map(c => c.trim())
      .filter(Boolean)
      .join(', ') || 'All Classes';
    const res = await principalAddTutor({
      ...tutorForm,
      subject: tutorForm.subject.trim(),
      targetClasses: cleanedTargetClasses,
      status: 'Approved'
    });
    if (res?.success) {
      setToast({ message: `Tutor "${tutorForm.name}" added directly to the Pool! Parents can now view and hire them.`, type: 'success' });
      setShowTutorModal(false);
      resetTutorModalForm();
      setTutorSubTab('approved');
      await fetchDashboardData();
    } else {
      setToast({ message: res?.message || 'Failed to add tutor.', type: 'error' });
    }
  };

  const openClassModal = (cls = null) => {
    if (cls) {
      const ct = existingClassTeacherMap[String(cls.cid ?? cls.id)];
      setEditClass(cls);
      setClassForm({
        cname: cls.cname || cls.name || '',
        section: cls.section || 'A',
        capacity: cls.capacity != null ? String(cls.capacity) : '',
        roomNo: cls.roomNo || '',
        classTeacherId: (cls.classTeacherId || ct?.tid || ct?.id) ? String(cls.classTeacherId || ct?.tid || ct?.id) : '',
        swapClassTeacher: true
      });
    } else {
      setEditClass(null);
      setClassForm({
        cname: '',
        section: 'A',
        capacity: '30',
        roomNo: '',
        classTeacherId: '',
        swapClassTeacher: true
      });
    }
    setShowClassModal(true);
  };

  const handleClassSubmit = async (e) => {
    e.preventDefault();
    if (!classForm.cname.trim() || !classForm.section.trim()) {
      setToast({ message: 'Class Name and Section are required.', type: 'error' });
      return;
    }
    const capNum = parseInt(classForm.capacity);
    if (!capNum || capNum <= 0) {
      setToast({ message: 'Please enter a valid Student Capacity (greater than 0).', type: 'error' });
      return;
    }
    if (!classForm.roomNo.trim()) {
      setToast({ message: 'Please enter the Room No.', type: 'error' });
      return;
    }

    const payload = {
      Cid: editClass?.cid || editClass?.id || 0,
      Cname: classForm.cname.trim(),
      Section: classForm.section.trim().toUpperCase(),
      Capacity: capNum,
      RoomNo: classForm.roomNo.trim(),
      ClassTeacherId: classForm.classTeacherId ? parseInt(classForm.classTeacherId) : null,
      AllowReassign: true,
      SwapClassTeacher: Boolean(classForm.swapClassTeacher)
    };

    const res = editClass ? await updateClass(payload) : await addClass(payload);
    if (res?.success) {
      setToast({ message: res.message || (editClass ? 'Class updated!' : 'Class created!'), type: 'success' });
      setShowClassModal(false);
      setEditClass(null);
    } else {
      setToast({ message: res?.message || 'Failed to save class.', type: 'error' });
    }
  };

  const handleDeleteClass = async (cls) => {
    const label = `${cls.cname || cls.name}${cls.section ? ` (${cls.section})` : ''}`;
    if (!window.confirm(`Delete class "${label}"?`)) return;
    const res = await deleteClass(cls.cid ?? cls.id);
    if (res?.success) {
      setToast({ message: `Class "${label}" deleted.`, type: 'success' });
    } else {
      setToast({ message: res?.message || 'Failed to delete class.', type: 'error' });
    }
  };

  const navItems = [
    { key: 'teachers', label: 'Faculty', icon: 'users' },
    { key: 'classes', label: 'Classes', icon: 'school' },
    { key: 'students', label: 'Students', icon: 'user' },
    { key: 'parents', label: 'Parents', icon: 'user-plus' },
    { key: 'tutors', label: 'Tutor Pool', icon: 'award' },
    { key: 'finance', label: 'Finance', icon: 'activity' },
    { key: 'notices', label: 'Notices', icon: 'bell' },
    { key: 'reports', label: 'Analytics', icon: 'activity' },
    { key: 'profile', label: 'Settings', icon: 'settings' },
  ];

  const tabMetaMap = {
    teachers: {
      badge: 'Academic Faculty',
      title: 'Faculty Directory',
      subtitle: 'Manage class teachers, subject specialists, qualifications, and conflict-free subject schedules.',
    },
    classes: {
      badge: 'Campus Architecture',
      title: 'Classes & Sections',
      subtitle: 'Organize grades, sections, room numbers, seating capacities, and assigned class teachers.',
    },
    students: {
      badge: 'Student Registry',
      title: 'Student Roster',
      subtitle: 'Browse active class rosters, enroll learners, and connect parent accounts in one workflow.',
    },
    parents: {
      badge: 'Family Network',
      title: 'Parent Directory',
      subtitle: 'View verified parent accounts, linked siblings, and active family credentials.',
    },
    tutors: {
      badge: 'Verified Educators',
      title: 'Home Tutor Pool',
      subtitle: 'Approve and manage school-verified home tutors available to parents.',
    },
    finance: {
      badge: 'Campus Billing',
      title: 'Finance Office',
      subtitle: 'Issue fee circulars, track schedules, and publish transparent tuition notices.',
    },
    notices: {
      badge: 'Official Broadcasts',
      title: 'School Circulars',
      subtitle: 'Deliver campus announcements and timely updates to parents and staff.',
    },
    reports: {
      badge: 'Executive Insights',
      title: 'Campus Analytics',
      subtitle: 'Review school-wide metrics, parent feedback, and active academic reports.',
    },
    profile: {
      badge: 'Administration',
      title: 'Principal Settings',
      subtitle: 'Maintain executive profile information and manage account security.',
    },
  };

  const currentTabMeta = tabMetaMap[activeTab] || {
    badge: 'Executive Suite',
    title: activeTab,
    subtitle: 'Principal Administrative Suite & Oversight Panel',
  };

  const kpiCards = [
    { key: 'teachers', label: 'Faculty', count: (data?.teachers || []).length, icon: 'users', tint: 'bg-indigo-50 text-indigo-600 border-indigo-100' },
    { key: 'classes', label: 'Classes', count: (data?.classes || []).length, icon: 'school', tint: 'bg-sky-50 text-sky-600 border-sky-100' },
    { key: 'students', label: 'Students', count: (data?.students || []).length, icon: 'user', tint: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
    { key: 'parents', label: 'Parents', count: (data?.parents || []).length, icon: 'user-plus', tint: 'bg-amber-50 text-amber-600 border-amber-100' },
    { key: 'tutors', label: 'Tutor Pool', count: (data?.tutors || []).length, icon: 'award', tint: 'bg-purple-50 text-purple-600 border-purple-100' },
  ];

  const principalDisplayName = user?.details?.pname || 'Principal';

  return (
    <div className="min-h-screen bg-campus-canvas flex flex-col selection:bg-indigo-100">
      {toast && <AlertMessage message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* NAVBAR */}
      <header className="w-full glass-nav sticky top-0 z-[100]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Icon name="school" size={21} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-extrabold text-slate-900 tracking-tight leading-none">
                  DiaryPortal
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200/70 text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">
                  Principal
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={handleManualRefresh}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100/80 hover:bg-indigo-50 border border-slate-200/70 hover:border-indigo-200 text-slate-600 hover:text-indigo-700 text-xs font-bold transition-all cursor-pointer"
              title="Sync Campus Data"
            >
              <Activity size={15} className={isRefreshing ? 'animate-spin text-indigo-600' : ''} />
              <span className="hidden md:inline">Sync</span>
            </button>

            <div className="h-7 w-[1px] bg-slate-200/80 hidden sm:block" />

            <div className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-2xl bg-slate-50/90 border border-slate-200/70">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-display font-bold text-xs flex items-center justify-center shadow-sm">
                {principalDisplayName.charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block pr-0.5">
                <p className="text-xs font-extrabold text-slate-900 leading-none">{principalDisplayName}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 hover:border-rose-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
              title="Logout"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        <SmartNav items={navItems} active={activeTab} onSelect={setActiveTab} accent="indigo" />
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-16 space-y-8 flex-grow animate-page-in">

        {/* LIGHT EXECUTIVE HERO BANNER */}
        <section className="relative overflow-hidden rounded-[32px] bg-mesh-obsidian text-slate-900 p-6 sm:p-8 shadow-[0_14px_40px_-15px_rgba(79,70,229,0.12)] border border-indigo-100/90">
          <div className="absolute inset-0 bg-dot-grid-light opacity-70 pointer-events-none" />
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-indigo-200/35 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 border border-indigo-100 shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-indigo-700">
                  {currentTabMeta.badge}
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
                {currentTabMeta.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {activeTab === 'finance' && (
                <button
                  onClick={() => setShowFinanceModal(true)}
                  className="px-6 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl font-display font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/25 flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <DollarSign size={16} /> Issue Fee Notice
                </button>
              )}

              {activeTab === 'notices' && (
                <button
                  onClick={() => setShowNoticeModal(true)}
                  className="px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl font-display font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <Bell size={16} /> Broadcast Circular
                </button>
              )}

              {activeTab === 'classes' && (
                <button
                  onClick={() => openClassModal()}
                  className="px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl font-display font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <Plus size={16} />
                  Create Class
                </button>
              )}

              {(activeTab === 'teachers' || activeTab === 'students') && (
                <button
                  onClick={() => {
                    if (activeTab === 'teachers') openTeacherModal();
                    else if (activeTab === 'students') openStudentModal();
                  }}
                  className="px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-2xl font-display font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <Plus size={16} />
                  Add {activeTab.slice(0, -1)}
                </button>
              )}
            </div>
          </div>

          {/* LIVE CAMPUS PULSE KPI STRIP */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-6 pt-6 border-t border-indigo-100/80">
            {kpiCards.map((kpi) => {
              const isCurrent = activeTab === kpi.key;
              return (
                <button
                  key={kpi.key}
                  type="button"
                  onClick={() => setActiveTab(kpi.key)}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer ${
                    isCurrent
                      ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-indigo-600 shadow-lg shadow-indigo-500/25'
                      : 'bg-white/95 hover:bg-white text-slate-900 border-slate-200/80 hover:border-indigo-200 shadow-xs'
                  }`}
                >
                  <div>
                    <p
                      className={`text-[10px] font-extrabold uppercase tracking-wider ${
                        isCurrent ? 'text-indigo-100' : 'text-slate-500'
                      }`}
                    >
                      {kpi.label}
                    </p>
                    <p
                      className={`font-display text-2xl font-extrabold leading-none mt-1 ${
                        isCurrent ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {kpi.count}
                    </p>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                      isCurrent
                        ? 'bg-white/15 text-white border-white/25'
                        : kpi.tint
                    }`}
                  >
                    <Icon name={kpi.icon} size={17} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* CONTENT SECTION */}
        <div className="min-h-[500px] w-full">

          {/* CLASSES MANAGEMENT VIEW */}
          {activeTab === 'classes' && (() => {
            const allClasses = data?.classes || [];
            const allStudents = data?.students || [];
            const q = classSearchQuery.trim().toLowerCase();

            const filteredClasses = allClasses.filter(c => {
              if (!q) return true;
              const ctObj = existingClassTeacherMap[String(c.cid ?? c.id)];
              const ctName = (c.classTeacherName || ctObj?.tname || ctObj?.name || '').toLowerCase();
              return (
                (c.cname || c.name || '').toLowerCase().includes(q) ||
                (c.section || '').toLowerCase().includes(q) ||
                (c.roomNo || '').toLowerCase().includes(q) ||
                ctName.includes(q)
              );
            });

            const assignedCTCount = allClasses.filter(c =>
              Boolean(c.classTeacherId || existingClassTeacherMap[String(c.cid ?? c.id)])
            ).length;
            const totalCapacity = allClasses.reduce((sum, c) => sum + (Number(c.capacity) || 0), 0);

            return (
              <div className="space-y-6">
                {/* Summary & Search Bar */}
                <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="px-3.5 py-2 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-xl text-xs font-black">
                      🏫 Total Classes: {allClasses.length}
                    </span>
                    <span className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-black">
                      🎓 With Class Teacher: {assignedCTCount}
                    </span>
                    <span className="px-3.5 py-2 bg-sky-50 border border-sky-200 text-sky-800 rounded-xl text-xs font-black">
                      👥 Enrolled: {allStudents.length}{totalCapacity > 0 ? ` / ${totalCapacity}` : ''}
                    </span>
                  </div>

                  <div className="relative w-full lg:w-80">
                    <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search class, section, room, or teacher..."
                      value={classSearchQuery}
                      onChange={e => setClassSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Class Cards Grid */}
                {filteredClasses.length === 0 ? (
                  <div className="py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-slate-100">
                    <School size={48} className="mx-auto text-slate-300 mb-4" />
                    <h4 className="text-xl font-black text-slate-900">No Classes Found</h4>
                    <p className="text-slate-400 text-xs font-bold mt-1">
                      Click &quot;Create Class&quot; above to add a new class and section.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredClasses.map(c => {
                      const cId = String(c.cid ?? c.id);
                      const enrolled = allStudents.filter(s => String(s.cid ?? s.Cid ?? '') === cId).length;
                      const cap = Number(c.capacity) || 0;
                      const isFull = cap > 0 && enrolled >= cap;
                      const fillPct = cap > 0 ? Math.min(100, Math.round((enrolled / cap) * 100)) : 0;
                      const ctObj = existingClassTeacherMap[cId];
                      const ctName = c.classTeacherName || ctObj?.tname || ctObj?.name || '';
                      const ctTid = String(ctObj?.tid ?? ctObj?.id ?? c.classTeacherId ?? '');
                      const classSubjectTeacherNames = Array.from(
                        new Set(
                          (data?.teaches || [])
                            .filter(te => String(te.cid ?? te.Cid ?? '') === cId && String(te.tid ?? te.Tid ?? '') !== ctTid)
                            .map(te => {
                              const tObj = (data?.teachers || []).find(t => String(t.tid ?? t.id) === String(te.tid ?? te.Tid));
                              return tObj?.tname || tObj?.name || '';
                            })
                            .filter(Boolean)
                        )
                      );

                      return (
                        <div key={cId} className="bg-white p-7 rounded-[36px] border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between space-y-5">
                          <div className="space-y-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3">
                                <div className="w-13 h-13 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-md shadow-indigo-500/20 shrink-0">
                                  {c.section || 'A'}
                                </div>
                                <div>
                                  <h3 className="font-black text-slate-900 text-xl leading-tight">
                                    {c.cname || c.name}
                                  </h3>
                                  <span className="inline-block mt-1 px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-black uppercase">
                                    Section {c.section || 'A'}
                                  </span>
                                </div>
                              </div>

                              <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase ${
                                isFull
                                  ? 'bg-red-50 text-red-600 border border-red-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}>
                                {isFull ? 'Full' : 'Active'}
                              </span>
                            </div>

                            {/* Room No & Capacity Details */}
                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-400">🚪 Room No</span>
                                <span className="font-black text-slate-800">{c.roomNo || 'Not assigned'}</span>
                              </div>

                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-bold text-slate-400">👥 Student Capacity</span>
                                  <span className={`font-black ${isFull ? 'text-red-600' : 'text-indigo-700'}`}>
                                    {cap > 0 ? `${enrolled} / ${cap} Students` : `${enrolled} Enrolled (Capacity not set)`}
                                  </span>
                                </div>
                                {cap > 0 && (
                                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all ${isFull ? 'bg-red-500' : fillPct >= 80 ? 'bg-amber-500' : 'bg-indigo-600'}`}
                                      style={{ width: `${fillPct}%` }}
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs gap-2">
                                <span className="font-bold text-slate-400 shrink-0">🎓 Class Teacher</span>
                                {ctName ? (
                                  <span className="font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg truncate">
                                    {ctName}
                                  </span>
                                ) : (
                                  <span className="font-bold text-slate-400">Unassigned</span>
                                )}
                              </div>

                              {classSubjectTeacherNames.length > 0 && (
                                <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
                                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                                    📖 Subject Teachers ({classSubjectTeacherNames.length})
                                  </span>
                                  <div className="flex flex-wrap gap-1">
                                    {classSubjectTeacherNames.map((stName, i) => (
                                      <span key={i} className="px-2 py-0.5 bg-white border border-purple-200/80 text-purple-700 rounded-md text-[10px] font-bold">
                                        {stName}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-2.5 pt-2 border-t border-slate-50">
                            <button
                              type="button"
                              onClick={() => openClassModal(c)}
                              className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-indigo-600 transition-all cursor-pointer"
                            >
                              Edit Class
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClass(c)}
                              className="w-11 h-11 flex items-center justify-center bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                              title="Delete Class"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
          
          {/* TEACHERS VIEW */}
          {activeTab === 'teachers' && (
            <div className="space-y-6">
              {/* Filter pills to separate Class Teachers & Subject Teachers */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-100 shadow-xs">
                <div className="flex flex-wrap bg-slate-100 p-1.5 rounded-2xl gap-1">
                  <button
                    onClick={() => setTeacherRoleFilter('all')}
                    className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                      teacherRoleFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>All Faculty ({teacherCounts.all})</span>
                  </button>
                  <button
                    onClick={() => setTeacherRoleFilter('class')}
                    className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                      teacherRoleFilter === 'class' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>🎓 Class Teachers ({teacherCounts.class})</span>
                  </button>
                  <button
                    onClick={() => setTeacherRoleFilter('subject')}
                    className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                      teacherRoleFilter === 'subject' ? 'bg-white text-purple-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>📖 Subject Teachers ({teacherCounts.subject})</span>
                  </button>
                </div>
              </div>

              {/* Grid of Teachers */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredTeachers.map((t) => {
                  const isCT = t.teacherType === 'ClassTeacher' || (!t.teacherType && t.cid);
                  const summary = getTeacherAssignmentsSummary(t);
                  const subjectsList = summary.subjects.length > 0
                    ? summary.subjects
                    : [isCT ? 'All Subjects' : 'General'];
                  const assignedClasses = summary.perClass;
                  const teacherClassIdSet = new Set(
                    [
                      ...(t.cid ? [String(t.cid)] : []),
                      ...assignedClasses.map(pc => String(pc.cid)),
                    ].filter(Boolean)
                  );
                  const assignedStudentCount = (data?.students || []).filter(s =>
                    teacherClassIdSet.has(String(s.cid ?? s.Cid ?? ''))
                  ).length;
                  const hasPerClassDifference = assignedClasses.some(
                    pc => pc.subjects.length > 0 && pc.subjects.length < subjectsList.length
                  );

                  return (
                    <div key={t.id || t.tid} className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm hover:shadow-2xl transition-all duration-500 flex flex-col justify-between">
                      <div className="space-y-4 mb-6">
                        <div className="flex items-start justify-between">
                          <div className={`w-16 h-16 rounded-3xl flex items-center justify-center text-white text-3xl font-black shadow-xl ${
                            isCT ? 'bg-indigo-600 shadow-indigo-100' : 'bg-purple-600 shadow-purple-100'
                          }`}>
                            {(t.tname || t.name || 'T')[0]}
                          </div>

                          <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                            isCT ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-purple-50 text-purple-700 border border-purple-200'
                          }`}>
                            {isCT ? '🎓 Class Incharge' : '📖 Subject Teacher'}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-black text-slate-900 text-2xl mb-1">{t.tname || t.name}</h3>
                          
                          {/* Differentiate Details */}
                          {isCT ? (
                            <div className="mt-3 space-y-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-black">
                                  🎓 Incharge: {getClassName(t.cid)}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-black">
                                  👥 {assignedStudentCount} Students
                                </span>
                              </div>
                              <div className="p-3 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-1.5">
                                <p className="text-[10px] font-black uppercase text-indigo-700 tracking-wider flex items-center gap-1">
                                  <span>📚</span>
                                  <span>Subjects Taught ({subjectsList.length}):</span>
                                </p>
                                <div className="flex flex-wrap gap-1">
                                  {subjectsList.map((sub, idx) => (
                                    <span key={idx} className="px-2.5 py-1 bg-white border border-indigo-200 text-indigo-900 text-xs font-bold rounded-lg shadow-2xs">
                                      {sub}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 space-y-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-xl text-xs font-black">
                                  📖 Subject Teacher
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-black">
                                  👥 {assignedStudentCount} Students
                                </span>
                              </div>
                              <div className="p-3 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-2">
                                <div className="space-y-1.5">
                                  <p className="text-[10px] font-black uppercase text-purple-700 tracking-wider flex items-center gap-1">
                                    <span>📚</span>
                                    <span>Subjects Taught ({subjectsList.length}):</span>
                                  </p>
                                  <div className="flex flex-wrap gap-1">
                                    {subjectsList.map((sub, idx) => (
                                      <span key={idx} className="px-2.5 py-1 bg-white border border-purple-200 text-purple-900 text-xs font-bold rounded-lg shadow-2xs">
                                        {sub}
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                <div className="space-y-1.5 pt-1 border-t border-purple-100">
                                  <p className="text-[10px] font-black uppercase text-purple-700 tracking-wider flex items-center gap-1">
                                    <span>🏫</span>
                                    <span>Assigned Classes ({assignedClasses.length}):</span>
                                  </p>
                                  {assignedClasses.length > 0 ? (
                                    <div className="flex flex-wrap gap-1">
                                      {assignedClasses.map(pc => (
                                        <span key={pc.cid} className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 text-[11px] font-bold rounded-lg">
                                          {pc.className}
                                          {hasPerClassDifference && pc.subjects.length > 0 ? ` (${pc.subjects.join(', ')})` : ''}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-slate-400 font-bold">No specific classes assigned</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {(t.qualification || t.experience) && (
                            <div className="mt-3 space-y-2">
                              {t.qualification && (
                                <div className="px-3 py-2 bg-slate-50/90 border border-slate-200/80 rounded-2xl flex items-start gap-2">
                                  <span className="text-indigo-600 font-bold shrink-0">🎓</span>
                                  <div className="text-xs">
                                    <span className="text-[10px] font-black uppercase text-slate-400 block leading-tight">Degree / Qualification</span>
                                    <span className="font-bold text-slate-800 leading-snug">{t.qualification}</span>
                                  </div>
                                </div>
                              )}
                              {t.experience && (
                                <div className="px-3 py-2 bg-emerald-50/70 border border-emerald-200/70 rounded-2xl flex items-start gap-2">
                                  <span className="text-emerald-600 font-bold shrink-0">💼</span>
                                  <div className="text-xs">
                                    <span className="text-[10px] font-black uppercase text-emerald-600 block leading-tight">Teaching Experience</span>
                                    <span className="font-bold text-slate-800 leading-snug">{t.experience}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          <p className="text-xs text-slate-400 mt-3 flex items-center gap-2 flex-wrap">
                            <span>✉️ {t.email}</span>
                            {t.phoneno && <span>• 📞 {t.phoneno}</span>}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-3 pt-6 border-t border-slate-50">
                        <button onClick={() => openTeacherModal(t)} className="flex-1 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-wider hover:bg-indigo-600 transition-all cursor-pointer">Edit / Reassign</button>
                        {tutorEmailSet.has((t.email || '').toLowerCase().trim()) ? (() => {
                          const linkedTutor = (data?.tutors || []).find(
                            tu => (tu.email || '').toLowerCase().trim() === (t.email || '').toLowerCase().trim()
                          );
                          const isTutorSuspended = String(linkedTutor?.status || '').trim().toLowerCase() === 'suspended';
                          return (
                            <button
                              type="button"
                              onClick={() => { setActiveTab('tutors'); setTutorSubTab(isTutorSuspended ? 'suspended' : 'approved'); }}
                              className={`px-4 py-4 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                                isTutorSuspended
                                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              }`}
                              title={isTutorSuspended ? 'Tutor is currently suspended — click to manage' : 'Already added to Tutor Pool'}
                            >
                              {isTutorSuspended ? 'Suspended' : '✓ Tutor'}
                            </button>
                          );
                        })() : (
                          <button
                            type="button"
                            onClick={() => openTutorModalFromTeacher(t)}
                            className="px-4 py-4 bg-sky-50 text-sky-700 border border-sky-200 rounded-2xl text-[10px] font-black uppercase tracking-wider hover:bg-sky-600 hover:text-white transition-all"
                            title="Add this school teacher to Home Tutor Pool"
                          >
                            📘 Make Tutor
                          </button>
                        )}
                        <button onClick={() => handleDeleteTeacher(t.id || t.tid)} className="w-14 h-14 flex items-center justify-center bg-red-50 text-red-500 rounded-2xl hover:bg-red-500 hover:text-white transition-all">
                          <Trash2 size={20} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredTeachers.length === 0 && (
                <div className="py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-slate-100">
                  <Users size={48} className="mx-auto text-slate-300 mb-4" />
                  <h4 className="text-xl font-black text-slate-900">No Teachers Found</h4>
                  <p className="text-slate-400 text-xs font-bold mt-1">
                    {teacherRoleFilter === 'class' ? 'No Class Teachers match this search.' : teacherRoleFilter === 'subject' ? 'No Subject Teachers match this search.' : 'No faculty members found.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STUDENTS VIEW (CLASS SELECTOR AT TOP + SELECTED CLASS STUDENTS BELOW) */}
          {activeTab === 'students' && (
            <div className="space-y-8">
              {(data?.students || []).length === 0 ? (
                <div className="py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-slate-100">
                  <Users size={48} className="mx-auto text-slate-300 mb-4" />
                  <h4 className="text-xl font-black text-slate-900">No Students Enrolled Yet</h4>
                  <p className="text-slate-400 text-xs font-bold mt-1">
                    Click &quot;Add Student&quot; above to enroll students. Classes and sections will appear here once students are added.
                  </p>
                </div>
              ) : (
                <>
                  {/* Top Class Selector Panel (only classes with enrolled students) */}
                  <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                          <School size={20} className="text-indigo-600" />
                          <span>Select Class to View Students</span>
                        </h3>
                        <p className="text-xs font-bold text-slate-400 mt-0.5">
                          Select a class above to view only the students and parents of that class.
                        </p>
                      </div>

                      {/* Quick Class Dropdown + Search */}
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="relative">
                          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search student or parent..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            className="pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500"
                          />
                        </div>
                        {classesWithStudents.length > 0 && (
                          <select
                            value={selectedStudentClassId}
                            onChange={e => setSelectedStudentClassId(e.target.value)}
                            className="px-4 py-2.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs font-black text-indigo-900 outline-none cursor-pointer"
                          >
                            {classesWithStudents.map(c => {
                              const cId = String(c.cid ?? c.id);
                              const count = (data?.students || []).filter(s => String(s.cid ?? s.Cid ?? '') === cId).length;
                              return (
                                <option key={cId} value={cId}>
                                  {c.cname || c.name}{c.section ? ` (${c.section})` : ''} — {count} {count === 1 ? 'Student' : 'Students'}
                                </option>
                              );
                            })}
                            <option value="all">All Classes ({(data?.students || []).length} Students)</option>
                          </select>
                        )}
                      </div>
                    </div>

                    {/* Clickable Class Pills Grid (only active classes) */}
                    {classesWithStudents.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {classesWithStudents.map(c => {
                          const cId = String(c.cid ?? c.id);
                          const isActive = String(selectedStudentClassId) === cId;
                          const count = (data?.students || []).filter(s => String(s.cid ?? s.Cid ?? '') === cId).length;
                          return (
                            <button
                              key={cId}
                              type="button"
                              onClick={() => setSelectedStudentClassId(cId)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer border ${
                                isActive
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:border-indigo-300'
                              }`}
                            >
                              <span>{c.cname || c.name}{c.section ? ` (${c.section})` : ''}</span>
                              <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                                isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-500 border border-slate-200'
                              }`}>
                                {count}
                              </span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setSelectedStudentClassId('all')}
                          className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                            selectedStudentClassId === 'all'
                              ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          All Classes ({(data?.students || []).length})
                        </button>
                      </div>
                    )}

                    {/* Selected Class Info Bar */}
                    {selectedStudentClassObj && (
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-lg font-black uppercase">
                            Selected Class: {selectedStudentClassObj.cname || selectedStudentClassObj.name}
                            {selectedStudentClassObj.section ? ` (${selectedStudentClassObj.section})` : ''}
                          </span>
                          <span className="font-bold text-slate-600">
                            {filteredStudents.length} Student{filteredStudents.length === 1 ? '' : 's'} shown
                          </span>
                        </div>
                        {existingClassTeacherMap[String(selectedStudentClassObj.cid ?? selectedStudentClassObj.id)] && (
                          <span className="px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg font-bold">
                            Class Teacher: {existingClassTeacherMap[String(selectedStudentClassObj.cid ?? selectedStudentClassObj.id)].tname || existingClassTeacherMap[String(selectedStudentClassObj.cid ?? selectedStudentClassObj.id)].name}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Selected Class Students Grid */}
                  {filteredStudents.length === 0 ? (
                    <div className="bg-white p-16 rounded-[40px] border border-dashed border-slate-200 text-center">
                      <p className="text-slate-900 font-black text-lg">No students match this search</p>
                      <p className="text-slate-400 text-xs font-bold mt-1">Clear your search or select another class above.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                      {filteredStudents.map((s) => {
                        const parentObj = getParentForStudent(s);
                        const parentPid = s.pid ?? s.Pid ?? parentObj?.pid ?? parentObj?.id;
                        return (
                          <div key={s.id || s.sid} className="bg-white p-8 rounded-[40px] border border-slate-100 text-center shadow-sm space-y-4">
                            <div className="w-20 h-20 bg-slate-100 rounded-[32px] mx-auto flex items-center justify-center text-3xl font-black text-slate-400">
                              {(s.sname || s.name || 'S')[0]}
                            </div>
                            <h4 className="font-black text-slate-900 text-xl">{s.sname || s.name}</h4>
                            <div className="space-y-1.5">
                              <p className="text-[10px] font-black text-indigo-500 uppercase">
                                {s.cid ? getClassName(s.cid) : 'Enrolled'} · SID #{s.sid || s.id}
                              </p>
                              {parentObj || parentPid ? (
                                <div className="inline-block px-3 py-1 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-800">
                                  Parent: {parentObj?.pname || parentObj?.name || 'Linked'} (PID: {parentPid})
                                </div>
                              ) : (
                                <div className="inline-block px-3 py-1 bg-red-50 border border-red-200 rounded-xl text-[11px] font-bold text-red-600">
                                  No Parent Linked (PID: NULL)
                                </div>
                              )}
                            </div>
                            <div className="pt-4 border-t border-slate-50 flex gap-2">
                              <button onClick={() => openStudentModal(s)} className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">Edit</button>
                              <button onClick={() => handleDeleteStudent(s.id || s.sid)} className="px-3 py-3 bg-red-50 text-red-500 rounded-xl text-[10px] font-black uppercase">Delete</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* PARENTS VIEW */}
          {activeTab === 'parents' && (() => {
            const allParents = data?.parents || [];
            const parentsWithChildren = allParents.map(p => ({
              parent: p,
              children: getChildrenForParent(p),
            }));

            const count1 = parentsWithChildren.filter(x => x.children.length === 1).length;
            const count2 = parentsWithChildren.filter(x => x.children.length === 2).length;
            const count3 = parentsWithChildren.filter(x => x.children.length >= 3).length;

            const q = (parentSearchQuery || searchQuery || '').trim().toLowerCase();
            const filteredParents = parentsWithChildren.filter(({ parent: p, children }) => {
              if (parentChildFilter === '1' && children.length !== 1) return false;
              if (parentChildFilter === '2' && children.length !== 2) return false;
              if (parentChildFilter === '3' && children.length < 3) return false;
              if (!q) return true;
              return (
                (p.pname || p.name || '').toLowerCase().includes(q) ||
                (p.email || '').toLowerCase().includes(q) ||
                (p.phoneno || '').toLowerCase().includes(q) ||
                children.some(c =>
                  (c.sname || c.name || '').toLowerCase().includes(q) ||
                  (c.cid ? getClassName(c.cid).toLowerCase().includes(q) : false)
                )
              );
            });

            if (allParents.length === 0) {
              return (
                <div className="py-20 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200 space-y-4">
                  <Users size={48} className="mx-auto text-slate-300" />
                  <h4 className="font-display text-xl font-extrabold text-slate-900">No Parents Registered</h4>
                  <button
                    type="button"
                    onClick={() => { setActiveTab('students'); openStudentModal(); }}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                  >
                    + Enroll Student &amp; Parent
                  </button>
                </div>
              );
            }

            return (
              <div className="space-y-6">
                {/* Filter & Search Bar */}
                <div className="bg-white p-5 rounded-[28px] border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setParentChildFilter('all')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                        parentChildFilter === 'all'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                      }`}
                    >
                      All Parents ({allParents.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setParentChildFilter('3')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                        parentChildFilter === '3'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      3 Children ({count3})
                    </button>
                    <button
                      type="button"
                      onClick={() => setParentChildFilter('2')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                        parentChildFilter === '2'
                          ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                          : 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100'
                      }`}
                    >
                      2 Children ({count2})
                    </button>
                    <button
                      type="button"
                      onClick={() => setParentChildFilter('1')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                        parentChildFilter === '1'
                          ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                          : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                      }`}
                    >
                      1 Child ({count1})
                    </button>
                  </div>

                  <div className="relative w-full lg:w-80">
                    <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search parent, email, or child..."
                      value={parentSearchQuery}
                      onChange={e => setParentSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Parents Grid */}
                {filteredParents.length === 0 ? (
                  <div className="py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200">
                    <h4 className="font-display text-lg font-extrabold text-slate-800">No Matching Parents</h4>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredParents.map(({ parent: p, children }) => {
                      const badgeTone =
                        children.length >= 3
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : children.length === 2
                          ? 'bg-violet-50 text-violet-700 border-violet-200'
                          : 'bg-sky-50 text-sky-700 border-sky-200';

                      return (
                        <div key={p.id || p.pid} className="surface-elevated p-6 rounded-[28px] flex flex-col justify-between space-y-4">
                          <div className="space-y-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center text-lg font-extrabold text-white shadow-sm shrink-0">
                                  {(p.pname || p.name || 'P')[0].toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-display font-extrabold text-slate-900 text-base leading-tight truncate">
                                    {p.pname || p.name}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 font-semibold truncate mt-0.5">
                                    {p.email || 'No Email'}
                                  </p>
                                  {p.phoneno && (
                                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                      📞 {p.phoneno} · PID #{p.pid || p.id}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <span className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold uppercase border shrink-0 ${badgeTone}`}>
                                {children.length} {children.length === 1 ? 'Child' : 'Children'}
                              </span>
                            </div>

                            {/* Linked Children List with Classes */}
                            <div className="space-y-1.5">
                              {children.length > 0 ? (
                                children.map(c => (
                                  <div
                                    key={c.sid || c.id}
                                    className="px-3 py-2 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between gap-2 text-xs"
                                  >
                                    <span className="font-bold text-slate-800 truncate">
                                      🎓 {c.sname || c.name}
                                    </span>
                                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg text-[10px] font-extrabold shrink-0">
                                      {c.cid ? getClassName(c.cid) : 'Enrolled'}
                                    </span>
                                  </div>
                                ))
                              ) : (
                                <div className="px-3 py-2 bg-slate-50 border border-slate-200/70 rounded-xl text-xs font-bold text-slate-400">
                                  No Children Linked
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex gap-2">
                            <button
                              type="button"
                              onClick={() => openParentModal(p)}
                              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] font-extrabold uppercase tracking-wider transition-all cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteParent(p.id || p.pid)}
                              className="px-4 py-2.5 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-200/70 rounded-xl text-[11px] font-extrabold uppercase transition-all cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* TUTOR POOL TAB — Clean Simple English View */}
          {activeTab === 'tutors' && (() => {
            const allTutors = data?.tutors || [];
            const getStatusLower = (t) => String(t?.status || t?.Status || '').trim().toLowerCase();
            const pendingTutors = allTutors.filter(t => getStatusLower(t) === 'pending');
            const suspendedTutors = allTutors.filter(t => getStatusLower(t) === 'suspended');
            const approvedTutors = allTutors.filter(t => getStatusLower(t) === 'approved' || (!t.status && !t.Status));
            const assignedTutors = approvedTutors.filter(t => Boolean(t.parentId));
            const availableCount = approvedTutors.filter(t => !t.parentId).length;

            const displayTutors =
              tutorSubTab === 'pending' ? pendingTutors :
              tutorSubTab === 'suspended' ? suspendedTutors :
              tutorSubTab === 'approved' ? approvedTutors :
              allTutors;

            return (
              <div className="space-y-6 animate-page-in">
                {/* Clean Top Bar */}
                <div className="bg-white p-6 sm:p-7 rounded-[28px] border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-3">
                    <h3 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
                      Home Tutor Pool
                    </h3>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-bold">
                        <CheckCircle size={13} /> Available: {availableCount}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-bold">
                        <Users size={13} /> Assigned: {assignedTutors.length}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-700 text-xs font-bold">
                        <Clock size={13} /> Pending: {pendingTutors.length}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-bold">
                        <AlertCircle size={13} /> Suspended: {suspendedTutors.length}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={openTutorModalForNew}
                    className="px-6 py-3.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-sky-500/20 flex items-center gap-2 shrink-0 cursor-pointer active:scale-95"
                  >
                    <UserPlus size={16} /> Add Tutor
                  </button>
                </div>

                {/* Filter Pills */}
                <div className="inline-flex flex-wrap bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs gap-1">
                  <button
                    type="button"
                    onClick={() => setTutorSubTab('approved')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      tutorSubTab === 'approved'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    Approved ({approvedTutors.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTutorSubTab('pending')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      tutorSubTab === 'pending'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span>Pending ({pendingTutors.length})</span>
                    {pendingTutors.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTutorSubTab('suspended')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      tutorSubTab === 'suspended'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span>Suspended ({suspendedTutors.length})</span>
                    {suspendedTutors.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTutorSubTab('all')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      tutorSubTab === 'all'
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    All Tutors ({allTutors.length})
                  </button>
                </div>

                {/* Tutors Grid */}
                {displayTutors.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayTutors.map(tutor => {
                      const statusLower = getStatusLower(tutor);
                      const isPending = statusLower === 'pending';
                      const isSuspended = statusLower === 'suspended';
                      const isRejected = statusLower === 'rejected';
                      const subjectTags = String(tutor.subject || 'All Subjects')
                        .split(',')
                        .map(s => s.trim())
                        .filter(Boolean);

                      return (
                        <div
                          key={tutor.id}
                          className={`bg-white rounded-[28px] border shadow-xs hover:shadow-lg transition-all duration-300 p-6 flex flex-col justify-between gap-5 ${
                            isSuspended
                              ? 'border-rose-200/90 hover:border-rose-300'
                              : 'border-slate-200/80 hover:border-sky-200'
                          }`}
                        >
                          <div className="space-y-4">
                            {/* Header */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className={`w-12 h-12 rounded-2xl text-white font-display font-extrabold text-lg flex items-center justify-center shadow-sm shrink-0 ${
                                  isSuspended
                                  ? 'bg-gradient-to-br from-sky-500 to-indigo-600'
                                    : 'bg-gradient-to-br from-blue-500 to-sky-600'
                                }`}>
                                  {(tutor.name || 'T')[0].toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-display font-extrabold text-slate-900 text-base truncate capitalize">
                                    {tutor.name}
                                  </h4>
                                  <p className="text-xs font-bold text-emerald-700 mt-0.5">
                                    {tutor.fees || 'Negotiable'}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider shrink-0 border ${
                                  isPending
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : isSuspended
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : isRejected
                                    ? 'bg-slate-100 text-slate-600 border-slate-200'
                                    : tutor.parentId
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}
                              >
                                {isPending
                                  ? 'Pending'
                                  : isSuspended
                                  ? 'Suspended'
                                  : isRejected
                                  ? 'Rejected'
                                  : tutor.parentId
                                  ? 'Assigned'
                                  : 'Available'}
                              </span>
                            </div>

                            {/* Subjects */}
                            <div className="flex flex-wrap gap-1.5">
                              {subjectTags.map((sub, i) => (
                                <span
                                  key={i}
                                  className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200/70 text-[11px] font-bold"
                                >
                                  {sub}
                                </span>
                              ))}
                            </div>

                            {/* Clean Details Grid */}
                            <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-100 space-y-2.5 text-xs">
                              <div className="flex items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold">
                                  <GraduationCap size={13} className="text-sky-600" /> Classes
                                </span>
                                <span className="font-bold text-slate-800 text-right">
                                  {tutor.targetClasses || 'All Classes'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold">
                                  <MapPin size={13} className="text-indigo-500" /> Location
                                </span>
                                <span className="font-bold text-slate-800 text-right capitalize">
                                  {tutor.location || 'Not specified'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold">
                                  <Clock size={13} className="text-amber-500" /> Timings
                                </span>
                                <span className="font-bold text-slate-800 text-right">
                                  {tutor.availableSlots || 'Flexible'}
                                </span>
                              </div>
                              {tutor.experience && (
                                <div className="flex items-center justify-between gap-3">
                                  <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold shrink-0">
                                    <Award size={13} className="text-emerald-600" /> Experience
                                  </span>
                                  <span className="font-bold text-slate-700 text-right truncate">
                                    {tutor.experience}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Contact */}
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-500">
                              <span className="inline-flex items-center gap-1.5 truncate">
                                <Mail size={12} className="text-slate-400 shrink-0" /> {tutor.email}
                              </span>
                              {tutor.phoneno && (
                                <span className="inline-flex items-center gap-1.5">
                                  <Phone size={12} className="text-slate-400 shrink-0" /> {tutor.phoneno}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="pt-3 border-t border-slate-100">
                            {isPending ? (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleApproveTutor(tutor.id, tutor.name)}
                                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition-all cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectTutor(tutor.id, tutor.name)}
                                  className="px-4 py-2.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white rounded-xl font-bold text-xs transition-all border border-rose-200 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : isSuspended ? (
                              <button
                                type="button"
                                onClick={() => handleApproveTutor(tutor.id, tutor.name, true)}
                                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition-all shadow-xs cursor-pointer"
                              >
                                Unsuspend &amp; Approve
                              </button>
                            ) : isRejected ? (
                              <button
                                type="button"
                                onClick={() => handleApproveTutor(tutor.id, tutor.name)}
                                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition-all shadow-xs cursor-pointer"
                              >
                                Approve Tutor
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSuspendTutor(tutor.id, tutor.name)}
                                className="w-full py-2.5 bg-amber-50 hover:bg-rose-600 text-amber-800 hover:text-white border border-amber-200/90 hover:border-rose-600 rounded-xl font-bold text-xs transition-all cursor-pointer"
                              >
                                Suspend Tutor
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-16 text-center bg-white rounded-[28px] border-2 border-dashed border-slate-200 space-y-2">
                    <UserPlus size={36} className="mx-auto text-slate-300" />
                    <h4 className="font-display text-lg font-extrabold text-slate-800">
                      {tutorSubTab === 'pending'
                        ? 'No Pending Applications'
                        : tutorSubTab === 'suspended'
                        ? 'No Suspended Tutors'
                        : 'No Tutors Available'}
                    </h4>
                  </div>
                )}
              </div>
            );
          })()}

          {/* FINANCE OFFICE TAB */}
          {activeTab === 'finance' && (
            <div className="space-y-8">
              <div className="bg-white p-8 rounded-[40px] border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Finance Notifications</h3>
                </div>
                <button onClick={() => openFinanceModal()} className="px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-emerald-700 transition-all flex items-center gap-2 cursor-pointer">
                  <DollarSign size={18} /> Send Finance Notification
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(data?.financeNotices || []).map(fn => (
                  <div key={fn.id} className="bg-white p-8 rounded-[36px] border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-lg transition-all">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase">Target: {fn.targetType} {fn.targetName ? `(${fn.targetName})` : ''}</span>
                        <span className="text-[10px] font-bold text-slate-400">Due: {fn.dueDate}</span>
                      </div>
                      <h4 className="text-xl font-black text-slate-900">{fn.title}</h4>
                      <p className="text-xs text-slate-500 font-medium">{fn.description}</p>
                      <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between font-black">
                        <span className="text-slate-400 text-xs">Amount</span>
                        <span className="text-2xl text-emerald-600">{fn.amount}</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-50 flex gap-2">
                      <button 
                        onClick={() => openFinanceModal(fn)} 
                        className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase hover:bg-indigo-600 transition-all"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => handleDeleteFinance(fn.id, fn.title)} 
                        className="px-4 py-3 bg-red-50 text-red-500 hover:bg-red-600 hover:text-white rounded-xl text-[10px] font-black uppercase transition-all"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SCHOOL NOTICES TAB */}
          {activeTab === 'notices' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-8 rounded-[40px] border border-slate-100">
                <div>
                  <h3 className="text-2xl font-black text-slate-900">Principal Notifications</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {(data?.schoolNotices || []).length > 1 && (
                    <button
                      type="button"
                      onClick={handleDeleteAllNotices}
                      className="px-5 py-4 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 size={15} /> Delete All
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowNoticeModal(true)}
                    className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-indigo-700 transition-all cursor-pointer"
                  >
                    + Send Notification
                  </button>
                </div>
              </div>

              {(data?.schoolNotices || []).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {(data?.schoolNotices || []).map(n => {
                    const noticeStatus = n.status || 'Pending';
                    const parsedDate = n.date ? new Date(n.date) : null;
                    const formattedDate = parsedDate && !Number.isNaN(parsedDate.getTime())
                      ? parsedDate.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
                      : (n.date || '');

                    return (
                      <div key={n.id} className="bg-white p-8 rounded-[36px] border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between hover:shadow-lg transition-all">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-3 py-1 bg-purple-50 text-purple-600 rounded-xl text-[10px] font-black uppercase">{n.category || 'Notification'}</span>
                            <div className="flex items-center gap-2">
                              <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase ${
                                noticeStatus === 'Done' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' :
                                noticeStatus === 'Accepted' ? 'bg-blue-50 text-blue-600 border border-blue-200' :
                                'bg-amber-50 text-amber-600 border border-amber-200'
                              }`}>
                                {noticeStatus === 'Done' ? 'Done' : noticeStatus === 'Accepted' ? 'Accepted' : 'Pending'}
                              </span>
                              <span className="text-[10px] font-bold text-slate-400">{formattedDate}</span>
                            </div>
                          </div>

                          <h4 className="text-xl font-black text-slate-900">{n.title}</h4>
                          <p className="text-xs text-slate-600 font-medium leading-relaxed">{n.content}</p>
                          
                          <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase pt-2 border-t border-slate-50">
                            <span>Sent By: <strong className="text-slate-700">{n.sentBy}</strong></span>
                            <span>Audience: <strong className="text-indigo-600">{n.targetAudience}</strong></span>
                          </div>
                        </div>

                        {/* Principal Review & Action Buttons: Accept / Done / Delete */}
                        <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await updateNoticeStatus(n.id, 'Accepted');
                              setToast({ message: `Notice "${n.title}" has been Accepted!`, type: 'success' });
                            }}
                            disabled={noticeStatus === 'Accepted'}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                              noticeStatus === 'Accepted'
                                ? 'bg-blue-100 text-blue-400 cursor-not-allowed'
                                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/20 cursor-pointer'
                            }`}
                          >
                            <CheckCircle size={14} /> Accept
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              await updateNoticeStatus(n.id, 'Done');
                              setToast({ message: `Notice "${n.title}" marked as Done!`, type: 'success' });
                            }}
                            disabled={noticeStatus === 'Done'}
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                              noticeStatus === 'Done'
                                ? 'bg-emerald-100 text-emerald-400 cursor-not-allowed'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-500/20 cursor-pointer'
                            }`}
                          >
                            <CheckCircle size={14} /> Done
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteNotice(n.id, n.title)}
                            className="px-4 py-3 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            title="Delete Notification"
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200 space-y-2">
                  <Bell size={36} className="mx-auto text-slate-300" />
                  <h4 className="font-display text-lg font-extrabold text-slate-800">No Notifications Yet</h4>
                </div>
              )}
            </div>
          )}

          {/* ANALYTICS & REPORTS TAB */}
          {activeTab === 'reports' && (() => {
            const allComplaints = data?.complaints || [];
            const activeComplaintsList = allComplaints.filter(c => (c.status || 'Pending').toLowerCase() !== 'solved');
            return (
              <div className="space-y-12">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                  <div className="bg-white p-8 rounded-[40px] border border-slate-100 text-center space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase">Total Faculty</p>
                    <p className="text-5xl font-black text-indigo-600">{(data?.teachers || []).length}</p>
                  </div>
                  <div className="bg-white p-8 rounded-[40px] border border-slate-100 text-center space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase">Enrolled Students</p>
                    <p className="text-5xl font-black text-emerald-600">{(data?.students || []).length}</p>
                  </div>
                  <div className="bg-white p-8 rounded-[40px] border border-slate-100 text-center space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase">Active Complaints</p>
                    <p className="text-5xl font-black text-red-600">{activeComplaintsList.length}</p>
                    <p className="text-[10px] font-bold text-slate-400">{allComplaints.length - activeComplaintsList.length} Solved</p>
                  </div>
                </div>

                <div className="bg-white p-10 rounded-[40px] border border-slate-100 space-y-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-black text-slate-900">Incident Reports & Complaints Terminal</h3>
                      <p className="text-slate-400 text-xs font-bold mt-1">Review parent complaints regarding teachers, accept them, or mark them as solved.</p>
                    </div>
                    <span className="px-4 py-2 bg-red-50 text-red-600 rounded-2xl text-xs font-black uppercase">
                      {activeComplaintsList.length} Active / Pending
                    </span>
                  </div>

                  {allComplaints.length > 0 ? (
                    <div className="space-y-4">
                      {allComplaints.map(c => {
                        const cStatus = c.status || 'Pending';
                        const isSolved = cStatus.toLowerCase() === 'solved';
                        const isAccepted = cStatus.toLowerCase() === 'accepted';
                        return (
                          <div key={c.id || c.cid} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 hover:shadow-md transition-all">
                            <div className="space-y-2 flex-grow">
                              <div className="flex items-center gap-3">
                                <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                                  isSolved ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                                  isAccepted ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                                  'bg-red-100 text-red-700 border border-red-200'
                                }`}>
                                  {isSolved ? '✓ Solved' : isAccepted ? '● Under Review (Accepted)' : '⚠ Pending Action'}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400">
                                  {c.date ? new Date(c.date).toLocaleDateString() : 'Recent'}
                                </span>
                              </div>
                              <p className="font-black text-slate-900 text-base">Against Teacher: <span className="text-indigo-600 font-extrabold">{c.teacherName}</span></p>
                              <p className="text-xs text-slate-600 font-medium italic bg-white p-3.5 rounded-2xl border border-slate-100">"{c.message}"</p>
                            </div>

                            {/* Actions for Principal: Accept / Solve */}
                            <div className="flex flex-row md:flex-col gap-2 shrink-0 w-full md:w-44">
                              <button
                                onClick={async () => {
                                  await updateComplaintStatus(c.id || c.cid, 'Accepted');
                                  setToast({ message: `Complaint against ${c.teacherName} Accepted for investigation!`, type: 'success' });
                                }}
                                disabled={isAccepted || isSolved}
                                className={`w-full py-2.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                                  isAccepted || isSolved
                                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    : 'bg-blue-600 text-white hover:bg-slate-900 shadow-sm'
                                }`}
                              >
                                <CheckCircle size={14} /> Accept
                              </button>

                              <button
                                onClick={async () => {
                                  await updateComplaintStatus(c.id || c.cid, 'Solved');
                                  setToast({ message: `Complaint against ${c.teacherName} marked as Solved!`, type: 'success' });
                                }}
                                disabled={isSolved}
                                className={`w-full py-2.5 px-4 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                                  isSolved
                                    ? 'bg-emerald-100 text-emerald-600 border border-emerald-300 cursor-not-allowed'
                                    : 'bg-emerald-600 text-white hover:bg-slate-900 shadow-sm'
                                }`}
                              >
                                <CheckCircle size={14} /> Solve Issue
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-12 text-center text-slate-400 text-sm font-bold">
                      No complaints lodged yet.
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* SETTINGS VIEW */}
          {activeTab === 'profile' && (
            <div className="max-w-3xl mx-auto py-8">
              <div className="bg-white p-12 rounded-[40px] border border-slate-100 shadow-sm space-y-6">
                <h3 className="text-3xl font-black text-slate-900">Principal Profile Credentials</h3>
                <form onSubmit={handlePrincipalUpdate} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Full Name</label>
                    <input type="text" required className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold" value={principalForm.pname} onChange={e => setPrincipalForm({ ...principalForm, pname: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">Email Address</label>
                    <input type="email" required className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold" value={principalForm.email} onChange={e => setPrincipalForm({ ...principalForm, email: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500">New Login Password (Optional — leave blank to keep current)</label>
                    <input type="password" placeholder="Min 8 chars: letter + digit + special char" className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold" value={principalForm.password} onChange={e => setPrincipalForm({ ...principalForm, password: e.target.value })} />
                    <p className="text-[11px] font-semibold text-slate-400">{PASSWORD_RULE_HINT}</p>
                  </div>
                  <button type="submit" className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase">Save Profile</button>
                </form>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* FINANCE NOTICE MODAL */}
      {showFinanceModal && (
        <Modal title={editFinance ? "Edit Finance Notification" : "Send Finance Notification"} onClose={() => { setShowFinanceModal(false); setEditFinance(null); }}>
          <form onSubmit={handleFinanceSubmit} className="space-y-4 p-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600">Send To Parents Of</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'all', label: 'All Parents' },
                  { key: 'class', label: 'Specific Class' },
                  { key: 'single', label: 'Single Student' },
                ].map(opt => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setFinanceForm({ ...financeForm, targetType: opt.key, targetName: opt.key === 'all' ? '' : financeForm.targetName })}
                    className={`py-3 px-3 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer ${
                      financeForm.targetType === opt.key
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {financeForm.targetType !== 'all' && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">
                  {financeForm.targetType === 'class' ? 'Class Name' : 'Student Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={financeForm.targetType === 'class' ? 'e.g. Grade 1 (A)' : 'e.g. Ali Raza'}
                  className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm"
                  value={financeForm.targetName}
                  onChange={e => setFinanceForm({ ...financeForm, targetName: e.target.value })}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Title</label>
                <input type="text" required placeholder="e.g. Monthly Tuition Fee" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={financeForm.title} onChange={e => setFinanceForm({ ...financeForm, title: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Amount</label>
                <input type="text" required placeholder="Rs. 5,000" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={financeForm.amount} onChange={e => setFinanceForm({ ...financeForm, amount: e.target.value })} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">Due Date</label>
              <input type="text" placeholder="e.g. Dec 15, 2026" className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={financeForm.dueDate} onChange={e => setFinanceForm({ ...financeForm, dueDate: e.target.value })} />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">Message</label>
              <textarea rows="3" placeholder="Fee details..." className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" value={financeForm.description} onChange={e => setFinanceForm({ ...financeForm, description: e.target.value })} />
            </div>

            <button type="submit" className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer">
              {editFinance ? 'Save Changes' : 'Send Finance Notification'}
            </button>
          </form>
        </Modal>
      )}

      {/* SCHOOL NOTICE MODAL */}
      {showNoticeModal && (
        <Modal title="Send Principal Notification" onClose={() => setShowNoticeModal(false)}>
          <form onSubmit={handleNoticeSubmit} className="space-y-4 p-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600">Send Notification To</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'All Parents', label: 'Parents' },
                  { value: 'All Teachers', label: 'Teachers' },
                  { value: 'All Parents & Teachers', label: 'Both' },
                ].map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setNoticeForm({ ...noticeForm, targetAudience: opt.value })}
                    className={`py-3 px-3 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer ${
                      (noticeForm.targetAudience || 'All Parents') === opt.value
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:border-indigo-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">Notification Title</label>
              <input type="text" required placeholder="Headline..." className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={noticeForm.title} onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">Message</label>
              <textarea required rows="4" placeholder="Write notification message..." className="w-full px-5 py-3.5 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" value={noticeForm.content} onChange={e => setNoticeForm({ ...noticeForm, content: e.target.value })} />
            </div>
            <button
              type="submit"
              disabled={isSendingNotice}
              className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              {isSendingNotice ? 'Sending...' : 'Send Notification'}
            </button>
          </form>
        </Modal>
      )}

      {/* TEACHER MODAL */}
      {showTeacherModal && (
        <Modal title={editTeacher ? "Edit / Reassign Teacher" : "New Faculty Registration"} onClose={() => setShowTeacherModal(false)}>
          <form onSubmit={handleTeacherSubmit} className="space-y-4 p-2">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Teacher Full Name</label>
              <input type="text" required placeholder="Full Name" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={teacherForm.tname} onChange={e => setTeacherForm({...teacherForm, tname: e.target.value})} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Email Address (Login)</label>
                <input type="email" required placeholder="teacher@gmail.com" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={teacherForm.email} onChange={e => setTeacherForm({...teacherForm, email: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Phone Number (Optional)</label>
                <input type="text" placeholder="+92-300-1234567" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={teacherForm.phoneno} onChange={e => setTeacherForm({...teacherForm, phoneno: e.target.value})} />
              </div>
            </div>

            {/* Teacher Role Selector: Class Teacher vs Subject Teacher */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-black text-slate-700 flex items-center justify-between">
                <span>Teacher Role / Designation</span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-extrabold">Select One</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTeacherForm(prev => ({
                    ...prev,
                    teacherType: 'ClassTeacher',
                    cid: prev.cid || (prev.classIds?.[0] || '')
                  }))}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col gap-1 cursor-pointer ${
                    teacherForm.teacherType === 'ClassTeacher'
                      ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20 text-indigo-900 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black flex items-center gap-1.5">
                      🎓 Class Teacher
                    </span>
                    {teacherForm.teacherType === 'ClassTeacher' && (
                      <span className="w-2 h-2 rounded-full bg-indigo-600" />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 leading-snug">
                    Class Incharge • Can teach 1 or more subjects
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setTeacherForm(prev => ({
                    ...prev,
                    teacherType: 'SubjectTeacher',
                    classIds: (prev.classIds && prev.classIds.length > 0)
                      ? prev.classIds
                      : (prev.cid ? [String(prev.cid)] : [])
                  }))}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col gap-1 cursor-pointer ${
                    teacherForm.teacherType === 'SubjectTeacher'
                      ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-500/20 text-purple-900 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black flex items-center gap-1.5">
                      📖 Subject Teacher
                    </span>
                    {teacherForm.teacherType === 'SubjectTeacher' && (
                      <span className="w-2 h-2 rounded-full bg-purple-600" />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 leading-snug">
                    Teaches multiple subjects across multiple classes
                  </span>
                </button>
              </div>
            </div>

            {/* Conditional Fields based on Role */}
            {teacherForm.teacherType === 'ClassTeacher' ? (
              <div className="space-y-4 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-indigo-950 flex items-center gap-1">
                      <span>Assigned Class (Incharge)</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-indigo-600">Can reassign or swap any class</span>
                  </div>
                  <select 
                    required 
                    className="w-full px-5 py-3 bg-white rounded-xl border border-indigo-200 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500/20 outline-none" 
                    value={teacherForm.cid} 
                    onChange={e => setTeacherForm({...teacherForm, cid: e.target.value})}
                  >
                    <option value="">-- Select Incharge Class --</option>
                    {(data?.classes || []).map(c => {
                      const cId = String(c.cid || c.id);
                      const assignedTeacher = existingClassTeacherMap[cId];
                      const isCurrentEdit = editTeacher && String(editTeacher.tid || editTeacher.id || editTeacher.Tid) === String(assignedTeacher?.tid || assignedTeacher?.id || assignedTeacher?.Tid);
                      const isOccupied = assignedTeacher && !isCurrentEdit;
                      const label = `${c.cname || c.name}${c.section ? ` (${c.section})` : ''}`;

                      return (
                        <option 
                          key={cId} 
                          value={cId} 
                          className="text-slate-900 font-bold"
                        >
                          {label} {isOccupied ? `— [Current: ${assignedTeacher.tname || assignedTeacher.name} • Reassign]` : isCurrentEdit ? '— [Current Assigned Class]' : '— [✓ Available]'}
                        </option>
                      );
                    })}
                  </select>

                  {/* Swap / Replace Option when moving into an already-occupied class */}
                  {(() => {
                    if (!teacherForm.cid) return null;
                    const occupiedBy = existingClassTeacherMap[String(teacherForm.cid)];
                    const editingTid = editTeacher?.tid || editTeacher?.id || editTeacher?.Tid || null;
                    const isSame = editingTid && occupiedBy && String(editingTid) === String(occupiedBy.tid ?? occupiedBy.id ?? occupiedBy.Tid);
                    if (!occupiedBy || isSame) return null;

                    const canSwap = Boolean(
                      editTeacher &&
                      editTeacher.teacherType === 'ClassTeacher' &&
                      editTeacher.cid &&
                      String(editTeacher.cid) !== String(teacherForm.cid)
                    );
                    const prevName = occupiedBy.tname || occupiedBy.name;

                    return (
                      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs">
                        <p className="font-bold text-amber-900">
                          ⇄ <strong>{getClassName(teacherForm.cid)}</strong> currently has Class Teacher <strong>{prevName}</strong>.
                        </p>
                        {canSwap ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setTeacherForm(prev => ({ ...prev, swapClassTeacher: true }))}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                teacherForm.swapClassTeacher
                                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                                  : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/60'
                              }`}
                            >
                              <span className="font-extrabold text-[11px] block">⇄ Swap Classes</span>
                              <span className={`text-[10px] block mt-0.5 ${teacherForm.swapClassTeacher ? 'text-amber-100' : 'text-slate-500'}`}>
                                Move {prevName} → {getClassName(editTeacher.cid)}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setTeacherForm(prev => ({ ...prev, swapClassTeacher: false }))}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                !teacherForm.swapClassTeacher
                                  ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                                  : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/60'
                              }`}
                            >
                              <span className="font-extrabold text-[11px] block">↳ Replace Only</span>
                              <span className={`text-[10px] block mt-0.5 ${!teacherForm.swapClassTeacher ? 'text-amber-100' : 'text-slate-500'}`}>
                                Make {prevName} a Subject Teacher
                              </span>
                            </button>
                          </div>
                        ) : (
                          <p className="text-[11px] font-semibold text-amber-800">
                            Saving will reassign <strong>{prevName}</strong> to Subject Teacher and make this teacher the Class Teacher of <strong>{getClassName(teacherForm.cid)}</strong>.
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Multiple Subjects for Class Teacher */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-indigo-950 flex items-center gap-1">
                      <span>Subjects Taught by Class Teacher (1 or more subjects)</span>
                      <span className="text-red-500">*</span>
                    </label>
                  </div>

                  {/* Multi-select interactive pills — all subjects clickable so Principal can reassign */}
                  <div className="flex flex-wrap gap-1.5 p-2.5 bg-white rounded-xl border border-indigo-200">
                    {allTutorSubjects.map(sub => {
                      const editingTid = editTeacher?.tid || editTeacher?.id || editTeacher?.Tid || null;
                      const currentSubs = parseSubjectsList(teacherForm.subject);
                      const isSelected = currentSubs.some(s => s.toLowerCase() === sub.toLowerCase());
                      const conflictOwner = teacherForm.cid
                        ? getSubjectConflictOwner(teacherForm.cid, sub, editingTid)
                        : null;

                      return (
                        <button
                          key={sub}
                          type="button"
                          title={conflictOwner ? `Currently taught by ${conflictOwner.tname} in ${getClassName(teacherForm.cid)} — click to reassign` : sub}
                          onClick={() => handleToggleClassTeacherSubject(sub)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            isSelected && conflictOwner
                              ? 'bg-amber-600 text-white shadow-xs border border-amber-700'
                              : isSelected
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : conflictOwner
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                  : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600'
                          }`}
                        >
                          <span>{isSelected ? '✓' : conflictOwner ? '⇄' : '+'}</span>
                          <span>{sub}{conflictOwner ? ` (${conflictOwner.tname})` : ''}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom subject entry or manual editing */}
                  <div className="space-y-1">
                    <input 
                      type="text" 
                      placeholder="e.g. Mathematics, General Science, English..." 
                      className="w-full px-5 py-3 bg-white rounded-xl border border-indigo-200 text-sm font-bold text-slate-800" 
                      value={teacherForm.subject} 
                      onChange={e => setTeacherForm({...teacherForm, subject: e.target.value})} 
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 p-4 bg-purple-50/50 rounded-2xl border border-purple-100">
                {/* Multi-Subject Selection */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-black text-purple-950 flex items-center gap-1">
                      <span>Subjects Taught (1 or more subjects)</span>
                      <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-purple-700">Click any subject to change / reassign</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 p-2.5 bg-white rounded-xl border border-purple-200">
                    {allTutorSubjects.map(sub => {
                      const editingTid = editTeacher?.tid || editTeacher?.id || editTeacher?.Tid || null;
                      const selClasses = (teacherForm.classIds || []).map(String);
                      const currentSubs = parseSubjectsList(teacherForm.subject);
                      const isSelected = currentSubs.some(s => s.toLowerCase() === sub.toLowerCase());
                      const takenInClasses = selClasses
                        .map(cidStr => ({ cidStr, owner: getSubjectConflictOwner(cidStr, sub, editingTid) }))
                        .filter(x => x.owner);
                      const hasConflict = takenInClasses.length > 0;

                      return (
                        <button
                          key={sub}
                          type="button"
                          title={
                            hasConflict
                              ? `Currently taught in: ${takenInClasses.map(x => `${getClassName(x.cidStr)} (${x.owner.tname})`).join(', ')} — click to reassign`
                              : sub
                          }
                          onClick={() => handleToggleClassTeacherSubject(sub)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            isSelected && hasConflict
                              ? 'bg-amber-600 text-white shadow-xs border border-amber-700'
                              : isSelected
                                ? 'bg-purple-600 text-white shadow-xs'
                                : hasConflict
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                  : 'bg-slate-100 text-slate-600 hover:bg-purple-50 hover:text-purple-600'
                          }`}
                        >
                          <span>{isSelected ? '✓' : hasConflict ? '⇄' : '+'}</span>
                          <span>
                            {sub}
                            {hasConflict && takenInClasses.length === 1
                              ? ` (${takenInClasses[0].owner.tname})`
                              : hasConflict
                                ? ` (${takenInClasses.length} classes)`
                                : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <input 
                    type="text" 
                    required 
                    placeholder="e.g. Mathematics, Physics, Computer Science..." 
                    className="w-full px-5 py-3 bg-white rounded-xl border border-purple-200 text-sm font-bold text-slate-800" 
                    value={teacherForm.subject} 
                    onChange={e => setTeacherForm({...teacherForm, subject: e.target.value})} 
                  />
                </div>

                {/* Multi-Class Selection */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-black text-purple-950">
                      Assigned Classes ({(teacherForm.classIds || []).length} Selected)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTeacherForm({ ...teacherForm, classIds: (data?.classes || []).map(c => String(c.cid ?? c.id)) })}
                        className="px-2.5 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-lg text-[10px] font-black uppercase cursor-pointer"
                      >
                        Select All
                      </button>
                      {(teacherForm.classIds || []).length > 0 && (
                        <button
                          type="button"
                          onClick={() => setTeacherForm({ ...teacherForm, classIds: [], classSubjectMap: {} })}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 p-2.5 bg-white rounded-xl border border-purple-200 max-h-40 overflow-y-auto">
                    {(data?.classes || []).map(c => {
                      const editingTid = editTeacher?.tid || editTeacher?.id || editTeacher?.Tid || null;
                      const cId = String(c.cid ?? c.id);
                      const isSelected = (teacherForm.classIds || []).map(String).includes(cId);
                      const selSubs = parseSubjectsList(teacherForm.subject);
                      const anySubTakenInClass = selSubs.length > 0 && selSubs.some(sub => Boolean(getSubjectConflictOwner(cId, sub, editingTid)));
                      const label = `${c.cname || c.name}${c.section ? ` (${c.section})` : ''}`;

                      return (
                        <button
                          key={cId}
                          type="button"
                          title={anySubTakenInClass ? `Selected subject(s) currently taught by another teacher in ${label} — clicking will reassign` : label}
                          onClick={() => handleToggleSubjectTeacherClass(cId)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                            isSelected && anySubTakenInClass
                              ? 'bg-amber-600 text-white shadow-xs border border-amber-700'
                              : isSelected
                                ? 'bg-purple-600 text-white shadow-xs'
                                : anySubTakenInClass
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                  : 'bg-slate-100 text-slate-600 hover:bg-purple-50 hover:text-purple-700'
                          }`}
                        >
                          <span>{isSelected ? '✓' : anySubTakenInClass ? '⇄' : '+'}</span>
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Per-Class Subject Customization */}
                {(() => {
                  const editingTid = editTeacher?.tid || editTeacher?.id || editTeacher?.Tid || null;
                  const selClasses = (teacherForm.classIds || []).map(String);
                  const selSubs = parseSubjectsList(teacherForm.subject);
                  if (selClasses.length === 0 || selSubs.length === 0) return null;
                  const hasAnyConflict = selClasses.some(cidStr =>
                    selSubs.some(sub => Boolean(getSubjectConflictOwner(cidStr, sub, editingTid)))
                  );
                  if (!hasAnyConflict && (selClasses.length < 2 || selSubs.length < 2)) return null;

                  return (
                    <div className="space-y-2 pt-2 border-t border-purple-200/70">
                      <label className="text-[11px] font-black text-purple-900 uppercase tracking-wider block">
                        Subjects Per Class (Click to customize)
                      </label>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                        {selClasses.map(cidStr => {
                          const customForClass = teacherForm.classSubjectMap?.[cidStr];
                          const validCustom = (customForClass || []).filter(s => selSubs.some(g => g.toLowerCase() === s.toLowerCase()));
                          const assignedForClass = validCustom.length > 0 ? validCustom : selSubs;
                          return (
                            <div key={cidStr} className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white rounded-xl border border-purple-100">
                              <span className="text-xs font-black text-slate-800">{getClassName(cidStr)}</span>
                              <div className="flex flex-wrap gap-1">
                                {selSubs.map(sub => {
                                  const conflictOwner = getSubjectConflictOwner(cidStr, sub, editingTid);
                                  const checked = assignedForClass.some(s => s.toLowerCase() === sub.toLowerCase());
                                  return (
                                    <button
                                      key={sub}
                                      type="button"
                                      title={conflictOwner ? `Currently taught by ${conflictOwner.tname} in ${getClassName(cidStr)} — will be reassigned` : sub}
                                      onClick={() => handleTogglePerClassSubject(cidStr, sub)}
                                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                                        checked && conflictOwner
                                          ? 'bg-amber-600 text-white'
                                          : checked
                                            ? 'bg-purple-600 text-white'
                                            : conflictOwner
                                              ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                              : 'bg-slate-100 text-slate-400 hover:bg-purple-50 hover:text-purple-600'
                                      }`}
                                    >
                                      {checked ? '✓ ' : ''}{sub}{conflictOwner ? ` (⇄ ${conflictOwner.tname})` : ''}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Live Reassignment Summary when saving will transfer subjects from other teachers */}
            {(() => {
              const editingTid = editTeacher?.tid || editTeacher?.id || editTeacher?.Tid || null;
              const selSubs = parseSubjectsList(teacherForm.subject);
              const transfers = [];
              if (teacherForm.teacherType === 'ClassTeacher' && teacherForm.cid) {
                selSubs.forEach(sub => {
                  const owner = getSubjectConflictOwner(teacherForm.cid, sub, editingTid);
                  if (owner) transfers.push(`${getClassName(teacherForm.cid)} — ${sub} (from ${owner.tname})`);
                });
              } else if (teacherForm.teacherType === 'SubjectTeacher') {
                (teacherForm.classIds || []).map(String).forEach(cidStr => {
                  const customSubs = teacherForm.classSubjectMap?.[cidStr];
                  const validCustom = (customSubs || []).filter(s => selSubs.some(g => g.toLowerCase() === s.toLowerCase()));
                  const activeSubs = validCustom.length > 0 ? validCustom : selSubs;
                  activeSubs.forEach(sub => {
                    const owner = getSubjectConflictOwner(cidStr, sub, editingTid);
                    if (owner) transfers.push(`${getClassName(cidStr)} — ${sub} (from ${owner.tname})`);
                  });
                });
              }
              if (transfers.length === 0) return null;

              return (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl space-y-1.5 text-xs">
                  <p className="font-extrabold text-amber-900">
                    ⇄ Subject Reassignment ({transfers.length}):
                  </p>
                  <p className="text-[11px] font-semibold text-amber-800">
                    Saving will cleanly transfer these subject slots from their previous teacher(s):
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1 max-h-24 overflow-y-auto">
                    {transfers.map((item, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-white border border-amber-200 rounded-lg text-[11px] font-bold text-amber-900">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Degree / Qualification *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. M.Sc Mathematics, B.Ed"
                  className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold text-slate-800"
                  value={teacherForm.qualification || ''}
                  onChange={e => setTeacherForm({ ...teacherForm, qualification: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Teaching Experience *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 5 Years Teaching Experience"
                  className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold text-slate-800"
                  value={teacherForm.experience || ''}
                  onChange={e => setTeacherForm({ ...teacherForm, experience: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Login Password *</label>
              <input type="password" required={!editTeacher} placeholder={editTeacher ? "Leave blank to keep current" : "e.g. Teach@2026 (min 8 chars)"} className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={teacherForm.password} onChange={e => setTeacherForm({...teacherForm, password: e.target.value})} />
            </div>

            <button type="submit" className="w-full py-4 bg-slate-900 text-white font-black rounded-2xl text-xs uppercase hover:bg-indigo-600 transition-all shadow-lg shadow-slate-900/10">
              {editTeacher ? 'Save Changes' : 'Register Teacher'}
            </button>
          </form>
        </Modal>
      )}

      {/* CLASS MODAL — Create / Edit Class */}
      {showClassModal && (
        <Modal title={editClass ? "Edit Class" : "Create New Class"} onClose={() => { setShowClassModal(false); setEditClass(null); }}>
          <form onSubmit={handleClassSubmit} className="space-y-4 p-2">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Class Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Playgroup, Nursery, Grade 1, Grade 11"
                className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
                value={classForm.cname}
                onChange={e => setClassForm({ ...classForm, cname: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 block">Class Section *</label>
              <div className="flex flex-wrap gap-2">
                {['A', 'B', 'C', 'D'].map(sec => {
                  const isActive = (classForm.section || '').trim().toUpperCase() === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setClassForm({ ...classForm, section: sec })}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                      }`}
                    >
                      {isActive ? '✓ ' : ''}Section {sec}
                    </button>
                  );
                })}
                <input
                  type="text"
                  required
                  maxLength={10}
                  placeholder="Custom (e.g. E)"
                  className="flex-1 min-w-[110px] px-4 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 uppercase"
                  value={classForm.section}
                  onChange={e => setClassForm({ ...classForm, section: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Student Capacity *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="200"
                  placeholder="e.g. 30"
                  className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
                  value={classForm.capacity}
                  onChange={e => setClassForm({ ...classForm, capacity: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Room No *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Room 101"
                  className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
                  value={classForm.roomNo}
                  onChange={e => setClassForm({ ...classForm, roomNo: e.target.value })}
                />
              </div>
            </div>

            {/* Class Teacher Picker (Visual Cards — No Dropdown) */}
            <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-black text-indigo-950">
                  Class Teacher (Optional)
                </label>
                {classForm.classTeacherId && (
                  <button
                    type="button"
                    onClick={() => setClassForm({ ...classForm, classTeacherId: '' })}
                    className="px-2.5 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    Unassign
                  </button>
                )}
              </div>

              {(data?.teachers || []).length === 0 ? (
                <div className="p-3 bg-white rounded-xl border border-dashed border-indigo-200 text-center text-xs font-bold text-slate-400">
                  No teachers added yet. You can create the class now and assign a Class Teacher later.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {(data?.teachers || []).map(t => {
                    const tId = String(t.tid ?? t.id);
                    const isSelected = String(classForm.classTeacherId) === tId;
                    const editingCid = editClass ? String(editClass.cid ?? editClass.id) : null;
                    const alreadyCTElsewhere =
                      t.teacherType === 'ClassTeacher' &&
                      t.cid &&
                      String(t.cid) !== editingCid;

                    return (
                      <button
                        key={tId}
                        type="button"
                        onClick={() => setClassForm({ ...classForm, classTeacherId: isSelected ? '' : tId })}
                        className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : alreadyCTElsewhere
                              ? 'bg-amber-50/70 text-slate-800 border-amber-200 hover:bg-amber-100/70'
                              : 'bg-white text-slate-800 border-indigo-100 hover:bg-indigo-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-black truncate">{t.tname || t.name}</p>
                          <p className={`text-[10px] font-semibold truncate ${isSelected ? 'text-indigo-100' : alreadyCTElsewhere ? 'text-amber-800' : 'text-slate-400'}`}>
                            {t.subject || 'Faculty'}
                            {alreadyCTElsewhere ? ` · ⇄ Incharge of ${getClassName(t.cid)}` : ''}
                          </p>
                        </div>
                        <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase shrink-0 ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : alreadyCTElsewhere
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-indigo-50 text-indigo-700'
                        }`}>
                          {isSelected ? '✓ Selected' : alreadyCTElsewhere ? 'Reassign' : 'Assign'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Swap vs Move option in Class Modal when choosing a teacher who is already Class Teacher of another class */}
              {(() => {
                if (!classForm.classTeacherId) return null;
                const chosenTeacher = (data?.teachers || []).find(t => String(t.tid ?? t.id) === String(classForm.classTeacherId));
                const editingCid = editClass ? String(editClass.cid ?? editClass.id) : null;
                if (!chosenTeacher || chosenTeacher.teacherType !== 'ClassTeacher' || !chosenTeacher.cid || String(chosenTeacher.cid) === editingCid) {
                  return null;
                }
                const currentCT = editingCid ? existingClassTeacherMap[editingCid] : null;
                const hasDifferentCurrentCT = currentCT && String(currentCT.tid ?? currentCT.id) !== String(classForm.classTeacherId);

                return (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs">
                    <p className="font-bold text-amber-900">
                      ⇄ <strong>{chosenTeacher.tname || chosenTeacher.name}</strong> is currently Class Teacher of <strong>{getClassName(chosenTeacher.cid)}</strong>.
                    </p>
                    {hasDifferentCurrentCT ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setClassForm(prev => ({ ...prev, swapClassTeacher: true }))}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            classForm.swapClassTeacher
                              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                              : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/60'
                          }`}
                        >
                          <span className="font-extrabold text-[11px] block">⇄ Swap Class Teachers</span>
                          <span className={`text-[10px] block mt-0.5 ${classForm.swapClassTeacher ? 'text-amber-100' : 'text-slate-500'}`}>
                            Move {currentCT.tname || currentCT.name} → {getClassName(chosenTeacher.cid)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setClassForm(prev => ({ ...prev, swapClassTeacher: false }))}
                          className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            !classForm.swapClassTeacher
                              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                              : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/60'
                          }`}
                        >
                          <span className="font-extrabold text-[11px] block">↳ Move Only</span>
                          <span className={`text-[10px] block mt-0.5 ${!classForm.swapClassTeacher ? 'text-amber-100' : 'text-slate-500'}`}>
                            Make {currentCT.tname || currentCT.name} Subject Teacher
                          </span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] font-semibold text-amber-800">
                        Saving will move <strong>{chosenTeacher.tname || chosenTeacher.name}</strong> from <strong>{getClassName(chosenTeacher.cid)}</strong> to this class.
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>

            <button type="submit" className="w-full py-4 bg-indigo-600 hover:bg-slate-900 text-white font-black rounded-2xl text-xs uppercase transition-all shadow-lg shadow-indigo-500/20 cursor-pointer">
              {editClass ? 'Save Class Changes' : 'Create Class'}
            </button>
          </form>
        </Modal>
      )}

      {/* STUDENT MODAL */}
      {showStudentModal && (
        <Modal title={editStudent ? "Edit Student Information" : "New Student Enrollment"} onClose={() => setShowStudentModal(false)}>
          <form onSubmit={handleStudentSubmit} className="space-y-5 p-2">
            {/* 1. Student Full Name */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Student Full Name *</label>
              <input
                type="text"
                required
                placeholder="Enter Student Full Name"
                className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold text-slate-900"
                value={studentForm.sname}
                onChange={e => setStudentForm({ ...studentForm, sname: e.target.value })}
              />
            </div>

            {/* 2. Class & Section Visual Pickers (NO dropdowns) */}
            <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-black text-indigo-950">
                    Select Class *
                  </label>
                  {studentForm.className && studentForm.section && (
                    <span className="px-2.5 py-0.5 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase">
                      ✓ {studentForm.className} — Section {studentForm.section}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 p-2.5 bg-white rounded-xl border border-indigo-200">
                  {classGroupsByName.map(group => {
                    const isSelected = studentForm.className === group.name;
                    return (
                      <button
                        key={group.name}
                        type="button"
                        onClick={() => handleSelectStudentClass(group.name)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        <span>{isSelected ? '✓' : '+'}</span>
                        <span>{group.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-indigo-950 block">
                  Select Section *
                </label>
                {(() => {
                  const activeGroup = classGroupsByName.find(g => g.name === studentForm.className);
                  const sectionChoices = activeGroup
                    ? activeGroup.sections.map(s => s.section)
                    : Array.from(new Set(classGroupsByName.flatMap(g => g.sections.map(s => s.section))));
                  return (
                    <div className="flex flex-wrap gap-2">
                      {sectionChoices.map(sec => {
                        const isSelected = studentForm.section.toLowerCase() === sec.toLowerCase();
                        const matchedEntry = activeGroup?.sections.find(s => s.section.toLowerCase() === sec.toLowerCase());
                        const clsObj = matchedEntry
                          ? (data?.classes || []).find(c => String(c.cid ?? c.id) === String(matchedEntry.cid))
                          : null;
                        const cap = Number(clsObj?.capacity) || 0;
                        const enrolled = matchedEntry
                          ? (data?.students || []).filter(s => String(s.cid ?? s.Cid ?? '') === String(matchedEntry.cid)).length
                          : 0;
                        const isFull = cap > 0 && enrolled >= cap && (!editStudent || String(editStudent.cid ?? '') !== String(matchedEntry?.cid));

                        return (
                          <button
                            key={sec}
                            type="button"
                            disabled={isFull}
                            onClick={() => handleSelectStudentSection(sec)}
                            className={`flex-1 min-w-[110px] py-2.5 px-4 rounded-xl text-xs font-black transition-all border ${
                              isFull
                                ? 'bg-red-50 text-red-400 border-red-200 cursor-not-allowed line-through'
                                : isSelected
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm cursor-pointer'
                                  : 'bg-white text-slate-700 border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer'
                            }`}
                          >
                            {isFull
                              ? `Section ${sec} (Full ${enrolled}/${cap})`
                              : `${isSelected ? '✓ ' : ''}Section ${sec}${cap > 0 ? ` (${enrolled}/${cap})` : ''}`}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* 3. Parent Section: New Parent vs Existing Parent */}
            <div className="p-4 bg-amber-50/50 rounded-2xl border border-amber-200/80 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-black text-amber-950 block">
                  Parent Account *
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-white rounded-xl border border-amber-200">
                  <button
                    type="button"
                    onClick={() => setStudentForm({ ...studentForm, parentMode: 'new', pid: '' })}
                    className={`py-2.5 px-3 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      studentForm.parentMode === 'new'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    ➕ New Parent
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentForm({ ...studentForm, parentMode: 'existing', parentName: '', parentEmail: '', parentPhone: '', parentPassword: '' })}
                    className={`py-2.5 px-3 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      studentForm.parentMode === 'existing'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    👨‍👩‍👧 Existing Parent ({(data?.parents || []).length})
                  </button>
                </div>
              </div>

              {studentForm.parentMode === 'new' ? (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600">Parent Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Enter Parent Full Name"
                      className="w-full px-4 py-3 bg-white rounded-xl border border-amber-200 text-sm font-bold text-slate-800"
                      value={studentForm.parentName}
                      onChange={e => setStudentForm({ ...studentForm, parentName: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Parent Email (Login) *</label>
                      <input
                        type="email"
                        required
                        placeholder="parent@gmail.com"
                        className="w-full px-4 py-3 bg-white rounded-xl border border-amber-200 text-sm font-bold text-slate-800"
                        value={studentForm.parentEmail}
                        onChange={e => setStudentForm({ ...studentForm, parentEmail: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-600">Parent Phone (Optional)</label>
                      <input
                        type="text"
                        placeholder="+92-300-1234567"
                        className="w-full px-4 py-3 bg-white rounded-xl border border-amber-200 text-sm font-bold text-slate-800"
                        value={studentForm.parentPhone}
                        onChange={e => setStudentForm({ ...studentForm, parentPhone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600">Parent Login Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="e.g. Parent@2026 (min 8 chars)"
                      className="w-full px-4 py-3 bg-white rounded-xl border border-amber-200 text-sm font-bold text-slate-800"
                      value={studentForm.parentPassword}
                      onChange={e => setStudentForm({ ...studentForm, parentPassword: e.target.value })}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(data?.parents || []).length === 0 ? (
                    <div className="p-4 bg-white rounded-xl border border-dashed border-amber-300 text-center text-xs font-bold text-slate-500">
                      No parents registered yet. Switch to &quot;New Parent&quot; above to create a parent account.
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search existing parent by name, email, or child..."
                          value={existingParentSearch}
                          onChange={e => setExistingParentSearch(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-white border border-amber-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-amber-500"
                        />
                      </div>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {(data?.parents || [])
                          .filter(p => {
                            const q = existingParentSearch.trim().toLowerCase();
                            if (!q) return true;
                            const children = getChildrenForParent(p);
                            return (
                              (p.pname || p.name || '').toLowerCase().includes(q) ||
                              (p.email || '').toLowerCase().includes(q) ||
                              children.some(c => (c.sname || c.name || '').toLowerCase().includes(q))
                            );
                          })
                          .map(p => {
                            const pId = String(p.pid ?? p.id);
                            const isSelected = String(studentForm.pid) === pId;
                            const children = getChildrenForParent(p);
                            return (
                              <button
                                key={pId}
                                type="button"
                                onClick={() => setStudentForm({ ...studentForm, pid: pId })}
                                className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                  isSelected
                                    ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                                    : 'bg-white text-slate-800 border-amber-200/80 hover:bg-amber-50'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-black truncate">{p.pname || p.name}</p>
                                  <p className={`text-[10px] font-semibold truncate ${isSelected ? 'text-amber-100' : 'text-slate-400'}`}>
                                    {p.email || 'No Email'} · PID #{pId}
                                  </p>
                                  {children.length > 0 && (
                                    <p className={`text-[10px] font-bold mt-0.5 truncate ${isSelected ? 'text-white/90' : 'text-indigo-600'}`}>
                                      Children: {children.map(c => `${c.sname || c.name}${c.cid ? ` (${getClassName(c.cid)})` : ''}`).join(', ')}
                                    </p>
                                  )}
                                </div>
                                <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase shrink-0 ${
                                  isSelected ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-700'
                                }`}>
                                  {isSelected ? '✓ Selected' : 'Select'}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <button type="submit" className="w-full py-4 bg-indigo-600 hover:bg-slate-900 text-white font-black rounded-2xl text-xs uppercase transition-all shadow-lg shadow-indigo-500/20">
              {editStudent ? 'Save Changes' : 'Enroll Student'}
            </button>
          </form>
        </Modal>
      )}

      {/* PARENT MODAL */}
      {showParentModal && (
        <Modal title={editParent ? "Edit Parent Account" : "New Parent Registration"} onClose={() => setShowParentModal(false)}>
          <form onSubmit={handleParentSubmit} className="space-y-4 p-2">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Parent Full Name</label>
              <input type="text" required placeholder="Parent Name" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={parentForm.pname} onChange={e => setParentForm({...parentForm, pname: e.target.value})} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Email Address</label>
              <input type="email" required placeholder="parent@gmail.com" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={parentForm.email} onChange={e => setParentForm({...parentForm, email: e.target.value})} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Phone Number</label>
              <input type="text" placeholder="+92-300-1234567" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={parentForm.phoneno} onChange={e => setParentForm({...parentForm, phoneno: e.target.value})} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Link to Student / Child (Optional)</label>
              <select className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={parentForm.sid} onChange={e => setParentForm({...parentForm, sid: e.target.value})}>
                <option value="">-- None (Link Child Later) --</option>
                {(data?.students || []).map(s => (
                  <option key={s.sid || s.id} value={s.sid || s.id}>{s.sname || s.name} (ID: {s.sid || s.id})</option>
                ))}
              </select>
              <p className="text-[10px] font-semibold text-slate-400">
                You can register a parent first and link one or more children from the Students tab anytime.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">Login Password *</label>
              <input type="password" required={!editParent} placeholder={editParent ? "Leave blank to keep current" : "e.g. Parent@2026 (min 8 chars)"} className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={parentForm.password} onChange={e => setParentForm({...parentForm, password: e.target.value})} />
              <p className="text-[10px] font-semibold text-slate-400">{PASSWORD_RULE_HINT}</p>
            </div>
            <button type="submit" className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl text-xs uppercase">{editParent ? 'Save Changes' : 'Register Parent'}</button>
          </form>
        </Modal>
      )}

      {/* TUTOR MODAL — Principal directly adds external tutor or converts existing school teacher */}
      {showTutorModal && (
        <Modal title="Add Tutor to Pool (School Teacher or New Tutor)" onClose={() => setShowTutorModal(false)}>
          <form onSubmit={handleTutorSubmit} className="space-y-4 p-2">
            {/* Mode Switcher: Existing School Teacher vs New Tutor */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                Tutor Source / Type
              </label>
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setTutorSourceMode('teacher');
                    if (!selectedSchoolTeacherId && data?.teachers?.length > 0) {
                      const firstAvailable = data.teachers.find(t => !tutorEmailSet.has((t.email || '').toLowerCase().trim())) || data.teachers[0];
                      populateTutorFromTeacher(firstAvailable);
                    }
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    tutorSourceMode === 'teacher'
                      ? 'bg-white text-indigo-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  🏫 Existing School Teacher
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTutorSourceMode('new');
                    resetTutorModalForm();
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    tutorSourceMode === 'new'
                      ? 'bg-white text-sky-600 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  ➕ New External Tutor
                </button>
              </div>
            </div>

            {/* Existing School Teacher Picker */}
            {tutorSourceMode === 'teacher' && (
              <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-2">
                <label className="text-xs font-black text-indigo-950 uppercase tracking-wider block">
                  Select School Teacher *
                </label>
                <select
                  className="w-full px-4 py-3 bg-white rounded-xl border border-indigo-200 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                  value={selectedSchoolTeacherId}
                  onChange={e => {
                    const tid = e.target.value;
                    setSelectedSchoolTeacherId(tid);
                    const found = (data?.teachers || []).find(t => String(t.tid ?? t.id) === tid);
                    if (found) populateTutorFromTeacher(found);
                  }}
                >
                  <option value="">-- Select a School Teacher --</option>
                  {(data?.teachers || []).map(t => {
                    const tid = String(t.tid ?? t.id);
                    const alreadyTutor = tutorEmailSet.has((t.email || '').toLowerCase().trim());
                    return (
                      <option key={tid} value={tid} disabled={alreadyTutor}>
                        {t.tname || t.name} ({t.subject || t.teacherType || 'Faculty'}){alreadyTutor ? ' — [✓ Already in Tutor Pool]' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Tutor Full Name *</label>
                <input type="text" required placeholder="e.g. Sir Farhan Ali" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={tutorForm.name} onChange={e => setTutorForm({...tutorForm, name: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Email Address *</label>
                <input type="email" required placeholder="tutor@gmail.com" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={tutorForm.email} onChange={e => setTutorForm({...tutorForm, email: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Phone Number</label>
                <input type="text" placeholder="+92-300-1234567" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={tutorForm.phoneno} onChange={e => setTutorForm({...tutorForm, phoneno: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Login Password *</label>
                <input type="password" required placeholder="e.g. Tutor@2026 (min 8 chars)" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={tutorForm.password} onChange={e => setTutorForm({...tutorForm, password: e.target.value})} />
              </div>
            </div>

            {/* MULTI-SUBJECT SELECTION FOR TUTOR */}
            <div className="p-4 bg-amber-50/60 border border-amber-200/80 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-amber-950 uppercase tracking-wider">
                  📚 Subjects Taught by Tutor *
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['All Subjects', ...allTutorSubjects].map(sub => {
                  const selectedList = (tutorForm.subject || '')
                    .split(',')
                    .map(s => s.trim().toLowerCase())
                    .filter(Boolean);
                  const isSelected = selectedList.includes(sub.toLowerCase());
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => handleToggleTutorSubject(sub)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-amber-200/80 hover:bg-amber-100'
                      }`}
                    >
                      <span>{isSelected ? '✓' : '+'}</span>
                      <span>{sub}</span>
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                required
                placeholder="Selected subjects (or type custom subjects, e.g. Mathematics, Physics)"
                className="w-full px-4 py-2.5 bg-white rounded-xl border border-amber-200 text-xs font-bold text-slate-800 outline-none focus:border-amber-500"
                value={tutorForm.subject}
                onChange={e => setTutorForm({...tutorForm, subject: e.target.value})}
              />
            </div>

            {/* TARGET CLASSES SELECTION */}
            <div className="p-4 bg-sky-50/60 border border-sky-200/80 rounded-2xl space-y-2.5">
              <label className="text-xs font-black text-sky-950 uppercase tracking-wider block">
                🎯 Target Classes / Sections (Only Matching Parents Will See This Tutor)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {['All Classes', 'Playgroup - KG', 'Grade 1 - 5', 'Grade 6 - 8', 'Grade 9 - 10 (Matric)'].map(clsOpt => {
                  const selectedCls = (tutorForm.targetClasses || '')
                    .split(',')
                    .map(c => c.trim().toLowerCase())
                    .filter(Boolean);
                  const isSelected = selectedCls.includes(clsOpt.toLowerCase());
                  return (
                    <button
                      key={clsOpt}
                      type="button"
                      onClick={() => handleToggleTutorTargetClass(clsOpt)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-sky-600 text-white'
                          : 'bg-white text-slate-700 border border-sky-200 hover:bg-sky-100'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}{clsOpt}
                    </button>
                  );
                })}
              </div>
              {(data?.classes || []).length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-sky-200/60">
                  <span className="text-[10px] font-extrabold text-sky-800 uppercase tracking-wider block">
                    Or Select Specific Class &amp; Section:
                  </span>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                    {(data?.classes || []).map(c => {
                      const clsLabel = getClassName(c.cid || c.id);
                      const selectedCls = (tutorForm.targetClasses || '')
                        .split(',')
                        .map(item => item.trim().toLowerCase())
                        .filter(Boolean);
                      const isSelected = selectedCls.includes(clsLabel.toLowerCase());
                      return (
                        <button
                          key={c.cid || c.id}
                          type="button"
                          onClick={() => handleToggleTutorTargetClass(clsLabel)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white text-slate-700 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '}{clsLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <input
                type="text"
                placeholder="e.g. All Classes, Grade 9 (A), 9-A, Grade 9 - 10 (Matric)"
                className="w-full px-4 py-2.5 bg-white rounded-xl border border-sky-200 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                value={tutorForm.targetClasses}
                onChange={e => setTutorForm({...tutorForm, targetClasses: e.target.value})}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Residential Area / Location</label>
                <input type="text" placeholder="e.g. Model Town, Gulberg, DHA" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={tutorForm.location} onChange={e => setTutorForm({...tutorForm, location: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Available Free Slots / Timings</label>
                <input type="text" placeholder="e.g. 4:00 PM - 7:00 PM" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={tutorForm.availableSlots} onChange={e => setTutorForm({...tutorForm, availableSlots: e.target.value})} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Monthly Tuition Fee / Rate</label>
                <input type="text" placeholder="e.g. Rs. 10,000 / month" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={tutorForm.fees} onChange={e => setTutorForm({...tutorForm, fees: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Experience / Qualification</label>
                <input type="text" placeholder="e.g. MSc Math, 4 Years Experience" className="w-full px-5 py-3 bg-slate-50 rounded-xl border border-slate-200 text-sm font-bold" value={tutorForm.experience} onChange={e => setTutorForm({...tutorForm, experience: e.target.value})} />
              </div>
            </div>

            <button type="submit" className="w-full py-4 bg-sky-600 hover:bg-sky-700 text-white font-black rounded-2xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-sky-600/20">
              {tutorSourceMode === 'teacher' ? '🏫 + Make School Teacher a Tutor' : '+ Save & Add Tutor to Pool'}
            </button>
          </form>
        </Modal>
      )}

      <Footer />
    </div>
  );
};

export default AdminDashboard;