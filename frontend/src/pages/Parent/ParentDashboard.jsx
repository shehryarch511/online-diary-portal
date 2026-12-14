import React, { useState, useContext, useMemo } from 'react';
import { Send, BookOpen, User, Users, GraduationCap, Save, LogOut, DollarSign, Calendar, Image, Award, Bell, Star, Clock, CheckCircle, AlertCircle, MessageSquare, MapPin, Mic, Volume2, Mail, Phone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import Modal from '../../components/Modal';
import Icon from '../../components/Icon';
import AlertMessage from '../../components/AlertMessage';
import Footer from '../../components/Footer';
import VoiceRecorder from '../../components/VoiceRecorder';
import VoicePlayer from '../../components/VoicePlayer';
import NotificationBell from '../../components/NotificationBell';
import { validateStrongPassword, PASSWORD_RULE_HINT } from '../../utils/passwordValidator';
import { doesTutorMatchStudent, doesTutorMatchAnyStudent } from '../../utils/tutorClassMatcher';

const ParentDashboard = () => {
  const {
    user,
    data,
    addComplaint,
    logout,
    updateParent,
    fetchDashboardData,
    addTeacherReview,
    submitLeaveApplication,
    uploadNurseryPhoto,
    bookPTMAppointment,
    selectTutor,
    unassignTutor,
    sendTutorInquiry,
    sendParentMessage
  } = useContext(AuthContext);

  const navigate = useNavigate();

  const [activeTab, setActiveTabState] = useState(() => {
    try {
      const saved = sessionStorage.getItem('diaryportal_tab_parent');
      if (!saved || saved === 'finance' || saved === 'notices') return 'diaries';
      return saved;
    } catch {
      return 'diaries';
    }
  });
  const setActiveTab = (next) => {
    setActiveTabState(next);
    try { sessionStorage.setItem('diaryportal_tab_parent', next); } catch {}
    if (next === 'voiceNotes' || next === 'diaries') {
      fetchDashboardData();
    }
  };
  // Tabs: 'diaries', 'voiceNotes', 'leave', 'nursery', 'results', 'ptm', 'reports', 'tutor', 'profile'
  const [diaryTypeFilter, setDiaryTypeFilter] = useState('All');
  const [showAllChildrenDiaries, setShowAllChildrenDiaries] = useState(true);

  // Modals & Forms
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showNurseryPhotoModal, setShowNurseryPhotoModal] = useState(false);
  const [showPTMModal, setShowPTMModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Form states
  const [complaintForm, setComplaintForm] = useState({ teacherName: '', message: '' });
  const [reviewForm, setReviewForm] = useState({ teacherName: '', rating: 5, comment: '', subject: '' });
  const [leaveForm, setLeaveForm] = useState({ reason: '', fromDate: '', toDate: '', type: 'Medical Leave' });
  const [nurseryPhotoForm, setNurseryPhotoForm] = useState({ caption: '', photoUrl: '' });
  const [ptmForm, setPtmForm] = useState({ teacherName: '', requestedDate: '', requestedTime: '', topic: '' });
  const [tutorForm, setTutorForm] = useState({ name: '', email: '', phoneno: '', password: '', subject: 'All Subjects' });
  const [showTutorModal, setShowTutorModal] = useState(false);

  // Tutor Inquiry Modal state (Parent talks to Tutor about Location, Slots & Fees)
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [selectedTutorForInquiry, setSelectedTutorForInquiry] = useState(null);
  const [inquiryChildIds, setInquiryChildIds] = useState([]);
  const [inquiryForm, setInquiryForm] = useState({
    locationQuery: '',
    slotsQuery: '',
    feesOffer: '',
    message: ''
  });

  // Multi-child Tutor Assignment Modal state (1, 2, or all children)
  const [tutorToAssign, setTutorToAssign] = useState(null);
  const [assignChildIds, setAssignChildIds] = useState([]);
  const [isAssigningTutor, setIsAssigningTutor] = useState(false);

  // Voice note to teacher states
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [voiceTeacher, setVoiceTeacher] = useState('');
  const [voiceSubject, setVoiceSubject] = useState('');
  const [parentVoiceAudio, setParentVoiceAudio] = useState(null);
  const [parentTextMessage, setParentTextMessage] = useState('');
  const [isSendingVoice, setIsSendingVoice] = useState(false);

  React.useEffect(() => {
    fetchDashboardData();
  }, []);

  const parentDetails = user?.details;
  const parentName = parentDetails?.pname || parentDetails?.name || user?.username || 'Parent';

  const formatDisplayDate = (raw) => {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const [parentForm, setParentForm] = useState({
    pname: parentDetails?.pname || '',
    email: parentDetails?.email || '',
    phoneno: parentDetails?.phoneno || '',
    password: ''
  });

  // Keep profile form synced when parentDetails refreshes from DB
  React.useEffect(() => {
    if (!parentDetails) return;
    setParentForm(prev => ({
      pname: parentDetails.pname || parentDetails.name || prev.pname || '',
      email: parentDetails.email || prev.email || '',
      phoneno: parentDetails.phoneno || '',
      password: prev.password
    }));
  }, [parentDetails?.pid, parentDetails?.pname, parentDetails?.email, parentDetails?.phoneno]);

  // All children belonging to this parent (multi-child support: 1, 2, or 3 children)
  const myChildren = useMemo(() => {
    if (!data?.students || data.students.length === 0) return [];
    const currentPid = parentDetails?.pid ?? parentDetails?.id;
    const directSid = parentDetails?.sid ?? parentDetails?.Sid;

    const matched = data.students.filter(s => {
      const sPid = s.pid ?? s.Pid;
      if (currentPid != null && sPid != null && String(sPid) === String(currentPid)) return true;
      if (directSid != null && String(s.sid ?? s.id) === String(directSid)) return true;
      return false;
    });

    return matched;
  }, [parentDetails, data?.students]);

  // Selected child state (allows switching between children for parents with multiple kids)
  const [selectedChildId, setSelectedChildId] = useState(null);

  const assignedStudent = useMemo(() => {
    if (myChildren.length === 0) return null;
    if (selectedChildId) {
      const found = myChildren.find(c => String(c.sid || c.id) === String(selectedChildId));
      if (found) return found;
    }
    return myChildren[0];
  }, [myChildren, selectedChildId]);

  const studentName = assignedStudent?.sname || assignedStudent?.name || 'Student';

  // Current child's resolved class name
  const currentChildClass = useMemo(() => {
    if (!assignedStudent) return 'Assigned Class';
    const clsObj = data?.classes?.find(c => String(c.cid) === String(assignedStudent.cid) || String(c.id) === String(assignedStudent.cid));
    if (clsObj) {
      return clsObj.section ? `${clsObj.cname || clsObj.name} (${clsObj.section})` : (clsObj.cname || clsObj.name);
    }
    return assignedStudent.class || 'Assigned Class';
  }, [assignedStudent, data?.classes]);

  // Helper: filter & sort diaries/notes for a given child
  const getDiariesForChild = (child) => {
    if (!data?.diaries || !child) return [];

    const studentClassObj = data?.classes?.find(c =>
      String(c.cid) === String(child.cid) ||
      String(c.id) === String(child.cid) ||
      c.name === child.class ||
      c.cname === child.class
    );

    const validClassStrings = new Set();
    if (child.class) validClassStrings.add(String(child.class).toLowerCase().trim());
    if (studentClassObj) {
      const cName = String(studentClassObj.cname || studentClassObj.name || "").toLowerCase().trim();
      const cSec = String(studentClassObj.section || "").toLowerCase().trim();
      if (cSec) {
        validClassStrings.add(`${cName} (${cSec})`);
        validClassStrings.add(`${cName} - ${cSec}`);
        validClassStrings.add(`${cName}-${cSec}`);
        validClassStrings.add(`${cName} ${cSec}`);
      } else if (cName) {
        validClassStrings.add(cName);
      }
    }

    const currentStudentId = child.sid || child.id;
    const currentStudentName = (child.sname || child.name || "").toLowerCase().trim();
    const normalize = (str) => String(str || "").toLowerCase().replace(/[^a-z0-9]/g, "");

    return data.diaries
      .filter(d => {
        // 1. Targeted to specific student(s)
        if (d.targetType === 'student' || d.studentId || d.studentName) {
          const idMatches = currentStudentId && d.studentId && String(d.studentId) === String(currentStudentId);
          const nameMatches = currentStudentName && d.studentName && d.studentName.toLowerCase().trim() === currentStudentName;
          return idMatches || nameMatches;
        }

        // 2. Targeted to whole class
        const dClass = String(d.class || "").trim();
        if (!dClass || dClass.toLowerCase() === 'all') return true;

        const normDClass = normalize(dClass);
        for (const cls of validClassStrings) {
          const normCls = normalize(cls);
          if (normDClass === normCls) return true;
        }
        return false;
      })
      .sort((a, b) => {
        const da = new Date(a.date || 0).getTime() || 0;
        const db = new Date(b.date || 0).getTime() || 0;
        if (db !== da) return db - da;
        return (b.id || 0) - (a.id || 0);
      });
  };

  // Diaries filter for assigned student (or all children of this parent when showAllChildrenDiaries is true)
  const studentDiaries = useMemo(() => {
    if (!data?.diaries) return [];
    if (showAllChildrenDiaries && myChildren.length > 1) {
      const seenIds = new Set();
      const combined = [];
      myChildren.forEach(child => {
        getDiariesForChild(child).forEach(entry => {
          if (!seenIds.has(entry.id)) {
            seenIds.add(entry.id);
            combined.push(entry);
          }
        });
      });
      return combined.sort((a, b) => {
        const da = new Date(a.date || 0).getTime() || 0;
        const db = new Date(b.date || 0).getTime() || 0;
        if (db !== da) return db - da;
        return (b.id || 0) - (a.id || 0);
      });
    }
    if (!assignedStudent) return [];
    return getDiariesForChild(assignedStudent);
  }, [assignedStudent, myChildren, showAllChildrenDiaries, data?.diaries, data?.classes]);

  const filteredStudentDiaries = useMemo(() => {
    if (diaryTypeFilter === 'All') return studentDiaries;
    if (diaryTypeFilter === 'Note') {
      return studentDiaries.filter(d => (d.type || 'Homework').toLowerCase().includes('note'));
    }
    return studentDiaries.filter(d => (d.type || 'Homework').toLowerCase() === diaryTypeFilter.toLowerCase());
  }, [studentDiaries, diaryTypeFilter]);

  // Teacher Complaint / Personal Notes for the parent's children (visible ONLY to Parents, hidden from Tutors)
  const teacherChildComplaints = useMemo(() => {
    if (!data?.diaries || data.diaries.length === 0) return [];
    const seen = new Set();
    const list = [];
    const targets = myChildren.length > 0 ? myChildren : (assignedStudent ? [assignedStudent] : []);
    const complaintKeywords = ['complaint', 'shikayat', 'misbehav', 'fight', 'larai', 'discipline', 'conduct', 'punish', 'warning', 'disrespect', 'bully', 'late to school', 'absent', 'uniform', 'rude', 'cheating', 'bad behavior', 'bad behaviour'];

    targets.forEach(child => {
      getDiariesForChild(child).forEach(d => {
        if (seen.has(d.id)) return;
        const t = String(d.type || '').toLowerCase();
        const text = `${d.description || ''} ${d.teacherNote || ''}`.toLowerCase();
        const isComplaintType = t.includes('complaint') || t.includes('personal') || t.includes('behavior') || t.includes('discipline');
        const isComplaintPlainNote = t === 'note' && complaintKeywords.some(k => text.includes(k));
        if (isComplaintType || isComplaintPlainNote) {
          seen.add(d.id);
          list.push(d);
        }
      });
    });
    return list.sort((a, b) => (b.id || 0) - (a.id || 0));
  }, [data?.diaries, data?.classes, myChildren, assignedStudent]);

  // Unified Parent Notifications (Principal Finance Notices + Principal/School Messages for Parents ONLY)
  const parentNotifications = useMemo(() => {
    const targets = myChildren.length > 0 ? myChildren : (assignedStudent ? [assignedStudent] : []);
    const childNames = targets
      .map(c => String(c.sname || c.name || '').toLowerCase().trim())
      .filter(Boolean);

    const childClassLabels = [];
    targets.forEach(c => {
      if (c.class) childClassLabels.push(String(c.class).toLowerCase().trim());
      const clsObj = (data?.classes || []).find(
        cl => String(cl.cid) === String(c.cid) || String(cl.id) === String(c.cid)
      );
      if (clsObj) {
        const base = String(clsObj.cname || clsObj.name || '').toLowerCase().trim();
        const sec = String(clsObj.section || '').toLowerCase().trim();
        if (base) childClassLabels.push(base);
        if (base && sec) {
          childClassLabels.push(`${base} (${sec})`);
          childClassLabels.push(`${base} ${sec}`);
        }
      }
    });

    const finItems = (data?.financeNotices || [])
      .filter(fn => {
        const tType = String(fn.targetType || 'all').toLowerCase().trim();
        const tName = String(fn.targetName || '').toLowerCase().trim();
        if (!tType || tType === 'all') return true;
        if (tType === 'single') {
          if (!tName) return false;
          return childNames.some(cn => cn === tName || cn.includes(tName) || tName.includes(cn));
        }
        if (tType === 'class') {
          if (!tName) return false;
          return childClassLabels.some(cl => cl === tName || cl.includes(tName) || tName.includes(cl));
        }
        return false;
      })
      .map(fn => ({
        uid: `fin-${fn.id}`,
        kind: 'finance',
        badge: 'Finance',
        title: fn.title || 'Finance Notification',
        message: fn.description || '',
        amount: fn.amount || '',
        status: fn.status || '',
        meta: fn.dueDate ? `Due: ${fn.dueDate}` : 'From Principal Finance',
        date: fn.date || '',
        sortTime: new Date(fn.date || 0).getTime() || 0,
        sortId: Number(fn.id) || 0,
      }));

    const noticeItems = (data?.schoolNotices || [])
      .filter(n => {
        const aud = String(n.targetAudience || '').toLowerCase().trim();
        const mentionsTeacher = aud.includes('teacher') || aud.includes('faculty') || aud.includes('staff');
        const mentionsParent = aud.includes('parent') || aud.includes('student') || aud.includes('everyone') || aud.includes('both');
        // Strictly hide Teacher-only Principal messages from Parents
        if (mentionsTeacher && !mentionsParent) return false;
        return true;
      })
      .map(n => {
        const sentByStr = n.sentBy || 'Principal';
        const isPrincipal = sentByStr.toLowerCase().includes('principal') || sentByStr.toLowerCase().includes('admin');
        return {
          uid: `not-${n.id}`,
          kind: 'notice',
          badge: isPrincipal ? 'Principal' : 'Class Notice',
          title: n.title || 'School Notification',
          message: n.content || '',
          meta: `From ${sentByStr}`,
          date: n.date || '',
          sortTime: new Date(n.date || 0).getTime() || 0,
          sortId: Number(n.id) || 0,
        };
      });

    return [...finItems, ...noticeItems].sort((a, b) => {
      if (b.sortTime !== a.sortTime) return b.sortTime - a.sortTime;
      return b.sortId - a.sortId;
    });
  }, [data?.financeNotices, data?.schoolNotices, data?.classes, myChildren, assignedStudent]);

  // Normalized child names set for accurate matching across single/multiple children
  const myChildNamesLower = useMemo(() => {
    return new Set(
      myChildren
        .map(c => String(c.sname || c.name || '').toLowerCase().trim())
        .filter(Boolean)
    );
  }, [myChildren]);

  // Leave Applications for this parent / their children
  const myLeaves = useMemo(() => {
    if (!data?.leaveApplications) return [];
    const pLower = String(parentName || '').toLowerCase().trim();
    return data.leaveApplications.filter(l => {
      const lParent = String(l.parentName || '').toLowerCase().trim();
      const lStudent = String(l.studentName || '').toLowerCase().trim();
      if (pLower && lParent === pLower) return true;
      if (lStudent && myChildNamesLower.has(lStudent)) return true;
      return false;
    });
  }, [data?.leaveApplications, myChildNamesLower, parentName]);

  // Nursery Photos
  const nurseryPhotos = useMemo(() => {
    return data?.nurseryPhotos || [];
  }, [data?.nurseryPhotos]);

  // Exam Results
  const studentResults = useMemo(() => {
    if (!data?.examResults || myChildren.length === 0) return [];
    const activeNameLower = String(assignedStudent?.sname || assignedStudent?.name || '').toLowerCase().trim();
    return data.examResults.filter(r => {
      const rStudent = String(r.studentName || '').toLowerCase().trim();
      if (!rStudent) return false;
      if (showAllChildrenDiaries && myChildren.length > 1) {
        return myChildNamesLower.has(rStudent);
      }
      return activeNameLower ? rStudent === activeNameLower : myChildNamesLower.has(rStudent);
    });
  }, [data?.examResults, myChildren.length, myChildNamesLower, assignedStudent, showAllChildrenDiaries]);

  // PTM Appointments
  const myPTMs = useMemo(() => {
    if (!data?.ptmAppointments) return [];
    const pLower = String(parentName || '').toLowerCase().trim();
    return data.ptmAppointments.filter(p => {
      const pParent = String(p.parentName || '').toLowerCase().trim();
      const pStudent = String(p.studentName || '').toLowerCase().trim();
      if (pLower && pParent === pLower) return true;
      if (pStudent && myChildNamesLower.has(pStudent)) return true;
      return false;
    });
  }, [data?.ptmAppointments, parentName, myChildNamesLower]);

  // Complaints
  const myComplaints = useMemo(() => {
    if (!data?.complaints) return [];
    const pId = parentDetails?.pid || parentDetails?.id;
    return data.complaints.filter(c => String(c.parentId) === String(pId));
  }, [parentDetails, data?.complaints]);

  // Handlers
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchDashboardData();
    setTimeout(() => setIsRefreshing(false), 500);
    setToast({ message: 'Dashboard synchronized!', type: 'success' });
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    if (parentForm.password) {
      const pwdCheck = validateStrongPassword(parentForm.password);
      if (!pwdCheck.valid) {
        setToast({ message: pwdCheck.message, type: 'error' });
        return;
      }
    }
    const payload = {
      pid: parentDetails?.pid || parentDetails?.id,
      pname: parentForm.pname.trim(),
      email: parentForm.email.trim(),
      phoneno: parentForm.phoneno ? parentForm.phoneno.trim() : '',
      password: parentForm.password ? parentForm.password.trim() : '',
      sid: parentDetails?.sid ?? parentDetails?.Sid ?? null
    };
    const result = await updateParent(payload);
    if (result?.success) {
      setToast({ message: 'Profile updated successfully!', type: 'success' });
      setParentForm(prev => ({ ...prev, password: '' }));
    } else {
      setToast({ message: result?.message || 'Update failed (check email/password uniqueness and format).', type: 'error' });
    }
  };

  const handleComplaintSubmit = async (e) => {
    e.preventDefault();
    if (!complaintForm.teacherName || !complaintForm.message) {
      setToast({ message: 'Please fill in all fields', type: 'error' });
      return;
    }

    const payload = {
      parentId: parentDetails?.pid || parentDetails?.id || 0,
      teacherName: complaintForm.teacherName,
      message: complaintForm.message
    };

    const success = await addComplaint(payload);
    if (success) {
      setToast({ message: 'Incident report submitted to Principal!', type: 'success' });
      setShowComplaintModal(false);
      setComplaintForm({ teacherName: '', message: '' });
    } else {
      setToast({ message: 'Failed to submit complaint. Please check server connection.', type: 'error' });
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewForm.teacherName || !reviewForm.comment) {
      setToast({ message: 'Please select a teacher and write a comment.', type: 'error' });
      return;
    }
    const ok = await addTeacherReview({
      teacherName: reviewForm.teacherName,
      parentName,
      studentName,
      rating: parseInt(reviewForm.rating, 10),
      comment: reviewForm.comment,
      subject: reviewForm.subject || 'General'
    });
    if (ok) {
      setToast({ message: 'Teacher review and feedback posted!', type: 'success' });
      setShowReviewModal(false);
      setReviewForm({ teacherName: '', rating: 5, comment: '', subject: '' });
    } else {
      setToast({ message: 'Failed to save teacher review to server.', type: 'error' });
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    if (!leaveForm.reason || !leaveForm.fromDate) {
      setToast({ message: 'Please provide reason and from date.', type: 'error' });
      return;
    }
    const resolvedClass = currentChildClass && currentChildClass !== 'Assigned Class'
      ? currentChildClass
      : (assignedStudent?.class || '');
    const ok = await submitLeaveApplication({
      studentName,
      className: resolvedClass,
      parentName,
      reason: leaveForm.reason,
      fromDate: leaveForm.fromDate,
      toDate: leaveForm.toDate || leaveForm.fromDate,
      type: leaveForm.type
    });
    if (ok) {
      setToast({ message: 'Leave application submitted to Class Teacher!', type: 'success' });
      setShowLeaveModal(false);
      setLeaveForm({ reason: '', fromDate: '', toDate: '', type: 'Medical Leave' });
    } else {
      setToast({ message: 'Failed to submit leave application to server.', type: 'error' });
    }
  };

  const handleNurseryPhotoSubmit = async (e) => {
    e.preventDefault();
    if (!nurseryPhotoForm.caption) {
      setToast({ message: 'Please enter a photo caption.', type: 'error' });
      return;
    }
    const resolvedClass = currentChildClass && currentChildClass !== 'Assigned Class'
      ? currentChildClass
      : (assignedStudent?.class || 'Nursery-A');
    const ok = await uploadNurseryPhoto({
      studentName,
      className: resolvedClass,
      caption: nurseryPhotoForm.caption,
      photoUrl: nurseryPhotoForm.photoUrl || "https://images.unsplash.com/photo-1511895426328-dc8714191300?w=500&q=80",
      uploadedBy: parentName
    });
    if (ok) {
      setToast({ message: 'Family event photo uploaded for Nursery Class Chart!', type: 'success' });
      setShowNurseryPhotoModal(false);
      setNurseryPhotoForm({ caption: '', photoUrl: '' });
    } else {
      setToast({ message: 'Failed to upload photo to server.', type: 'error' });
    }
  };

  const handlePTMSubmit = async (e) => {
    e.preventDefault();
    if (!ptmForm.teacherName || !ptmForm.requestedDate) {
      setToast({ message: 'Please select a teacher and date.', type: 'error' });
      return;
    }
    const resolvedClass = currentChildClass && currentChildClass !== 'Assigned Class'
      ? currentChildClass
      : (assignedStudent?.class || '');
    const ok = await bookPTMAppointment({
      parentName,
      teacherName: ptmForm.teacherName,
      studentName,
      className: resolvedClass,
      requestedDate: ptmForm.requestedDate,
      requestedTime: ptmForm.requestedTime || '10:00 AM',
      topic: ptmForm.topic || 'General academic review'
    });
    if (ok) {
      setToast({ message: 'Parent-Teacher Meeting appointment slot requested!', type: 'success' });
      setShowPTMModal(false);
      setPtmForm({ teacherName: '', requestedDate: '', requestedTime: '', topic: '' });
    } else {
      setToast({ message: 'Failed to request PTM slot. Please check server connection.', type: 'error' });
    }
  };

  // Voice messages & conversations with teachers (Parent -> Teacher + Teacher Reply)
  const myParentMessages = useMemo(() => {
    if (!data?.parentMessages) return [];
    const pId = parentDetails?.pid || parentDetails?.id;
    const childNamesLower = new Set(
      myChildren.map(c => String(c.sname || c.name || '').toLowerCase().trim()).filter(Boolean)
    );
    if (studentName) childNamesLower.add(studentName.toLowerCase().trim());

    return data.parentMessages.filter(m =>
      (pId && m.parentId != null && String(m.parentId) === String(pId)) ||
      (m.parentName && parentName && m.parentName.toLowerCase().trim() === parentName.toLowerCase().trim()) ||
      (m.studentName && childNamesLower.has(m.studentName.toLowerCase().trim()))
    );
  }, [data?.parentMessages, parentDetails, parentName, studentName, myChildren]);

  // Teacher -> Parent Voice Notes (attached to Diaries or Student Notes across all linked children)
  const teacherVoiceDiaries = useMemo(() => {
    if (!data?.diaries || data.diaries.length === 0) return [];
    const seen = new Set();
    const list = [];
    const targets = myChildren.length > 0 ? myChildren : (assignedStudent ? [assignedStudent] : []);
    targets.forEach(child => {
      getDiariesForChild(child).forEach(d => {
        const hasAudio = typeof d.voiceNote === 'string' && d.voiceNote.trim().length > 0;
        if (hasAudio && !seen.has(d.id)) {
          seen.add(d.id);
          list.push(d);
        }
      });
    });
    return list.sort((a, b) => {
      const da = new Date(a.date || 0).getTime() || 0;
      const db = new Date(b.date || 0).getTime() || 0;
      if (db !== da) return db - da;
      return (b.id || 0) - (a.id || 0);
    });
  }, [data?.diaries, data?.classes, myChildren, assignedStudent]);

  const totalVoiceNotesCount = myParentMessages.length + teacherVoiceDiaries.length;

  const handleOpenVoiceModal = (teacherNameArg = '', subjectName = '') => {
    const teachersList = data?.teachers || [];
    const targetLower = String(teacherNameArg || '').toLowerCase().trim();
    const matchedTeacher = targetLower
      ? teachersList.find(t => {
          const n = String(t.tname || t.name || '').toLowerCase().trim();
          return n === targetLower || n.includes(targetLower) || targetLower.includes(n);
        })
      : null;

    const childClassTeacher = assignedStudent?.cid
      ? teachersList.find(t => t.teacherType === 'ClassTeacher' && String(t.cid) === String(assignedStudent.cid))
      : null;

    const resolvedTeacher =
      (matchedTeacher && (matchedTeacher.tname || matchedTeacher.name)) ||
      (teacherNameArg && teacherNameArg.trim()) ||
      (childClassTeacher && (childClassTeacher.tname || childClassTeacher.name)) ||
      (teachersList[0] && (teachersList[0].tname || teachersList[0].name)) ||
      '';

    setVoiceTeacher(resolvedTeacher);
    setVoiceSubject(subjectName || 'General');
    setParentVoiceAudio(null);
    setParentTextMessage('');
    setShowVoiceModal(true);
  };

  const handleSendVoiceMessage = async (e) => {
    e?.preventDefault?.();
    if (!voiceTeacher || !voiceTeacher.trim()) {
      setToast({ message: 'Please select a teacher first.', type: 'error' });
      return;
    }
    if (!parentVoiceAudio && !parentTextMessage.trim()) {
      setToast({ message: 'Please record a voice note (press Stop after recording) or type a message.', type: 'error' });
      return;
    }

    setIsSendingVoice(true);
    const pId = parentDetails?.pid || parentDetails?.id || 0;
    const resolvedClassName =
      currentChildClass && currentChildClass !== 'Assigned Class'
        ? currentChildClass
        : (assignedStudent?.class || '');

    const payload = {
      parentId: pId,
      parentName: parentName,
      studentName: studentName,
      className: resolvedClassName,
      teacherName: voiceTeacher.trim(),
      subject: voiceSubject || 'General',
      messageText: parentTextMessage.trim() || '',
      voiceNote: parentVoiceAudio || null
    };

    const result = await sendParentMessage(payload);
    setIsSendingVoice(false);
    if (result?.success) {
      setToast({ message: 'Voice note sent to teacher successfully!', type: 'success' });
      setShowVoiceModal(false);
      setParentVoiceAudio(null);
      setParentTextMessage('');
    } else {
      setToast({ message: result?.message || 'Failed to send voice note. Check server connection.', type: 'error' });
    }
  };

  const navItems = [
    { id: 'diaries', label: 'Diaries & Homework', icon: 'book' },
    { id: 'voiceNotes', label: `Voice Notes ${totalVoiceNotesCount > 0 ? `(${totalVoiceNotesCount})` : ''}`, icon: 'mic' },
    { id: 'leave', label: 'Leave Application', icon: 'calendar' },
    { id: 'nursery', label: 'Nursery Chart', icon: 'users' },
    { id: 'results', label: 'Exam Results', icon: 'award' },
    { id: 'ptm', label: 'PTM Meetings', icon: 'users' },
    { id: 'reports', label: 'Complaints', icon: 'alert' },
    { id: 'tutor', label: 'Home Tutor', icon: 'book' },
    { id: 'profile', label: 'Profile', icon: 'settings' }
  ];

  // Active child(ren) in scope for class-filtered views (respects multi-child switcher)
  const activeChildrenForTutors = useMemo(() => {
    if (myChildren.length === 0) return [];
    if (showAllChildrenDiaries && myChildren.length > 1) {
      return myChildren;
    }
    return assignedStudent ? [assignedStudent] : [myChildren[0]];
  }, [myChildren, showAllChildrenDiaries, assignedStudent]);

  // Helper: children of this parent whose class/section matches a tutor's targetClasses
  const getEligibleChildrenForTutor = (tutor) => {
    if (!tutor || myChildren.length === 0) return [];
    const target = tutor.targetClasses ?? tutor.TargetClasses;
    return myChildren.filter(child =>
      doesTutorMatchStudent(target, child, data?.classes || [])
    );
  };

  // Pool tutors — approved, unassigned tutors whose targetClasses match the active child(ren)'s class/section
  const tutorPool = useMemo(() => {
    return (data?.tutors || []).filter(t => {
      const pId = t.parentId ?? t.ParentId;
      const isUnassigned = !pId || pId === 0 || pId === '0' || pId === 'null';
      const status = String(t.status || t.Status || '').trim().toLowerCase();
      const isApproved = status === 'approved' || status === '' || !t.status;
      if (!isUnassigned || !isApproved) return false;

      const target = t.targetClasses ?? t.TargetClasses;
      return doesTutorMatchAnyStudent(target, activeChildrenForTutors, data?.classes || []);
    });
  }, [data?.tutors, activeChildrenForTutors, data?.classes]);

  // Inquiries sent by this parent to tutors
  const myTutorInquiries = useMemo(() => {
    if (!data?.tutorInquiries) return [];
    const pId = parentDetails?.pid || parentDetails?.id;
    const pEmail = (parentDetails?.email || user?.email || '').toLowerCase().trim();
    return data.tutorInquiries.filter(inq => {
      const idMatch = pId && (String(inq.parentId) === String(pId));
      const emailMatch = pEmail && inq.parentEmail && inq.parentEmail.toLowerCase().trim() === pEmail;
      return idMatch || emailMatch;
    });
  }, [data?.tutorInquiries, parentDetails, user]);

  // Resolve all children assigned to a hired tutor (supports comma-separated studentIds or single sid)
  const getAssignedStudentsForTutor = (tutor) => {
    if (!tutor) return [];
    const rawIds = tutor.studentIds || tutor.StudentIds || '';
    const parsedIds = rawIds
      ? rawIds.split(',').map(x => x.trim()).filter(Boolean)
      : (tutor.sid ? [String(tutor.sid)] : []);
    if (parsedIds.length === 0) return [];
    return myChildren.filter(c => parsedIds.includes(String(c.sid || c.id)));
  };

  const getChildClassLabel = (child) => {
    if (!child) return '';
    const clsObj = data?.classes?.find(c => String(c.cid) === String(child.cid) || String(c.id) === String(child.cid));
    if (clsObj) return clsObj.section ? `${clsObj.cname || clsObj.name} (${clsObj.section})` : (clsObj.cname || clsObj.name);
    return child.class || '';
  };

  const assignTutorToSelectedChildren = async (tutorId, childIds) => {
    const pid = parentDetails?.pid || parentDetails?.id || 0;
    const cleanIds = childIds.map(id => String(id).trim()).filter(Boolean);
    if (cleanIds.length === 0) {
      setToast({ message: 'Please select at least 1 child!', type: 'error' });
      return false;
    }
    const primarySid = parseInt(cleanIds[0], 10);
    const studentIdsCsv = cleanIds.join(',');
    setIsAssigningTutor(true);
    try {
      const result = await selectTutor(tutorId, pid, primarySid, studentIdsCsv);
      if (result?.success) {
        const names = myChildren
          .filter(c => cleanIds.includes(String(c.sid || c.id)))
          .map(c => c.sname || c.name)
          .join(', ');
        setToast({
          message: `Tutor successfully assigned to: ${names || cleanIds.length + ' child(ren)'}!`,
          type: 'success'
        });
        setTutorToAssign(null);
        setAssignChildIds([]);
        return true;
      } else {
        setToast({ message: result?.message || 'Failed to assign tutor.', type: 'error' });
        return false;
      }
    } finally {
      setIsAssigningTutor(false);
    }
  };

  const handleSelectTutor = async (tutorOrId) => {
    const tutorObj = typeof tutorOrId === 'object'
      ? tutorOrId
      : (data?.tutors || []).find(t => String(t.id) === String(tutorOrId)) || { id: tutorOrId, name: 'Tutor' };

    const tutorStatusLower = String(tutorObj?.status || tutorObj?.Status || '').trim().toLowerCase();
    if (tutorStatusLower === 'suspended' || tutorStatusLower === 'rejected') {
      setToast({
        message: `Tutor "${tutorObj.name || 'This tutor'}" is currently suspended and cannot be assigned.`,
        type: 'error'
      });
      return;
    }

    if (myChildren.length === 0) {
      setToast({ message: 'No linked student found for this parent.', type: 'error' });
      return;
    }

    const eligibleChildren = getEligibleChildrenForTutor(tutorObj);
    if (eligibleChildren.length === 0) {
      setToast({
        message: `This tutor teaches ${tutorObj.targetClasses || 'other classes'} and is not available for your child's class.`,
        type: 'error'
      });
      return;
    }

    // If only 1 child matches this tutor's class/section, assign directly to that child
    if (eligibleChildren.length === 1) {
      const singleSid = eligibleChildren[0]?.sid || eligibleChildren[0]?.id;
      await assignTutorToSelectedChildren(tutorObj.id, [String(singleSid)]);
      return;
    }

    // Multiple eligible children: let parent choose 1, 2, or all eligible children
    const eligibleIdSet = new Set(eligibleChildren.map(c => String(c.sid || c.id)));
    const existingAssigned = getAssignedStudentsForTutor(tutorObj)
      .map(c => String(c.sid || c.id))
      .filter(id => eligibleIdSet.has(id));
    const defaultIds = existingAssigned.length > 0
      ? existingAssigned
      : eligibleChildren.map(c => String(c.sid || c.id));
    setAssignChildIds(defaultIds);
    setTutorToAssign(tutorObj);
  };

  const handleUnassignTutor = async (id, name) => {
    if (!window.confirm(`Unassign "${name}" from your child(ren)? They will be returned to the tutor pool.`)) return;
    await unassignTutor(id);
    setToast({ message: `Tutor "${name}" unassigned successfully.`, type: 'success' });
  };

  const openInquiryModal = (tutor) => {
    setSelectedTutorForInquiry(tutor);
    const eligible = getEligibleChildrenForTutor(tutor);
    const initialIds = (eligible.length > 0 ? eligible : myChildren).map(c => String(c.sid || c.id));
    setInquiryChildIds(initialIds);
    setInquiryForm({
      locationQuery: '',
      slotsQuery: '',
      feesOffer: '',
      message: ''
    });
    setShowInquiryModal(true);
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (!selectedTutorForInquiry) return;

    const chosenNames = myChildren
      .filter(c => inquiryChildIds.includes(String(c.sid || c.id)))
      .map(c => `${c.sname || c.name}${getChildClassLabel(c) ? ` (${getChildClassLabel(c)})` : ''}`)
      .join(', ');

    const pId = parentDetails?.pid || parentDetails?.id || 0;
    const inquiryPayload = {
      tutorId: selectedTutorForInquiry.id,
      tutorName: selectedTutorForInquiry.name,
      parentId: pId,
      parentName: parentName,
      parentEmail: parentDetails?.email || user?.email || '',
      parentPhone: parentDetails?.phoneno || '',
      studentName: chosenNames || studentName,
      locationQuery: inquiryForm.locationQuery,
      slotsQuery: inquiryForm.slotsQuery,
      feesOffer: inquiryForm.feesOffer,
      message: inquiryForm.message
    };

    await sendTutorInquiry(inquiryPayload);
    setToast({ message: `Message sent to ${selectedTutorForInquiry.name}!`, type: 'success' });
    setShowInquiryModal(false);
    setSelectedTutorForInquiry(null);
  };

  return (
    <div className="min-h-screen bg-campus-canvas font-sans flex flex-col">
      {toast && <AlertMessage message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* NAVBAR */}
      <header className="w-full glass-nav sticky top-0 z-[100]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-amber-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Icon name="users" size={20} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-extrabold text-slate-900 tracking-tight leading-none">
                  DiaryPortal
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/80 text-[10px] font-extrabold text-amber-700 uppercase tracking-wider">
                  Parent
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <NotificationBell
              notifications={parentNotifications}
              storageKey={`parent_${parentDetails?.pid || parentDetails?.id || parentName}`}
              onOpen={fetchDashboardData}
              onNewNotification={(item) =>
                setToast({
                  message:
                    item.kind === 'finance'
                      ? `Finance Notification: ${item.title}${item.amount ? ` (${item.amount})` : ''}`
                      : `Principal Notification: ${item.title}`,
                  type: 'info',
                })
              }
            />

            <button
              type="button"
              onClick={handleManualRefresh}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100/80 hover:bg-indigo-50 border border-slate-200/70 hover:border-indigo-200 text-slate-600 hover:text-indigo-700 text-xs font-bold transition-all cursor-pointer"
              title="Sync Portal"
            >
              <Icon name="activity" size={15} className={isRefreshing ? 'animate-spin text-indigo-600' : ''} />
              <span className="hidden md:inline">Sync</span>
            </button>

            <div className="h-7 w-[1px] bg-slate-200/80 hidden sm:block" />

            <div className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-2xl bg-slate-50/90 border border-slate-200/70">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-700 text-white font-display font-bold text-xs flex items-center justify-center shadow-sm">
                {(parentName || 'P').charAt(0).toUpperCase()}
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-extrabold text-slate-900 leading-none">{parentName}</p>
                <p className="text-[10px] font-semibold text-slate-400 mt-0.5 leading-none">
                  {myChildren.length} {myChildren.length === 1 ? 'Child' : 'Children'} Linked
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => { logout(); navigate('/'); }}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200/70 hover:border-rose-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
              title="Logout"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Clean Single-Row Horizontal Navigation Rail */}
        <nav className="w-full py-2.5 px-4 sm:px-6 lg:px-8 border-t border-slate-100/90 bg-white/75">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {navItems.map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`group flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/25'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/90'
                    }`}
                  >
                    <Icon
                      name={tab.icon}
                      size={14}
                      className={isSelected ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'}
                    />
                    <span>{tab.label}</span>
                    {tab.id === 'tutor' && tutorPool.length > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-sky-500 text-white'
                        }`}
                      >
                        {tutorPool.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </header>

      {/* MAIN BODY */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 flex-grow w-full animate-page-in">

        {/* HERO BANNER FOR PARENT (LIGHT THEME) */}
        <div className="bg-mesh-parent rounded-[32px] p-7 sm:p-8 text-slate-900 shadow-[0_14px_40px_-15px_rgba(79,70,229,0.12)] border border-indigo-100/90 relative overflow-hidden flex flex-col justify-between gap-6">
          <div className="absolute inset-0 bg-dot-grid-light opacity-70 pointer-events-none" />
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-200/35 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 bg-white/90 border border-indigo-100 text-indigo-700 rounded-full text-[10px] font-extrabold uppercase tracking-[0.2em] shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Parent Portal • {myChildren.length} {myChildren.length > 1 ? 'Children Enrolled' : 'Child Enrolled'}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
                Welcome, <span className="text-gradient">{parentName}</span>
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm font-semibold">
                Active Student: <span className="font-extrabold text-slate-900">{studentName}</span>{' '}
                <span className="text-indigo-600">({currentChildClass})</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setActiveTab('tutor')}
                className="px-5 py-3 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white rounded-2xl text-xs font-display font-bold uppercase tracking-wider transition-all shadow-lg shadow-sky-500/25 flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <User size={15} /> Home Tutor Pool {tutorPool.length > 0 ? `(${tutorPool.length})` : ''}
              </button>
              <button
                onClick={() => setShowReviewModal(true)}
                className="px-5 py-3 bg-white text-slate-800 border border-slate-200/90 rounded-2xl text-xs font-display font-bold uppercase tracking-wider hover:bg-amber-50 hover:border-amber-200 transition-all shadow-xs flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <Star size={15} className="text-amber-500 fill-amber-500" /> Review Teacher
              </button>
              <button
                onClick={() => setShowLeaveModal(true)}
                className="px-5 py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-2xl text-xs font-display font-bold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <Calendar size={15} /> Apply Leave
              </button>
            </div>
          </div>

          {/* ENROLLED CHILDREN CARDS & SWITCHER (works for 1, 2, or 3 children) */}
          <div className="z-10 pt-5 border-t border-indigo-100/80">
            {myChildren.length > 0 ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-indigo-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Users size={15} className="text-indigo-600" />
                    Your Enrolled {myChildren.length === 1 ? 'Child' : `Children (${myChildren.length})`}
                  </span>
                  {myChildren.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setShowAllChildrenDiaries(prev => !prev)}
                      className={`px-3.5 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                        showAllChildrenDiaries
                          ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                          : "bg-white text-indigo-700 hover:bg-indigo-50 border border-indigo-200"
                      }`}
                    >
                      {showAllChildrenDiaries ? "✓ Showing All Children's Diaries" : "Show All Children"}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {myChildren.map((child, idx) => {
                    const childSid = child.sid || child.id;
                    const isSelected = !showAllChildrenDiaries && String(childSid) === String(assignedStudent?.sid || assignedStudent?.id);
                    const childClsObj = data?.classes?.find(c => String(c.cid) === String(child.cid) || String(c.id) === String(child.cid));
                    const childCls = childClsObj
                      ? (childClsObj.section ? `${childClsObj.cname || childClsObj.name} (${childClsObj.section})` : (childClsObj.cname || childClsObj.name))
                      : (child.class || "Class");
                    const classTeacherObj = data?.teachers?.find(t =>
                      t.teacherType === 'ClassTeacher' && String(t.cid) === String(child.cid)
                    );
                    const childEntries = getDiariesForChild(child);
                    const notesCount = childEntries.filter(e => (e.type || '').toLowerCase().includes('note')).length;
                    const hwCount = childEntries.length - notesCount;
                    return (
                      <button
                        key={childSid || idx}
                        type="button"
                        onClick={() => {
                          setSelectedChildId(childSid);
                          if (myChildren.length > 1) setShowAllChildrenDiaries(false);
                        }}
                        className={`p-3.5 rounded-2xl text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected
                            ? "bg-white text-slate-900 shadow-lg shadow-indigo-500/15 ring-2 ring-indigo-500 border border-indigo-300"
                            : "bg-white/80 hover:bg-white text-slate-800 border border-slate-200/80 hover:border-indigo-200 shadow-xs"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                            isSelected ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm" : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                          }`}>
                            {(child.sname || child.name || "S")[0]}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-sm text-slate-900 truncate">{child.sname || child.name}</span>
                              {isSelected && <span className="text-xs">⭐</span>}
                            </div>
                            <p className="text-[11px] font-bold text-indigo-600 flex items-center gap-1 mt-0.5">
                              <GraduationCap size={12} />
                              <span>{childCls}</span>
                              <span className="text-slate-400">· ID #{childSid}</span>
                            </p>
                            {classTeacherObj && (
                              <p className="text-[10px] font-semibold text-slate-500 truncate">
                                Class Teacher: {classTeacherObj.tname || classTeacherObj.name}
                              </p>
                            )}
                            <p className={`text-[10px] font-extrabold mt-1 ${
                              childEntries.length > 0 ? "text-emerald-700" : "text-slate-400"
                            }`}>
                              {childEntries.length > 0
                                ? `📝 ${notesCount} Note${notesCount === 1 ? '' : 's'} · 📚 ${hwCount} Diary`
                                : 'No entries yet'}
                            </p>
                          </div>
                        </div>
                        <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-lg shrink-0 ${
                          isSelected ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
                        }`}>
                          {isSelected ? "Active" : "View"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs font-bold text-amber-800">
                ⚠️ No students are linked to this parent account ({parentName}) yet. Please ask the Principal to link your child.
              </div>
            )}
          </div>
        </div>

        {/* TAB 1: DIARIES & HOMEWORK */}
        {activeTab === 'diaries' && (
          <div className="space-y-8">
            {/* Approved Tutor Quick Strip */}
            {tutorPool.length > 0 && (
              <div className="px-5 py-4 bg-white rounded-3xl border border-sky-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
                    <GraduationCap size={18} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase rounded-md">
                      Approved
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">
                      {tutorPool.length} Home {tutorPool.length === 1 ? 'Tutor' : 'Tutors'} Available
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('tutor')}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
                >
                  View Tutor Pool
                </button>
              </div>
            )}

            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Daily Homework, Notes & Diaries</h3>
                <p className="text-slate-400 text-sm font-medium">
                  {showAllChildrenDiaries && myChildren.length > 1
                    ? `Showing entries for all ${myChildren.length} children (${studentDiaries.length} total)`
                    : `Diary & notes for ${studentName} (${currentChildClass})`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
                  {['All', 'Homework', 'Note', 'Announcement'].map(typeOpt => (
                    <button
                      key={typeOpt}
                      type="button"
                      onClick={() => setDiaryTypeFilter(typeOpt)}
                      className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${
                        diaryTypeFilter === typeOpt
                          ? 'bg-white text-indigo-600 shadow-sm'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {typeOpt}
                    </button>
                  ))}
                </div>

                <button onClick={() => setShowReviewModal(true)} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-slate-900 transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2">
                  <Star size={16} className="fill-white" /> Post Teacher Feedback
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredStudentDiaries.map(diary => {
                const formattedDate = diary.date
                  ? (() => {
                      const dt = new Date(diary.date);
                      return isNaN(dt.getTime())
                        ? diary.date
                        : dt.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                    })()
                  : '';
                const isNoteEntry = (diary.type || '').toLowerCase().includes('note');
                const isComplaintNote = (diary.type || '').toLowerCase().includes('complaint') || (diary.type || '').toLowerCase().includes('personal');
                return (
                <div key={diary.id} className={`bg-white p-8 rounded-[36px] border shadow-sm hover:shadow-2xl transition-all duration-500 flex flex-col justify-between group hover:-translate-y-1 relative overflow-hidden ${isComplaintNote ? 'border-rose-200' : isNoteEntry ? 'border-amber-200/80' : 'border-slate-100'}`}>
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-wider">{diary.subject}</span>
                        {isComplaintNote ? (
                          <span className="px-3 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-[10px] font-black uppercase tracking-wider">
                            🔒 Parent Only · {diary.studentName || studentName}
                          </span>
                        ) : diary.targetType === 'student' || diary.studentName ? (
                          <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200/80 rounded-xl text-[10px] font-black uppercase tracking-wider">
                            👤 {diary.type || 'Study Note'} for {diary.studentName || studentName}
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/80 rounded-xl text-[10px] font-black uppercase tracking-wider">
                            🏫 Class ({diary.class})
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">{formattedDate}</span>
                    </div>

                    <p className="text-slate-700 font-bold text-base leading-relaxed">{diary.description}</p>

                    {diary.teacherNote && (
                      <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Teacher Instructions</p>
                        <p className="text-xs font-bold text-slate-600 italic">"{diary.teacherNote}"</p>
                      </div>
                    )}

                    {/* AUDIO PLAYER & TTS (FOR PARENTS WHO CANNOT READ) */}
                    <div className="pt-2">
                      <VoicePlayer 
                        audioUrl={diary.voiceNote} 
                        textFallback={`${diary.subject}: ${diary.description}${diary.teacherNote ? '. Note: ' + diary.teacherNote : ''}`}
                        speaker={diary.teacher || "Teacher"}
                        title={diary.voiceNote ? "Teacher's Voice Note" : "Listen to Homework (Read Aloud)"}
                      />
                    </div>

                    {/* REPLY TO TEACHER VIA VOICE NOTE BUTTON */}
                    <button
                      type="button"
                      onClick={() => handleOpenVoiceModal(diary.teacher, diary.subject)}
                      className="w-full py-3 px-4 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200/90 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
                    >
                      <Mic size={15} className="text-purple-600" />
                      <span>Reply with Voice Note to Teacher</span>
                    </button>
                  </div>

                  <div className="pt-6 border-t border-slate-50 mt-6 flex items-center justify-between text-[10px] font-black text-slate-400 uppercase">
                    <span>Teacher: {diary.teacher}</span>
                    <span className={`font-extrabold ${isNoteEntry ? 'text-amber-600' : 'text-indigo-600'}`}>{diary.type || 'Homework'}</span>
                  </div>
                </div>
                );
              })}

              {filteredStudentDiaries.length === 0 && (
                <div className="col-span-full py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-slate-100">
                  <Icon name="book" size={48} className="mx-auto text-slate-300 mb-4" />
                  <h4 className="text-xl font-black text-slate-900">No {diaryTypeFilter === 'All' ? 'Diary or Note' : diaryTypeFilter} Entries Found</h4>
                  <p className="text-slate-400 text-xs font-bold mt-1">
                    {myChildren.length > 0
                      ? `No ${diaryTypeFilter === 'All' ? 'diary or note' : diaryTypeFilter.toLowerCase()} entries have been posted yet for ${showAllChildrenDiaries && myChildren.length > 1 ? 'your children' : `${studentName} (${currentChildClass})`}.`
                      : 'Class teachers will post daily diary tasks here.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: LEAVE APPLICATION */}
        {activeTab === 'leave' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Student Leave Applications</h3>
                <p className="text-slate-400 text-sm font-medium">Submit leave requests directly in student diary</p>
              </div>

              <button onClick={() => setShowLeaveModal(true)} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-slate-900 transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2">
                <Calendar size={16} /> Submit New Leave
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myLeaves.map(leave => (
                <div key={leave.id} className="bg-white p-8 rounded-[36px] border border-slate-100 shadow-sm space-y-6">
                  <div className="flex items-center justify-between">
                    <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                      leave.status === 'Approved' ? 'bg-emerald-50 text-emerald-600' : leave.status === 'Rejected' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      Status: {leave.status}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">Applied: {formatDisplayDate(leave.appliedDate)}</span>
                  </div>

                  <div>
                    <h4 className="text-lg font-black text-slate-900 mb-1">{leave.type}</h4>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">"{leave.reason}"</p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>From: {leave.fromDate}</span>
                    <span>To: {leave.toDate}</span>
                  </div>
                </div>
              ))}

              {myLeaves.length === 0 && (
                <div className="col-span-full py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-slate-100">
                  <Calendar size={48} className="mx-auto text-slate-300 mb-4" />
                  <h4 className="text-xl font-black text-slate-900">No Leave Requests</h4>
                  <p className="text-slate-400 text-xs font-bold mt-1">Submit a leave application when your child is absent.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: NURSERY CLASS CHART */}
        {activeTab === 'nursery' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Nursery Class Activity Chart</h3>
                <p className="text-slate-400 text-sm font-medium">Upload family event photos for teachers to feature on the Nursery class chart!</p>
              </div>

              <button onClick={() => setShowNurseryPhotoModal(true)} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-slate-900 transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2">
                <Image size={16} /> Upload Family Photo
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {nurseryPhotos.map(photo => (
                <div key={photo.id} className="bg-white rounded-[36px] border border-slate-100 shadow-sm overflow-hidden flex flex-col justify-between group">
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <img src={photo.photoUrl} alt={photo.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    {photo.includedInChart && (
                      <span className="absolute top-3 right-3 px-3 py-1 bg-emerald-500 text-white text-[9px] font-black uppercase rounded-lg shadow-md">
                        Featured on Class Chart ✓
                      </span>
                    )}
                  </div>
                  <div className="p-6 space-y-3">
                    <h4 className="font-bold text-slate-900 text-base">{photo.caption}</h4>
                    <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase">
                      <span>Uploaded by: {photo.uploadedBy}</span>
                      <span>{formatDisplayDate(photo.date)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: EXAM RESULTS */}
        {activeTab === 'results' && (
          <div className="space-y-8">
            <div>
              <h3 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Quiz & Exam Marksheets</h3>
              <p className="text-slate-400 text-sm font-medium">Detailed subject scores & teacher remarks for {studentName}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {studentResults.map(res => (
                <div key={res.id} className="bg-white p-8 rounded-[36px] border border-slate-100 shadow-sm space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase">{res.subject}</span>
                      <h4 className="text-xl font-black text-slate-900 mt-2">{res.examTitle}</h4>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl font-black text-indigo-600">{res.marksObtained}/{res.totalMarks}</span>
                      <p className="text-[10px] font-black text-emerald-600 uppercase mt-1">Grade: {res.grade}</p>
                    </div>
                  </div>

                  {res.teacherComments && (
                    <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Teacher Comments</p>
                      <p className="text-xs font-bold text-slate-600 italic">"{res.teacherComments}"</p>
                    </div>
                  )}
                </div>
              ))}

              {studentResults.length === 0 && (
                <div className="col-span-full py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-slate-100">
                  <Award size={48} className="mx-auto text-slate-300 mb-4" />
                  <h4 className="text-xl font-black text-slate-900">No Exam Marksheets Recorded</h4>
                  <p className="text-slate-400 text-xs font-bold mt-1">Scores will be published here by subject teachers.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: PTM MEETINGS */}
        {activeTab === 'ptm' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h3 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Parent Teacher Meetings (PTM)</h3>
                <p className="text-slate-400 text-sm font-medium">Schedule appointment slots with class teachers & principal</p>
              </div>

              <button onClick={() => setShowPTMModal(true)} className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-slate-900 transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2">
                <Calendar size={16} /> Request PTM Slot
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myPTMs.map(ptm => (
                <div key={ptm.id} className="bg-white p-8 rounded-[36px] border border-slate-100 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                      ptm.status === 'Confirmed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                    }`}>
                      Slot Status: {ptm.status}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{ptm.requestedDate} @ {ptm.requestedTime}</span>
                  </div>

                  <div>
                    <h4 className="text-lg font-black text-slate-900">Meeting with: {ptm.teacherName}</h4>
                    <p className="text-xs text-slate-500 font-medium mt-1">Topic: {ptm.topic}</p>
                  </div>
                </div>
              ))}

              {myPTMs.length === 0 && (
                <div className="col-span-full py-20 text-center bg-white rounded-[40px] border-2 border-dashed border-slate-100">
                  <Calendar size={48} className="mx-auto text-slate-300 mb-4" />
                  <h4 className="text-xl font-black text-slate-900">No PTM Appointments Scheduled</h4>
                  <p className="text-slate-400 text-xs font-bold mt-1">Request a meeting slot to discuss your child's progress.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 8: REPORTS & COMPLAINTS */}
        {activeTab === 'reports' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Complaints &amp; Reports</h3>

              <button onClick={() => setShowComplaintModal(true)} className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-rose-500/20 flex items-center gap-2 cursor-pointer">
                <AlertCircle size={16} /> File New Complaint
              </button>
            </div>

            {/* Teacher Complaints About Child (Parent Only — Hidden from Tutors) */}
            {teacherChildComplaints.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-display text-lg font-extrabold text-rose-700 flex items-center gap-2">
                  <AlertCircle size={18} />
                  Teacher Complaints About Your Child ({teacherChildComplaints.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {teacherChildComplaints.map(item => (
                    <div key={`tc-${item.id}`} className="surface-elevated border-rose-200 p-6 rounded-[28px] space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-3 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-[10px] font-extrabold uppercase">
                          🔒 Parent Only · {item.studentName || studentName}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {item.date ? new Date(item.date).toLocaleDateString() : ''}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-800 leading-relaxed">{item.description}</p>
                      {item.voiceNote && (
                        <VoicePlayer
                          audioUrl={item.voiceNote}
                          speaker={item.teacher || 'Teacher'}
                          title="Teacher's Voice Note"
                        />
                      )}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
                        <span>Teacher: {item.teacher || 'Teacher'}</span>
                        <span className="text-indigo-600">{item.subject || ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5">
              {myComplaints.map(c => (
                <div key={c.id} className="surface-elevated p-6 rounded-[28px] flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-display text-lg font-extrabold text-slate-900">Report regarding: {c.teacherName}</h4>
                      <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase ${
                        String(c.status || 'Pending').toLowerCase() === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {c.status || 'Pending'}
                      </span>
                    </div>
                    <p className="text-slate-600 text-sm font-medium mt-1">&quot;{c.message}&quot;</p>
                  </div>
                  <span className="text-xs font-extrabold text-slate-400 shrink-0">{formatDisplayDate(c.date)}</span>
                </div>
              ))}
              {myComplaints.length === 0 && teacherChildComplaints.length === 0 && (
                <div className="py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-slate-200">
                  <AlertCircle size={40} className="mx-auto text-slate-300 mb-3" />
                  <h4 className="font-display text-lg font-extrabold text-slate-800">No Complaints Recorded</h4>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 9: PROFILE */}
        {activeTab === 'profile' && (
          <div className="max-w-4xl mx-auto py-6">
            <div className="bg-white rounded-[40px] shadow-sm border border-slate-100 p-10 space-y-8">
              <h3 className="text-3xl font-black text-slate-900 tracking-tight uppercase">Parent Profile & Security</h3>
              <form onSubmit={handleProfileUpdate} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 ml-2">Full Legal Name</label>
                    <input type="text" required className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold" value={parentForm.pname} onChange={e => setParentForm({ ...parentForm, pname: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 ml-2">Email Address</label>
                    <input type="email" required className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold" value={parentForm.email} onChange={e => setParentForm({ ...parentForm, email: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 ml-2">Contact Phone Number</label>
                  <input type="text" className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold" value={parentForm.phoneno} onChange={e => setParentForm({ ...parentForm, phoneno: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 ml-2">New Password (Optional — leave blank to keep current)</label>
                  <input type="password" placeholder="Min 8 chars: letter + digit + special char" className="w-full px-6 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold" value={parentForm.password} onChange={e => setParentForm({ ...parentForm, password: e.target.value })} />
                  <p className="text-[11px] font-semibold text-slate-400 ml-2">{PASSWORD_RULE_HINT}</p>
                </div>
                <button type="submit" className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all">Save Changes</button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 10: HOME TUTOR — Clean Simple English View */}
        {activeTab === 'tutor' && (() => {
          const pid = parentDetails?.pid || parentDetails?.id;
          const assignedTutors = (data?.tutors || []).filter(t => {
            if (String(t.parentId) !== String(pid)) return false;
            const st = String(t.status || t.Status || '').trim().toLowerCase();
            return st !== 'suspended' && st !== 'rejected';
          });

          return (
            <div className="space-y-10">
              {/* My Assigned Tutors (shown cleanly when parent has selected a tutor) */}
              {assignedTutors.length > 0 && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
                      My Assigned Tutors
                    </h3>
                    <span className="px-3.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl font-bold text-xs">
                      {assignedTutors.length} Active
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {assignedTutors.map(tutor => {
                      const assignedKids = getAssignedStudentsForTutor(tutor);
                      const subjectTags = String(tutor.subject || 'All Subjects')
                        .split(',')
                        .map(s => s.trim())
                        .filter(Boolean);

                      return (
                        <div key={tutor.id} className="bg-white rounded-[28px] border border-emerald-200/90 shadow-xs hover:shadow-md transition-all p-6 flex flex-col justify-between gap-5">
                          <div className="space-y-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-display font-extrabold text-lg flex items-center justify-center shadow-sm shrink-0">
                                  {(tutor.name || 'T')[0].toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-display font-extrabold text-slate-900 text-base truncate capitalize">{tutor.name}</h4>
                                  <p className="text-xs font-bold text-emerald-700 mt-0.5">{tutor.fees || 'Negotiable'}</p>
                                </div>
                              </div>
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-extrabold uppercase shrink-0">
                                Assigned
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {subjectTags.map((sub, i) => (
                                <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-50/70 text-emerald-800 border border-emerald-200/70 text-[11px] font-bold">
                                  {sub}
                                </span>
                              ))}
                            </div>

                            <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-100 space-y-2 text-xs">
                              {tutor.targetClasses && (
                                <div className="flex items-center justify-between gap-3">
                                  <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold"><GraduationCap size={13} className="text-sky-600" /> Classes</span>
                                  <span className="font-bold text-slate-800 text-right">{tutor.targetClasses}</span>
                                </div>
                              )}
                              {tutor.location && (
                                <div className="flex items-center justify-between gap-3">
                                  <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold"><MapPin size={13} className="text-indigo-500" /> Location</span>
                                  <span className="font-bold text-slate-800 text-right capitalize">{tutor.location}</span>
                                </div>
                              )}
                              {tutor.availableSlots && (
                                <div className="flex items-center justify-between gap-3">
                                  <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold"><Clock size={13} className="text-amber-500" /> Timings</span>
                                  <span className="font-bold text-slate-800 text-right">{tutor.availableSlots}</span>
                                </div>
                              )}
                            </div>

                            <div className="p-3 bg-emerald-50/70 rounded-2xl border border-emerald-100 space-y-1.5">
                              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                                Assigned Students
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {assignedKids.length > 0 ? assignedKids.map(k => (
                                  <span key={k.sid || k.id} className="px-2.5 py-1 bg-white border border-emerald-200 rounded-lg text-[11px] font-bold text-emerald-800">
                                    {k.sname || k.name}{getChildClassLabel(k) ? ` (${getChildClassLabel(k)})` : ''}
                                  </span>
                                )) : (
                                  <span className="px-2.5 py-1 bg-white border border-emerald-200 rounded-lg text-[11px] font-bold text-emerald-800">
                                    {studentName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex gap-2 pt-3 border-t border-slate-100">
                            {myChildren.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleSelectTutor(tutor)}
                                className="flex-1 py-2.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 rounded-xl font-bold text-xs transition-all cursor-pointer"
                              >
                                Edit Students
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleUnassignTutor(tutor.id, tutor.name)}
                              className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 rounded-xl font-bold text-xs transition-all cursor-pointer"
                            >
                              Unassign
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Approved Tutor Pool */}
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
                      Home Tutor Pool
                    </h3>
                    {myChildren.length > 0 && (
                      <p className="text-xs font-semibold text-slate-500 mt-0.5">
                        {showAllChildrenDiaries && myChildren.length > 1
                          ? `Showing tutors available for your children's classes (${myChildren.map(c => getChildClassLabel(c)).filter(Boolean).join(', ')})`
                          : `Showing tutors available for ${studentName} (${currentChildClass})`}
                      </p>
                    )}
                  </div>
                  <span className="px-3.5 py-1.5 bg-sky-50 text-sky-700 border border-sky-200 rounded-xl font-bold text-xs">
                    {tutorPool.length} Available
                  </span>
                </div>

                {tutorPool.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {tutorPool.map(tutor => {
                      const eligibleKids = getEligibleChildrenForTutor(tutor);
                      const subjectTags = String(tutor.subject || 'All Subjects')
                        .split(',')
                        .map(s => s.trim())
                        .filter(Boolean);

                      return (
                        <div
                          key={tutor.id}
                          className="bg-white rounded-[28px] border border-slate-200/80 shadow-xs hover:shadow-lg hover:border-sky-200 transition-all duration-300 p-6 flex flex-col justify-between gap-5"
                        >
                          <div className="space-y-4">
                            {/* Header */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-display font-extrabold text-lg flex items-center justify-center shadow-sm shrink-0">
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
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-extrabold uppercase shrink-0">
                                Approved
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
                              {myChildren.length > 1 && eligibleKids.length > 0 && eligibleKids.length < myChildren.length && (
                                <div className="flex items-center justify-between gap-3">
                                  <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold">
                                    <User size={13} className="text-emerald-600" /> Eligible For
                                  </span>
                                  <span className="font-bold text-emerald-700 text-right">
                                    {eligibleKids.map(k => `${k.sname || k.name} (${getChildClassLabel(k)})`).join(', ')}
                                  </span>
                                </div>
                              )}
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

                          {/* Action Buttons */}
                          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => openInquiryModal(tutor)}
                              className="w-full py-2.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <MessageSquare size={14} /> Message Tutor
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectTutor(tutor)}
                              className="w-full py-2.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 hover:border-emerald-600 rounded-xl font-bold text-xs transition-all cursor-pointer"
                            >
                              {eligibleKids.length > 1
                                ? `Assign to Children (${eligibleKids.length})`
                                : `Assign to ${eligibleKids[0]?.sname || eligibleKids[0]?.name || studentName}`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-16 text-center bg-white rounded-[28px] border-2 border-dashed border-slate-200 space-y-2">
                    <GraduationCap size={36} className="mx-auto text-slate-300" />
                    <h4 className="font-display text-lg font-extrabold text-slate-800">No Tutors Available</h4>
                    <p className="text-xs font-semibold text-slate-500">
                      No approved tutors are currently listed for {showAllChildrenDiaries && myChildren.length > 1 ? "your children's classes" : currentChildClass}.
                    </p>
                  </div>
                )}
              </div>

              {/* My Inquiries (shown cleanly only when inquiries exist) */}
              {myTutorInquiries.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-display text-xl font-extrabold text-slate-900 tracking-tight">
                    My Tutor Messages
                  </h3>
                  <div className="space-y-4">
                    {myTutorInquiries.map((inq) => (
                      <div key={inq.id} className="bg-white rounded-[24px] border border-slate-200/80 p-5 shadow-xs space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center">
                              {(inq.tutorName || 'T')[0].toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-bold text-slate-900 text-sm capitalize">{inq.tutorName}</h4>
                              <p className="text-xs text-slate-500 font-semibold">{inq.studentName || studentName} • {inq.date || 'Recent'}</p>
                            </div>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border ${
                            inq.status === 'Replied' || inq.reply
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {inq.status === 'Replied' || inq.reply ? <><CheckCircle size={13} /> Replied</> : <><Clock size={13} /> Pending</>}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Location</span>
                            <p className="font-semibold text-slate-800">{inq.locationQuery || 'Requested'}</p>
                          </div>
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Timings</span>
                            <p className="font-semibold text-slate-800">{inq.slotsQuery || 'Requested'}</p>
                          </div>
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <span className="text-[10px] font-bold uppercase text-slate-400 block mb-0.5">Monthly Fee</span>
                            <p className="font-bold text-emerald-700">{inq.feesOffer || 'Negotiable'}</p>
                          </div>
                        </div>

                        {inq.reply && (
                          <div className="p-4 bg-emerald-50/80 rounded-2xl border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <span className="text-[10px] font-bold uppercase text-emerald-700 block">Tutor Reply</span>
                              <p className="text-xs font-bold text-slate-900 mt-0.5">{inq.reply}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSelectTutor(inq.tutorId)}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                            >
                              Assign Tutor
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB: VOICE NOTES & MESSAGES TO TEACHERS */}
        {activeTab === 'voiceNotes' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
                <span className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <Mic size={21} />
                </span>
                Voice Notes
              </h3>

              <button
                type="button"
                onClick={() => handleOpenVoiceModal()}
                className="px-6 py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-500/20 flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                <Mic size={16} /> + Record Voice Note to Teacher
              </button>
            </div>

            {/* SECTION 1: VOICE NOTES SENT BY TEACHERS (FROM DIARIES / NOTES) */}
            {teacherVoiceDiaries.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Volume2 size={18} className="text-indigo-600" />
                    Voice Notes From Teachers ({teacherVoiceDiaries.length})
                  </h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {teacherVoiceDiaries.map(d => (
                    <div key={`tv-${d.id}`} className="surface-elevated p-6 rounded-[28px] space-y-4">
                      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-xl text-[10px] font-black uppercase tracking-wider">
                              From: {d.teacher || "Teacher"}
                            </span>
                            <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-200/70 rounded-xl text-[10px] font-black uppercase">
                              {d.studentName ? d.studentName : d.class}
                            </span>
                          </div>
                          <h5 className="text-sm font-black text-slate-800 mt-1.5">
                            {d.subject || "General"} · {d.type || "Note"}
                          </h5>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 shrink-0">
                          {d.date ? new Date(d.date).toLocaleDateString() : ""}
                        </span>
                      </div>

                      <VoicePlayer
                        audioUrl={d.voiceNote}
                        textFallback={d.description}
                        speaker={d.teacher || "Teacher"}
                        title="Teacher's Voice Note"
                      />

                      {d.description && d.description !== "Voice Note attached" && (
                        <p className="text-xs font-semibold text-slate-600 bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-100">
                          {d.description}
                        </p>
                      )}

                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleOpenVoiceModal(d.teacher, d.subject)}
                          className="px-4 py-2 bg-purple-50 hover:bg-purple-600 text-purple-700 hover:text-white border border-purple-200/80 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Mic size={13} /> Reply with Voice Note
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 2: VOICE NOTES SENT BY PARENT TO TEACHERS */}
            {myParentMessages.length === 0 && teacherVoiceDiaries.length === 0 ? (
              <div className="py-16 text-center bg-white rounded-[32px] border-2 border-dashed border-purple-200 p-8 space-y-4">
                <div className="w-16 h-16 bg-purple-50 text-purple-600 rounded-3xl flex items-center justify-center mx-auto">
                  <Mic size={30} />
                </div>
                <h4 className="font-display text-xl font-extrabold text-slate-900">No Voice Notes Yet</h4>
                <button
                  type="button"
                  onClick={() => handleOpenVoiceModal()}
                  className="px-6 py-3 bg-purple-600 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow-md hover:bg-purple-700 transition-all cursor-pointer"
                >
                  Record Voice Note
                </button>
              </div>
            ) : myParentMessages.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-display text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Mic size={18} className="text-purple-600" />
                  Your Voice Notes to Teachers ({myParentMessages.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {myParentMessages.map(msg => (
                    <div key={msg.id} className="surface-elevated p-6 rounded-[28px] space-y-4">
                      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <span className="px-3 py-1 bg-purple-50 text-purple-700 rounded-xl text-[10px] font-black uppercase tracking-wider">
                            To: {msg.teacherName || "Teacher"}
                          </span>
                          <h4 className="text-sm font-black text-slate-800 mt-1">
                            {msg.subject || "General"} {msg.studentName ? `· ${msg.studentName}` : ''}
                          </h4>
                          <span className="text-[10px] font-bold text-slate-400">
                            {msg.createdAt ? new Date(msg.createdAt).toLocaleString() : ""}
                          </span>
                        </div>
                        <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider shrink-0 ${
                          msg.replyText || msg.replyVoiceNote
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          {msg.replyText || msg.replyVoiceNote ? "Replied" : "Pending"}
                        </span>
                      </div>

                      {/* YOUR ORIGINAL VOICE MESSAGE */}
                      <div className="space-y-2">
                        {msg.voiceNote ? (
                          <VoicePlayer
                            audioUrl={msg.voiceNote}
                            textFallback={msg.messageText}
                            speaker="You (Parent)"
                            title="Your Voice Note"
                          />
                        ) : null}
                        {msg.messageText && msg.messageText !== "Voice note sent by parent" && (
                          <p className="text-xs font-bold text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                            {msg.messageText}
                          </p>
                        )}
                      </div>

                      {/* TEACHER'S REPLY */}
                      {(msg.replyText || msg.replyVoiceNote) && (
                        <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl space-y-2">
                          <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider flex items-center gap-1.5">
                            <CheckCircle size={13} className="text-emerald-600" /> Teacher's Reply
                          </span>
                          {msg.replyVoiceNote && (
                            <VoicePlayer
                              audioUrl={msg.replyVoiceNote}
                              textFallback={msg.replyText}
                              speaker={msg.teacherName || "Teacher"}
                              title="Teacher's Voice Reply"
                            />
                          )}
                          {msg.replyText && (
                            <p className="text-xs font-bold text-slate-700 bg-white/80 p-3 rounded-xl border border-emerald-100">
                              {msg.replyText}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleOpenVoiceModal(msg.teacherName, msg.subject)}
                          className="px-4 py-2 bg-purple-50 hover:bg-purple-600 text-purple-700 hover:text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Mic size={13} /> Send Follow-up
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      </main>

      {/* MODALS */}

      {/* REVIEW TEACHER MODAL */}
      {showReviewModal && (
        <Modal title="Teacher Review & Homework Feedback" onClose={() => setShowReviewModal(false)}>
          <form onSubmit={handleReviewSubmit} className="space-y-6 p-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Select Teacher</label>
              <select required className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={reviewForm.teacherName} onChange={e => setReviewForm({ ...reviewForm, teacherName: e.target.value })}>
                <option value="">Choose Faculty Member...</option>
                {(data?.teachers || []).map(t => (
                  <option key={t.id || t.tid} value={t.name || t.tname}>{t.name || t.tname} ({t.subject})</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Rating (1 to 5 Stars)</label>
              <select className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={reviewForm.rating} onChange={e => setReviewForm({ ...reviewForm, rating: e.target.value })}>
                <option value="5">⭐⭐⭐⭐⭐ 5 - Excellent Support</option>
                <option value="4">⭐⭐⭐⭐ 4 - Good Guidance</option>
                <option value="3">⭐⭐⭐ 3 - Average</option>
                <option value="2">⭐⭐ 2 - Needs Improvement</option>
                <option value="1">⭐ 1 - Unsatisfactory</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Comments regarding daily homework & teaching</label>
              <textarea required rows="4" className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" placeholder="Provide feedback..." value={reviewForm.comment} onChange={e => setReviewForm({ ...reviewForm, comment: e.target.value })} />
            </div>

            <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-900 transition-all">Submit Review</button>
          </form>
        </Modal>
      )}

      {/* LEAVE APPLICATION MODAL */}
      {showLeaveModal && (
        <Modal title="Submit Student Leave Application" onClose={() => setShowLeaveModal(false)}>
          <form onSubmit={handleLeaveSubmit} className="space-y-6 p-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">From Date</label>
                <input type="date" required className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={leaveForm.fromDate} onChange={e => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">To Date</label>
                <input type="date" className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={leaveForm.toDate} onChange={e => setLeaveForm({ ...leaveForm, toDate: e.target.value })} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Leave Type</label>
              <select className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={leaveForm.type} onChange={e => setLeaveForm({ ...leaveForm, type: e.target.value })}>
                <option value="Medical Leave">Medical Leave (Sickness / Doctor)</option>
                <option value="Casual Leave">Casual Leave (Family Emergency)</option>
                <option value="Urgent Personal Work">Urgent Personal Work</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Reason for Absence</label>
              <textarea required rows="4" className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" placeholder="Explain reason in detail..." value={leaveForm.reason} onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
            </div>

            <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-900 transition-all">Submit Leave Application</button>
          </form>
        </Modal>
      )}

      {/* NURSERY PHOTO MODAL */}
      {showNurseryPhotoModal && (
        <Modal title="Upload Family Event Photo (Nursery Chart)" onClose={() => setShowNurseryPhotoModal(false)}>
          <form onSubmit={handleNurseryPhotoSubmit} className="space-y-6 p-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Event Caption / Title</label>
              <input type="text" required placeholder="e.g. Birthday Celebration, Family Trip..." className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={nurseryPhotoForm.caption} onChange={e => setNurseryPhotoForm({ ...nurseryPhotoForm, caption: e.target.value })} />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Photo URL (Optional)</label>
              <input type="text" placeholder="https://example.com/photo.jpg" className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={nurseryPhotoForm.photoUrl} onChange={e => setNurseryPhotoForm({ ...nurseryPhotoForm, photoUrl: e.target.value })} />
            </div>

            <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-900 transition-all">Upload for Class Chart</button>
          </form>
        </Modal>
      )}

      {/* PTM MODAL */}
      {showPTMModal && (
        <Modal title="Schedule Parent-Teacher Meeting (PTM)" onClose={() => setShowPTMModal(false)}>
          <form onSubmit={handlePTMSubmit} className="space-y-6 p-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Faculty Member</label>
              <select required className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={ptmForm.teacherName} onChange={e => setPtmForm({ ...ptmForm, teacherName: e.target.value })}>
                <option value="">Select Teacher...</option>
                {(data?.teachers || []).map(t => (
                  <option key={t.id || t.tid} value={t.name || t.tname}>{t.name || t.tname} ({t.subject})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Preferred Date</label>
                <input type="date" required className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={ptmForm.requestedDate} onChange={e => setPtmForm({ ...ptmForm, requestedDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500">Preferred Time</label>
                <input type="text" placeholder="e.g. 11:30 AM" className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={ptmForm.requestedTime} onChange={e => setPtmForm({ ...ptmForm, requestedTime: e.target.value })} />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Discussion Topic</label>
              <textarea rows="3" className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" placeholder="Main points to discuss..." value={ptmForm.topic} onChange={e => setPtmForm({ ...ptmForm, topic: e.target.value })} />
            </div>

            <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-900 transition-all">Request Meeting Slot</button>
          </form>
        </Modal>
      )}

      {/* COMPLAINT MODAL */}
      {showComplaintModal && (
        <Modal title="Incident Registry" onClose={() => setShowComplaintModal(false)}>
          <form onSubmit={handleComplaintSubmit} className="space-y-6 p-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Target Teacher</label>
              <select required className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm" value={complaintForm.teacherName} onChange={e => setComplaintForm({ ...complaintForm, teacherName: e.target.value })}>
                <option value="">Select Faculty Member...</option>
                {(data?.teachers || []).map(t => (
                  <option key={t.id || t.tid} value={t.name || t.tname}>{t.name || t.tname}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500">Complaint Details</label>
              <textarea required rows="5" className="w-full px-5 py-4 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-sm resize-none" placeholder="Describe the issue..." value={complaintForm.message} onChange={e => setComplaintForm({ ...complaintForm, message: e.target.value })} />
            </div>

            <button type="submit" className="w-full py-4 bg-red-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-900 transition-all">Submit Complaint to Principal</button>
          </form>
        </Modal>
      )}

      {/* TUTOR MESSAGE MODAL */}
      {showInquiryModal && selectedTutorForInquiry && (
        <Modal
          title={`Message ${selectedTutorForInquiry.name}`}
          onClose={() => { setShowInquiryModal(false); setSelectedTutorForInquiry(null); }}
        >
          <form onSubmit={handleInquirySubmit} className="space-y-4 p-2">
            {/* Clean Tutor Header */}
            <div className="p-4 bg-sky-50/70 rounded-2xl border border-sky-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h4 className="font-extrabold text-slate-900 text-sm capitalize truncate">{selectedTutorForInquiry.name}</h4>
                <p className="text-xs text-indigo-700 font-bold mt-0.5 truncate">{selectedTutorForInquiry.subject || 'All Subjects'}</p>
              </div>
              <span className="px-3 py-1 bg-white text-emerald-700 rounded-xl text-[10px] font-extrabold uppercase border border-emerald-200 shrink-0">
                Approved
              </span>
            </div>

            {(() => {
              const inquiryEligibleChildren = getEligibleChildrenForTutor(selectedTutorForInquiry);
              const kidsToShow = inquiryEligibleChildren.length > 0 ? inquiryEligibleChildren : myChildren;
              if (kidsToShow.length <= 1) return null;
              return (
              <div className="p-3.5 bg-indigo-50/60 border border-indigo-200/80 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-indigo-950 uppercase tracking-wider">
                    Select Children
                  </span>
                  <button
                    type="button"
                    onClick={() => setInquiryChildIds(kidsToShow.map(c => String(c.sid || c.id)))}
                    className="text-[10px] font-extrabold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Select All ({kidsToShow.length})
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {kidsToShow.map(child => {
                    const cSid = String(child.sid || child.id);
                    const checked = inquiryChildIds.includes(cSid);
                    return (
                      <button
                        key={cSid}
                        type="button"
                        onClick={() => setInquiryChildIds(prev => prev.includes(cSid) ? prev.filter(id => id !== cSid) : [...prev, cSid])}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white text-slate-700 border-indigo-200 hover:bg-indigo-50'
                        }`}
                      >
                        {child.sname || child.name} ({getChildClassLabel(child)})
                      </button>
                    );
                  })}
                </div>
              </div>
              );
            })()}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <MapPin size={13} className="text-sky-500" />
                Location
              </label>
              <input
                type="text"
                required
                placeholder="Enter your area"
                className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:bg-white focus:border-sky-500 font-semibold text-xs text-slate-900"
                value={inquiryForm.locationQuery}
                onChange={e => setInquiryForm({ ...inquiryForm, locationQuery: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <Clock size={13} className="text-indigo-500" />
                Preferred Time
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 5:00 PM - 7:00 PM"
                className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:bg-white focus:border-sky-500 font-semibold text-xs text-slate-900"
                value={inquiryForm.slotsQuery}
                onChange={e => setInquiryForm({ ...inquiryForm, slotsQuery: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <DollarSign size={13} className="text-emerald-500" />
                Monthly Fee
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Rs. 10,000 / month"
                className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:bg-white focus:border-sky-500 font-semibold text-xs text-slate-900"
                value={inquiryForm.feesOffer}
                onChange={e => setInquiryForm({ ...inquiryForm, feesOffer: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <MessageSquare size={13} className="text-purple-500" />
                Message
              </label>
              <textarea
                rows="3"
                placeholder="Write your message..."
                className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none focus:bg-white focus:border-sky-500 font-semibold text-xs text-slate-900 resize-none"
                value={inquiryForm.message}
                onChange={e => setInquiryForm({ ...inquiryForm, message: e.target.value })}
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
              >
                Send Message
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MULTI-CHILD TUTOR ASSIGNMENT MODAL (Choose 1 child, both children, or all eligible children) */}
      {tutorToAssign && (() => {
        const assignableChildren = getEligibleChildrenForTutor(tutorToAssign);
        return (
        <Modal
          title={`Assign Tutor: ${tutorToAssign.name}`}
          onClose={() => { setTutorToAssign(null); setAssignChildIds([]); }}
        >
          <div className="space-y-5 p-2">
            <div className="p-4 bg-gradient-to-r from-emerald-50 to-sky-50 border border-emerald-200/80 rounded-2xl flex items-center justify-between gap-3">
              <div>
                <h4 className="font-black text-slate-900 text-sm">{tutorToAssign.name}</h4>
                <p className="text-xs font-bold text-emerald-700 mt-0.5">📚 {tutorToAssign.subject || 'All Subjects'}</p>
                {tutorToAssign.fees && (
                  <p className="text-[11px] font-bold text-slate-500 mt-0.5">💰 {tutorToAssign.fees} {tutorToAssign.availableSlots ? `· ⏰ ${tutorToAssign.availableSlots}` : ''}</p>
                )}
              </div>
              <span className="px-3 py-1 bg-white border border-emerald-200 rounded-xl text-[10px] font-black text-emerald-700 uppercase">
                {assignChildIds.length} Selected
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Which Child(ren) Will This Tutor Teach?
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAssignChildIds(assignableChildren.map(c => String(c.sid || c.id)))}
                    className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase cursor-pointer hover:bg-indigo-700"
                  >
                    Select All ({assignableChildren.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignChildIds([])}
                    className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-bold uppercase cursor-pointer hover:bg-slate-200"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {assignableChildren.map(child => {
                  const cSid = String(child.sid || child.id);
                  const isChecked = assignChildIds.includes(cSid);
                  const clsLabel = getChildClassLabel(child);
                  return (
                    <div
                      key={cSid}
                      onClick={() => setAssignChildIds(prev => prev.includes(cSid) ? prev.filter(id => id !== cSid) : [...prev, cSid])}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                        isChecked
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-950 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ${
                          isChecked ? 'bg-emerald-600 border-emerald-600' : 'bg-white border-slate-300'
                        }`}>
                          {isChecked && (
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs text-white ${
                          isChecked ? 'bg-emerald-600' : 'bg-slate-400'
                        }`}>
                          {(child.sname || child.name || 'S')[0]}
                        </div>
                        <div>
                          <span className="text-sm font-black block">{child.sname || child.name}</span>
                          <span className="text-[11px] font-bold text-slate-500">
                            {clsLabel || 'Enrolled'} · ID #{cSid}
                          </span>
                        </div>
                      </div>
                      <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg ${
                        isChecked ? 'bg-emerald-600 text-white' : 'bg-white text-slate-400 border border-slate-200'
                      }`}>
                        {isChecked ? 'Selected ✓' : 'Tap to Select'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={isAssigningTutor || assignChildIds.length === 0}
              onClick={() => assignTutorToSelectedChildren(tutorToAssign.id, assignChildIds)}
              className="w-full py-4 bg-emerald-600 hover:bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAssigningTutor
                ? '⏳ Assigning Tutor...'
                : assignChildIds.length === 0
                ? '⚠️ Please Select at Least 1 Child'
                : assignChildIds.length === assignableChildren.length
                ? `✔ Confirm: Assign to All ${assignChildIds.length} Eligible Children`
                : `✔ Confirm: Assign to ${assignChildIds.length} Selected Child(ren)`}
            </button>
          </div>
        </Modal>
        );
      })()}

      {/* PARENT VOICE NOTE TO TEACHER MODAL */}
      {showVoiceModal && (
        <Modal
          title="Send Voice Note to Teacher"
          onClose={() => {
            setShowVoiceModal(false);
            setParentVoiceAudio(null);
            setParentTextMessage('');
          }}
        >
          <form onSubmit={handleSendVoiceMessage} className="space-y-5 p-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Target Teacher</label>
                <select
                  required
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-xs text-slate-800 focus:bg-white focus:border-purple-500"
                  value={voiceTeacher}
                  onChange={e => setVoiceTeacher(e.target.value)}
                >
                  <option value="">Select Teacher...</option>
                  {(data?.teachers || []).map(t => {
                    const tFullName = t.tname || t.name || '';
                    return (
                      <option key={t.id || t.tid} value={tFullName}>
                        {tFullName}{t.subject ? ` (${t.subject})` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Subject / Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Mathematics"
                  className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-xs text-slate-800 focus:bg-white focus:border-purple-500"
                  value={voiceSubject}
                  onChange={e => setVoiceSubject(e.target.value)}
                />
              </div>
            </div>

            {/* VOICE RECORDER COMPONENT */}
            <VoiceRecorder
              label="Voice Note"
              onAudioReady={(b64) => setParentVoiceAudio(b64)}
              onAudioClear={() => setParentVoiceAudio(null)}
              existingAudio={parentVoiceAudio}
            />

            {/* OPTIONAL TEXT MESSAGE */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600">Text Note (Optional)</label>
              <textarea
                rows="2"
                placeholder="Write optional note..."
                className="w-full px-4 py-3 bg-slate-50 rounded-2xl border border-slate-200 outline-none font-bold text-xs resize-none focus:bg-white focus:border-purple-500"
                value={parentTextMessage}
                onChange={e => setParentTextMessage(e.target.value)}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={isSendingVoice}
                className="flex-1 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send size={15} />
                {isSendingVoice ? "Sending..." : "Send Voice Note"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowVoiceModal(false);
                  setParentVoiceAudio(null);
                  setParentTextMessage('');
                }}
                className="px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}

      <Footer />

    </div>
  );
};

export default ParentDashboard;