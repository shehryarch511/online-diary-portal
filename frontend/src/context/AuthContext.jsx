import React, { createContext, useState, useEffect } from "react";
import { INITIAL_DATA } from "../utils/mockData";

export const AuthContext = createContext();

const API_URL = "http://localhost:5294/api"; // Change this to your backend URL
const AUTH_STORAGE_KEY = "diaryportal_auth_user_v1";

const loadStoredUser = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.role && parsed.details) {
      return parsed;
    }
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch (e) {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {}
  }
  return null;
};

const saveStoredUser = (nextUser) => {
  try {
    if (nextUser && nextUser.role && nextUser.details) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch (e) {
    console.warn("Could not persist user session", e);
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(() => loadStoredUser());
  const [data, setData] = useState(INITIAL_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const setUser = (updater) => {
    setUserState((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveStoredUser(next);
      return next;
    });
  };

  const fetchDashboardData = async () => {
    try {
      const [
        diaryRes, studentRes, classRes, teacherRes, complaintRes, subjectRes, parentRes, teachesRes,
        financeRes, reviewRes, leaveRes, nurseryRes, resultRes, noticeRes, ptmRes, tutorRes, inqRes, parentMsgRes
      ] = await Promise.all([
        fetch(`${API_URL}/Diary`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Student`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Class`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Teacher`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Complaint`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Subject`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Parent`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Teaches`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/FinanceNotice`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/TeacherReview`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/LeaveApplication`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/NurseryPhoto`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/ExamResult`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/SchoolNotice`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/PtmAppointment`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Tutor`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/Tutor/inquiries`).catch(() => ({ ok: false })),
        fetch(`${API_URL}/ParentMessage`).catch(() => ({ ok: false }))
      ]);

      const diaries = diaryRes?.ok ? await diaryRes.json() : [];
      const students = studentRes?.ok ? await studentRes.json() : [];
      const classes = classRes?.ok ? await classRes.json() : [];
      const teachers = teacherRes?.ok ? await teacherRes.json() : [];
      const complaints = complaintRes?.ok ? await complaintRes.json() : [];
      const subjects = subjectRes?.ok ? await subjectRes.json() : [];
      const parents = parentRes?.ok ? await parentRes.json() : [];
      const teaches = teachesRes?.ok ? await teachesRes.json() : [];
      const financeNotices = financeRes?.ok ? await financeRes.json() : [];
      const teacherReviews = reviewRes?.ok ? await reviewRes.json() : [];
      const leaveApplications = leaveRes?.ok ? await leaveRes.json() : [];
      const nurseryPhotos = nurseryRes?.ok ? await nurseryRes.json() : [];
      const examResults = resultRes?.ok ? await resultRes.json() : [];
      const schoolNotices = noticeRes?.ok ? await noticeRes.json() : [];
      const ptmAppointments = ptmRes?.ok ? await ptmRes.json() : [];
      const tutors = tutorRes?.ok ? await tutorRes.json() : [];
      const inqs = (inqRes && inqRes.ok) ? await inqRes.json() : [];
      const parentMessages = (parentMsgRes && parentMsgRes.ok) ? await parentMsgRes.json() : [];

      setData(prev => ({
        ...prev,
        diaries: diaryRes?.ok ? diaries : prev.diaries,
        students: studentRes?.ok ? students : prev.students,
        classes: classRes?.ok ? classes : prev.classes,
        teachers: teacherRes?.ok ? teachers : prev.teachers,
        complaints: complaintRes?.ok ? complaints : prev.complaints,
        subjects: subjectRes?.ok ? subjects : prev.subjects,
        parents: parentRes?.ok ? parents : prev.parents,
        teaches: teachesRes?.ok ? teaches : prev.teaches,
        financeNotices: financeRes?.ok ? financeNotices : prev.financeNotices,
        teacherReviews: reviewRes?.ok ? teacherReviews : prev.teacherReviews,
        leaveApplications: leaveRes?.ok ? leaveApplications : prev.leaveApplications,
        nurseryPhotos: nurseryRes?.ok ? nurseryPhotos : prev.nurseryPhotos,
        examResults: resultRes?.ok ? examResults : prev.examResults,
        schoolNotices: noticeRes?.ok ? schoolNotices : prev.schoolNotices,
        ptmAppointments: ptmRes?.ok ? ptmAppointments : prev.ptmAppointments,
        tutors: tutorRes?.ok ? tutors : prev.tutors,
        tutorInquiries: inqRes?.ok ? inqs : (prev.tutorInquiries || []),
        parentMessages: parentMsgRes?.ok ? parentMessages : (prev.parentMessages || []),
      }));

      // Keep persisted user.details synchronized with live DB records across reloads/edits
      setUser((prevUser) => {
        if (!prevUser || !prevUser.role || !prevUser.details) return prevUser;
        const d = prevUser.details;
        const lowerEmail = String(d.email || prevUser.username || "").toLowerCase().trim();
        let matched = null;
        let sourceOk = false;

        if (prevUser.role === "teacher" && teacherRes?.ok) {
          sourceOk = true;
          const tId = d.tid ?? d.id;
          matched = teachers.find(
            (t) =>
              (tId != null && String(t.tid ?? t.id) === String(tId)) ||
              (lowerEmail && String(t.email || "").toLowerCase().trim() === lowerEmail)
          );
        } else if (prevUser.role === "parent" && parentRes?.ok) {
          sourceOk = true;
          const pId = d.pid ?? d.id;
          matched = parents.find(
            (p) =>
              (pId != null && String(p.pid ?? p.id) === String(pId)) ||
              (lowerEmail && String(p.email || "").toLowerCase().trim() === lowerEmail)
          );
        } else if (prevUser.role === "student" && studentRes?.ok) {
          sourceOk = true;
          const sId = d.sid ?? d.id;
          matched = students.find(
            (s) =>
              (sId != null && String(s.sid ?? s.id) === String(sId)) ||
              (lowerEmail && String(s.email || "").toLowerCase().trim() === lowerEmail)
          );
        } else if (prevUser.role === "tutor" && tutorRes?.ok) {
          sourceOk = true;
          const id = d.id ?? d.Id;
          matched = tutors.find(
            (t) =>
              (id != null && String(t.id ?? t.Id) === String(id)) ||
              (lowerEmail && String(t.email || "").toLowerCase().trim() === lowerEmail)
          );
        }

        if (sourceOk && !matched) {
          // Account was deleted from DB -> clear stale session so user redirects to Login
          return null;
        }
        if (matched) {
          const mergedDetails = { ...d, ...matched };
          if (JSON.stringify(mergedDetails) !== JSON.stringify(d)) {
            return { ...prevUser, details: mergedDetails };
          }
        }
        return prevUser;
      });
    } catch (err) {
      console.error("Error fetching data", err);
    }
  };

  const userSessionKey = user?.role
    ? `${user.role}:${user.details?.tid ?? user.details?.pid ?? user.details?.sid ?? user.details?.id ?? user.username ?? ""}`
    : null;

  useEffect(() => {
    if (!userSessionKey) return;
    fetchDashboardData();

    // Gentle live background sync so voice notes & diaries appear across Teacher/Parent tabs without F5
    const intervalId = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        fetchDashboardData();
      }
    }, 8000);

    const handleFocus = () => fetchDashboardData();
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [userSessionKey]);

  const login = async (credentials) => {
    const { username, password, role } = credentials;
    setLoading(true);
    setError(null);
    
    try {
      // Ensure we have a valid role before hitting the API
      const validRoles = ["teacher", "student", "principal", "parent", "tutor"];
      if (!validRoles.includes(role)) {
        return { success: false, message: `Role '${role}' is not supported.` };
      }

      const response = await fetch(`${API_URL}/Auth/${role}-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailOrName: username, password: password })
      });

      if (!response.ok) {
        const rawText = await response.text();
        let parsedErr = null;
        try {
          parsedErr = rawText ? JSON.parse(rawText) : null;
        } catch {
          parsedErr = null;
        }
        const serverMessage =
          parsedErr?.message ||
          parsedErr?.title ||
          (rawText && rawText.trim() && rawText.trim() !== "Invalid Login" ? rawText.trim() : null);
        const suggestedRole = parsedErr?.suggestedRole || null;

        // Special fallback for TUTOR: check locally-saved tutors only if DB has no role-mismatch or suspension block
        if (role === "tutor" && !suggestedRole && !parsedErr?.suspended) {
          const localTutors = data?.tutors || [];
          const found = localTutors.find(
            t => t.email?.toLowerCase() === username?.toLowerCase() && t.password === password
          );
          if (found) {
            if (String(found.status || "").trim().toLowerCase() === "suspended") {
              const msg = "Your tutor account has been suspended by the Principal. Please contact the school administration.";
              setError(msg);
              return { success: false, message: msg };
            }
            setUser({ username, role, details: found });
            return { success: true };
          }
        }

        if (response.status === 500) {
          const msg = "Server Error: Cannot connect to the database. Is the SQL Server running?";
          setError(msg);
          return { success: false, message: msg };
        }

        const finalMsg =
          serverMessage ||
          `Invalid ${role} credentials or account not found. Please check your email/phone and password.`;
        setError(finalMsg);
        return { success: false, message: finalMsg, suggestedRole };
      }

      const details = await response.json();
      setUser({ username, role, details });
      return { success: true };
    } catch (err) {
      // Network error fallback for TUTOR only
      if (role === "tutor") {
        const localTutors = data?.tutors || [];
        const found = localTutors.find(
          t => t.email?.toLowerCase() === username?.toLowerCase() && t.password === password
        );
        if (found) {
          if (String(found.status || "").trim().toLowerCase() === "suspended") {
            const msg = "Your tutor account has been suspended by the Principal. Please contact the school administration.";
            setError(msg);
            return { success: false, message: msg };
          }
          setUser({ username, role, details: found });
          return { success: true };
        }
      }
      const msg = err.message === "Failed to fetch"
        ? "Cannot connect to backend server. Please make sure the API server is running."
        : err.message;
      setError(msg);
      return { success: false, message: msg };
    } finally {
      setLoading(false);
    }
  };


  const signup = async (newUser) => {
    const { name, email, password, phone, role } = newUser;
    setLoading(true);
    setError(null);
    
    try {
      const validRoles = ["teacher", "student", "principal", "parent", "tutor"];
      if (!validRoles.includes(role)) {
         return { success: false, message: `Signup for role '${role}' is not supported.` };
      }

      if (role === "tutor") {
        const tutorPayload = {
          name,
          email,
          password,
          phoneno: phone || newUser.phone || newUser.phoneno || "",
          subject: newUser.subject || "All Subjects",
          status: "Pending", // Tutor signs up themselves -> Pending for Principal approval
          location: newUser.location || "",
          availableSlots: newUser.availableSlots || "",
          fees: newUser.fees || "",
          experience: newUser.experience || "",
          targetClasses: newUser.targetClasses || ""
        };

        try {
          const response = await fetch(`${API_URL}/Tutor/signup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(tutorPayload)
          });
          if (response.ok) {
            const savedTutor = await response.json();
            setData(prev => ({ ...prev, tutors: [savedTutor, ...(prev.tutors || [])] }));
            setUser({ username: email, role: "tutor", details: savedTutor });
            return { success: true, pendingApproval: true };
          } else {
            const errText = await response.text();
            return { success: false, message: errText || "Tutor signup failed." };
          }
        } catch (e) {
          console.warn("Backend tutor signup unreachable", e);
          return { success: false, message: "Cannot connect to server. Please ensure backend is running." };
        }
      }

      const payload = { name, email, password };
      if (role === "teacher" || role === "parent") payload.phone = phone || "";

      const response = await fetch(`${API_URL}/Auth/${role}-signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        if (response.status === 500) {
          throw new Error("Server Error: Cannot connect to the database. Is the SQL Server running?");
        }
        const errText = await response.text();
        throw new Error(errText || "Signup failed: Account may already exist or data is invalid.");
      }

      const details = await response.json();
      setUser({ username: email, role, details });
      return { success: true };
    } catch (err) {
      setError(err.message);
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  };

  const addDiary = async (diary, options = {}) => {
    try {
      const parsedSid = (diary.studentId && !isNaN(diary.studentId)) ? parseInt(diary.studentId) : null;
      const payload = {
        ...diary,
        studentId: parsedSid,
        studentName: diary.targetType === "student" ? (diary.studentName || null) : null,
        targetType: diary.targetType || "class",
        voiceNote: diary.voiceNote || null,
        date: new Date().toISOString(),
      };
      const response = await fetch(`${API_URL}/Diary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        if (!options.skipRefresh) {
          await fetchDashboardData();
        }
        return true;
      } else {
        const errText = await response.text();
        console.error("addDiary backend error:", response.status, errText);
      }
    } catch (err) {
      console.error("addDiary network error:", err);
    }
    return false;
  };

  const addDiaryBatch = async (diaries) => {
    if (!Array.isArray(diaries) || diaries.length === 0) return 0;
    const results = await Promise.all(
      diaries.map(entry => addDiary(entry, { skipRefresh: true }))
    );
    const successCount = results.filter(Boolean).length;
    if (successCount > 0) {
      await fetchDashboardData();
    }
    return successCount;
  };

  const updateDiary = async (diary) => {
    try {
      const parsedSid = (diary.studentId && !isNaN(diary.studentId)) ? parseInt(diary.studentId) : null;
      const payload = {
        ...diary,
        studentId: parsedSid,
        studentName: diary.targetType === "student" ? (diary.studentName || null) : null,
        voiceNote: diary.voiceNote || null
      };
      const response = await fetch(`${API_URL}/Diary`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  const deleteDiary = async (id) => {
    try {
      const response = await fetch(`${API_URL}/Diary/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  const deleteAllDiaries = async (teacherName = null) => {
    try {
      const url = teacherName 
        ? `${API_URL}/Diary/teacher/${encodeURIComponent(teacherName)}`
        : `${API_URL}/Diary/all`;
      const response = await fetch(url, {
        method: "DELETE"
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  const updateStudent = async (student) => {
    try {
      const response = await fetch(`${API_URL}/Student`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(student)
      });
      if (response.ok) {
        if (user?.role === "student") {
          setUser({ ...user, details: { ...user.details, ...student } });
        }
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  const updateTeacher = async (teacher) => {
     try {
       const response = await fetch(`${API_URL}/Teacher`, {
         method: "PUT",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify(teacher)
       });
       if (response.ok) {
         if (user?.role === "teacher") {
           setUser({ ...user, details: { ...user.details, ...teacher } });
         }
         await fetchDashboardData();
         return { success: true };
       } else {
         const errorText = await response.text();
         console.error("Backend Error updating teacher:", response.status, errorText);
         let msg = "Failed to update teacher.";
         try {
           const errObj = JSON.parse(errorText);
           msg = errObj.message || errObj.title || errorText;
         } catch {
           msg = errorText || msg;
         }
         return { success: false, message: msg };
       }
     } catch (err) {
       console.error(err);
       return { success: false, message: "Connection to server failed." };
     }
  };

  const updatePrincipal = async (principal) => {
    try {
      const response = await fetch(`${API_URL}/Principal`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(principal)
      });
      if (response.ok) {
        if (user?.role === "principal") {
          setUser({ ...user, details: { ...user.details, ...principal } });
        }
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  const updateParent = async (parent) => {
    try {
      const response = await fetch(`${API_URL}/Parent`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parent)
      });
      if (response.ok) {
        if (user?.role === "parent") {
          const nextDetails = {
            ...user.details,
            pname: parent.pname ?? parent.Pname ?? user.details?.pname,
            email: parent.email ?? parent.Email ?? user.details?.email,
            phoneno: parent.phoneno ?? parent.Phoneno ?? user.details?.phoneno,
            sid: parent.sid ?? parent.Sid ?? user.details?.sid,
          };
          const newPwd = parent.password ?? parent.Password;
          if (newPwd && String(newPwd).trim()) {
            nextDetails.password = String(newPwd).trim();
          }
          setUser({ ...user, details: nextDetails });
        }
        await fetchDashboardData();
        return { success: true };
      } else {
        const errorText = await response.text();
        let msg = "Failed to update parent.";
        try {
          const errObj = JSON.parse(errorText);
          msg = errObj.message || errObj.title || errorText;
        } catch {
          msg = errorText || msg;
        }
        return { success: false, message: msg };
      }
    } catch (err) {
      console.error(err);
      return { success: false, message: "Connection to server failed." };
    }
  };

  const deleteTeacher = async (id) => {
    try {
      const response = await fetch(`${API_URL}/Teacher/${id}`, { method: "DELETE" });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    return false;
  };

  const addTeacher = async (teacher) => {
    try {
      const response = await fetch(`${API_URL}/Teacher`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(teacher)
      });
      if (response.ok) {
        await fetchDashboardData();
        return { success: true };
      } else {
        const errorText = await response.text();
        console.error("Backend Error adding teacher:", response.status, errorText);
        let msg = "Failed to add teacher.";
        try {
          const errObj = JSON.parse(errorText);
          msg = errObj.message || errObj.title || errorText;
        } catch {
          msg = errorText || msg;
        }
        return { success: false, message: msg };
      }
    } catch (err) {
      console.error("Connection Error:", err);
      return { success: false, message: "Connection to server failed." };
    }
  };

  const addStudent = async (student) => {
    try {
      const response = await fetch(`${API_URL}/Student`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(student)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      } else {
        const errorText = await response.text();
        console.error("Backend Error adding student:", response.status, errorText);
      }
    } catch (err) {
      console.error("Connection Error:", err);
    }
    return false;
  };

  const addParent = async (parent) => {
    try {
      const response = await fetch(`${API_URL}/Parent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parent)
      });

      const text = await response.text();
      let result = {};
      try {
        result = text ? JSON.parse(text) : {};
      } catch {
        result = { message: text };
      }

      if (response.ok) {
        await fetchDashboardData();
        return { success: true, pid: result.pid };
      } else {
        const msg = result.message || result.title || text || "Failed to add parent.";
        console.error("Parent Add Error:", msg);
        return { success: false, message: msg };
      }
    } catch (err) {
      console.error(err);
      return { success: false, message: "Connection to server failed." };
    }
  };

  const deleteParent = async (id) => {
    try {
      const response = await fetch(`${API_URL}/Parent/${id}`, { method: "DELETE" });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    return false;
  };

  const deleteStudent = async (id) => {
    try {
      const response = await fetch(`${API_URL}/Student/${id}`, { method: "DELETE" });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    return false;
  };

  const addClass = async (cls) => {
    try {
      const response = await fetch(`${API_URL}/Class`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cls)
      });
      const text = await response.text();
      let parsed = {};
      try { parsed = JSON.parse(text); } catch { parsed = { message: text }; }
      if (response.ok) {
        await fetchDashboardData();
        return { success: true, cid: parsed.cid, message: parsed.message || "Class created successfully!" };
      }
      return { success: false, message: parsed.message || parsed.title || "Failed to create class." };
    } catch (err) {
      console.error("Add class error:", err);
      return { success: false, message: "Connection to server failed." };
    }
  };

  const updateClass = async (cls) => {
    try {
      const response = await fetch(`${API_URL}/Class`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cls)
      });
      const text = await response.text();
      let parsed = {};
      try { parsed = JSON.parse(text); } catch { parsed = { message: text }; }
      if (response.ok) {
        await fetchDashboardData();
        return { success: true, message: parsed.message || "Class updated successfully!" };
      }
      return { success: false, message: parsed.message || parsed.title || "Failed to update class." };
    } catch (err) {
      console.error("Update class error:", err);
      return { success: false, message: "Connection to server failed." };
    }
  };

  const deleteClass = async (id) => {
    try {
      const response = await fetch(`${API_URL}/Class/${id}`, { method: "DELETE" });
      const text = await response.text();
      let parsed = {};
      try { parsed = JSON.parse(text); } catch { parsed = { message: text }; }
      if (response.ok) {
        await fetchDashboardData();
        return { success: true, message: parsed.message || "Class deleted successfully!" };
      }
      return { success: false, message: parsed.message || parsed.title || "Failed to delete class." };
    } catch (err) {
      console.error("Delete class error:", err);
      return { success: false, message: "Connection to server failed." };
    }
  };

  const addComplaint = async (complaint) => {
    try {
      const response = await fetch(`${API_URL}/Complaint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Pending", ...complaint })
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    return false;
  };

  const updateComplaintStatus = async (id, status) => {
    try {
      await fetch(`${API_URL}/Complaint/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(status)
      });
    } catch (err) {
      console.warn("Backend update complaint status failed, updating locally:", err);
    }
    // Update local state immediately
    setData(prev => ({
      ...prev,
      complaints: (prev.complaints || []).map(c => (c.id === id || c.cid === id) ? { ...c, status } : c)
    }));
    return true;
  };

  const addTeaches = async (teaches) => {
    try {
      const response = await fetch(`${API_URL}/Teaches`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(teaches)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    return false;
  };

  const deleteTeaches = async (id) => {
    try {
      const response = await fetch(`${API_URL}/Teaches/${id}`, { method: "DELETE" });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    return false;
  };

  const addFinanceNotice = async (notice) => {
    try {
      const response = await fetch(`${API_URL}/FinanceNotice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notice)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    // Local fallback
    const newNotice = { id: Date.now(), date: new Date().toLocaleDateString(), status: "Unpaid", ...notice };
    setData(prev => ({ ...prev, financeNotices: [newNotice, ...(prev.financeNotices || [])] }));
    return true;
  };

  const updateFinanceNotice = async (notice) => {
    try {
      const response = await fetch(`${API_URL}/FinanceNotice`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notice)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    // Local fallback
    setData(prev => ({
      ...prev,
      financeNotices: (prev.financeNotices || []).map(fn => fn.id === notice.id ? { ...fn, ...notice } : fn)
    }));
    return true;
  };

  const deleteFinanceNotice = async (id) => {
    try {
      const response = await fetch(`${API_URL}/FinanceNotice/${id}`, { method: "DELETE" });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) { console.error(err); }
    // Local fallback
    setData(prev => ({
      ...prev,
      financeNotices: (prev.financeNotices || []).filter(fn => fn.id !== id)
    }));
    return true;
  };

  const addTeacherReview = async (review) => {
    try {
      const response = await fetch(`${API_URL}/TeacherReview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(review)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("addTeacherReview error:", err);
    }
    const newReview = { id: Date.now(), date: new Date().toISOString(), ...review };
    setData(prev => ({ ...prev, teacherReviews: [newReview, ...(prev.teacherReviews || [])] }));
    return false;
  };

  const submitLeaveApplication = async (leave) => {
    const payload = { status: "Pending", ...leave };
    try {
      const response = await fetch(`${API_URL}/LeaveApplication`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("submitLeaveApplication error:", err);
    }
    const newLeave = { id: Date.now(), appliedDate: new Date().toISOString(), ...payload };
    setData(prev => ({ ...prev, leaveApplications: [newLeave, ...(prev.leaveApplications || [])] }));
    return false;
  };

  const updateLeaveStatus = async (id, status) => {
    setData(prev => ({
      ...prev,
      leaveApplications: (prev.leaveApplications || []).map(l => l.id === id ? { ...l, status } : l)
    }));
    try {
      const response = await fetch(`${API_URL}/LeaveApplication/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(status)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("updateLeaveStatus error:", err);
    }
    return false;
  };

  const uploadNurseryPhoto = async (photo) => {
    const payload = { includedInChart: false, ...photo };
    try {
      const response = await fetch(`${API_URL}/NurseryPhoto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("uploadNurseryPhoto error:", err);
    }
    const newPhoto = { id: Date.now(), date: new Date().toISOString(), ...payload };
    setData(prev => ({ ...prev, nurseryPhotos: [newPhoto, ...(prev.nurseryPhotos || [])] }));
    return false;
  };

  const toggleChartPhoto = async (id) => {
    setData(prev => ({
      ...prev,
      nurseryPhotos: (prev.nurseryPhotos || []).map(p => p.id === id ? { ...p, includedInChart: !p.includedInChart } : p)
    }));
    try {
      const response = await fetch(`${API_URL}/NurseryPhoto/${id}/toggle-chart`, {
        method: "PUT"
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("toggleChartPhoto error:", err);
    }
    return false;
  };

  const addExamResult = async (result) => {
    try {
      const response = await fetch(`${API_URL}/ExamResult`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("addExamResult error:", err);
    }
    const newResult = { id: Date.now(), date: new Date().toISOString(), ...result };
    setData(prev => ({ ...prev, examResults: [newResult, ...(prev.examResults || [])] }));
    return false;
  };

  const addSchoolNotice = async (notice) => {
    const payload = {
      title: notice.title || "",
      content: notice.content || "",
      targetAudience: notice.targetAudience || "All Parents",
      sentBy: notice.sentBy || "Principal",
      category: notice.category || "Notice",
      status: notice.status || "Active"
    };
    try {
      const response = await fetch(`${API_URL}/SchoolNotice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      } else {
        console.error("POST /SchoolNotice failed:", response.status, await response.text());
      }
    } catch (err) {
      console.error("addSchoolNotice error:", err);
    }
    const newNotice = { id: Date.now(), date: new Date().toLocaleDateString(), ...payload };
    setData(prev => ({ ...prev, schoolNotices: [newNotice, ...(prev.schoolNotices || [])] }));
    return true;
  };

  const updateNoticeStatus = async (id, status) => {
    try {
      await fetch(`${API_URL}/SchoolNotice/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(status)
      });
    } catch (err) {
      console.warn("Backend update notice status failed, updating locally:", err);
    }
    // Update local state immediately
    setData(prev => ({
      ...prev,
      schoolNotices: (prev.schoolNotices || []).map(n => n.id === id ? { ...n, status } : n)
    }));
    return true;
  };

  const deleteSchoolNotice = async (id) => {
    try {
      const response = await fetch(`${API_URL}/SchoolNotice/${id}`, { method: "DELETE" });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("deleteSchoolNotice error:", err);
    }
    setData(prev => ({
      ...prev,
      schoolNotices: (prev.schoolNotices || []).filter(n => n.id !== id)
    }));
    return true;
  };

  const deleteAllSchoolNotices = async () => {
    try {
      const response = await fetch(`${API_URL}/SchoolNotice/all`, { method: "DELETE" });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("deleteAllSchoolNotices error:", err);
    }
    setData(prev => ({ ...prev, schoolNotices: [] }));
    return true;
  };

  const bookPTMAppointment = async (apt) => {
    const payload = { status: "Pending", ...apt };
    try {
      const response = await fetch(`${API_URL}/PtmAppointment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("bookPTMAppointment error:", err);
    }
    const newApt = { id: Date.now(), ...payload };
    setData(prev => ({ ...prev, ptmAppointments: [newApt, ...(prev.ptmAppointments || [])] }));
    return false;
  };

  const principalAddTutor = async (tutorPayload) => {
    try {
      const response = await fetch(`${API_URL}/Tutor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...tutorPayload, parentId: null })
      });
      if (response.ok) {
        const newTutor = await response.json();
        setData(prev => ({ ...prev, tutors: [newTutor, ...(prev.tutors || [])] }));
        return { success: true, tutor: newTutor };
      } else {
        const errorText = await response.text();
        return { success: false, message: errorText };
      }
    } catch (err) {
      return { success: false, message: "Connection to server failed." };
    }
  };

  // Parent selects a tutor from the principal's pool (supports 1 or multiple children)
  const selectTutor = async (tutorId, parentId, sid, studentIds = null) => {
    try {
      const response = await fetch(`${API_URL}/Tutor/select`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tutorId, parentId, sid, studentIds })
      });
      if (response.ok) {
        await fetchDashboardData();
        return { success: true };
      } else {
        const errorText = await response.text();
        return { success: false, message: errorText };
      }
    } catch (err) {
      return { success: false, message: "Connection to server failed." };
    }
  };

  const addTutor = async (tutorPayload) => {
    try {
      const response = await fetch(`${API_URL}/Tutor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tutorPayload)
      });
      if (response.ok) {
        const newTutor = await response.json();
        setData(prev => ({ ...prev, tutors: [newTutor, ...(prev.tutors || [])] }));
        return { success: true, tutor: newTutor };
      } else {
        const errorText = await response.text();
        console.warn("Backend Tutor insert failed:", response.status, errorText);
        const localTutor = { id: Date.now(), ...tutorPayload };
        setData(prev => ({ ...prev, tutors: [localTutor, ...(prev.tutors || [])] }));
        return { success: true, tutor: localTutor };
      }
    } catch (err) {
      console.warn("Backend unreachable for Tutor insert, saving locally:", err.message);
      const localTutor = { id: Date.now(), ...tutorPayload };
      setData(prev => ({ ...prev, tutors: [localTutor, ...(prev.tutors || [])] }));
      return { success: true, tutor: localTutor };
    }
  };


  const suspendTutor = async (id) => {
    setData(prev => ({
      ...prev,
      tutors: (prev.tutors || []).map(t => t.id === id ? { ...t, status: 'Suspended' } : t)
    }));
    try {
      const res = await fetch(`${API_URL}/Tutor/${id}/suspend`, { method: "PUT" });
      if (res.ok) await fetchDashboardData();
    } catch (err) {
      console.warn("Backend suspend failed, applied locally only:", err.message);
    }
    return true;
  };

  const unassignTutor = async (id) => {
    setData(prev => ({
      ...prev,
      tutors: (prev.tutors || []).map(t => t.id === id ? { ...t, parentId: null, sid: null, studentIds: null } : t)
    }));
    try {
      const res = await fetch(`${API_URL}/Tutor/${id}/unassign`, { method: "PUT" });
      if (res.ok) await fetchDashboardData();
    } catch (err) {
      console.warn("Backend unassign failed, applied locally only:", err.message);
    }
    return true;
  };

  const deleteTutor = async (id) => {
    // Tutors are suspended instead of permanently deleted from the database
    return suspendTutor(id);
  };

  const updatePTMStatus = async (id, status) => {
    setData(prev => ({
      ...prev,
      ptmAppointments: (prev.ptmAppointments || []).map(a => a.id === id ? { ...a, status } : a)
    }));
    try {
      const response = await fetch(`${API_URL}/PtmAppointment/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(status)
      });
      if (response.ok) {
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error("updatePTMStatus error:", err);
    }
    return false;
  };


  const approveTutor = async (id) => {
    setData(prev => ({
      ...prev,
      tutors: (prev.tutors || []).map(t => t.id === id ? { ...t, status: 'Approved' } : t)
    }));
    try {
      const res = await fetch(`${API_URL}/Tutor/${id}/approve`, { method: "PUT" });
      if (res.ok) await fetchDashboardData();
    } catch (e) {
      console.warn("Backend approve failed, applied locally", e);
    }
    return true;
  };

  const rejectTutor = async (id) => {
    setData(prev => ({
      ...prev,
      tutors: (prev.tutors || []).map(t => t.id === id ? { ...t, status: 'Rejected' } : t)
    }));
    try {
      const res = await fetch(`${API_URL}/Tutor/${id}/reject`, { method: "PUT" });
      if (res.ok) await fetchDashboardData();
    } catch (e) {
      console.warn("Backend reject failed, applied locally", e);
    }
    return true;
  };

  const sendTutorInquiry = async (inquiryData) => {
    const newInq = {
      id: Date.now(),
      status: "Pending",
      date: new Date().toLocaleDateString(),
      ...inquiryData
    };
    setData(prev => ({
      ...prev,
      tutorInquiries: [newInq, ...(prev.tutorInquiries || [])]
    }));
    try {
      const res = await fetch(`${API_URL}/Tutor/inquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inquiryData)
      });
      if (res.ok) {
        await fetchDashboardData();
        return { success: true };
      }
    } catch (e) {
      console.warn("Backend inquiry failed, saved locally", e);
    }
    return { success: true };
  };

  const replyTutorInquiry = async (inquiryId, replyText) => {
    setData(prev => ({
      ...prev,
      tutorInquiries: (prev.tutorInquiries || []).map(inq => 
        inq.id === inquiryId ? { ...inq, reply: replyText, status: "Replied" } : inq
      )
    }));
    try {
      const res = await fetch(`${API_URL}/Tutor/inquiry-reply`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inquiryId, reply: replyText })
      });
      if (res.ok) await fetchDashboardData();
    } catch (e) {
      console.warn("Backend reply failed, saved locally", e);
    }
    return { success: true };
  };

  const sendParentMessage = async (messageData) => {
    try {
      const res = await fetch(`${API_URL}/ParentMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(messageData)
      });
      if (res.ok) {
        const saved = await res.json();
        setData(prev => ({
          ...prev,
          parentMessages: [saved, ...(prev.parentMessages || []).filter(m => m.id !== saved.id)]
        }));
        await fetchDashboardData();
        return { success: true, data: saved };
      } else {
        const errText = await res.text();
        console.error("POST /ParentMessage failed:", res.status, errText);
        return { success: false, message: errText || "Failed to send voice note." };
      }
    } catch (e) {
      console.error("Backend ParentMessage unreachable:", e);
      return { success: false, message: "Cannot connect to backend server." };
    }
  };

  const replyParentMessage = async (id, replyText, replyVoiceNote = null) => {
    try {
      const res = await fetch(`${API_URL}/ParentMessage/${id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replyText: replyText || "", replyVoiceNote: replyVoiceNote || null })
      });
      if (res.ok) {
        setData(prev => ({
          ...prev,
          parentMessages: (prev.parentMessages || []).map(m =>
            m.id === id ? { ...m, replyText, replyVoiceNote } : m
          )
        }));
        await fetchDashboardData();
        return { success: true };
      } else {
        const errText = await res.text();
        console.error("POST /ParentMessage/reply failed:", res.status, errText);
        return { success: false, message: errText || "Failed to send reply." };
      }
    } catch (e) {
      console.error("Backend reply failed:", e);
      return { success: false, message: "Cannot connect to backend server." };
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      ["principal", "teacher", "parent", "tutor", "student"].forEach((r) => {
        sessionStorage.removeItem(`diaryportal_tab_${r}`);
      });
    } catch {}
    setUser(null);
    setData(INITIAL_DATA);
    setError(null);
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        login, 
        signup, 
        logout, 
        data,
        setData, 
        loading,
        error,
        addDiary,
        addDiaryBatch,
        updateDiary,
        deleteDiary,
        deleteAllDiaries,
        updateStudent,
        addStudent,
        deleteStudent,
        updateTeacher,
        updatePrincipal,
        updateParent,
        addTeacher,
        addParent,
        deleteTeacher,
        deleteParent,
        addClass,
        updateClass,
        deleteClass,
        addComplaint,
        updateComplaintStatus,
        addTeaches,
        deleteTeaches,
        fetchDashboardData,
        addFinanceNotice,
        updateFinanceNotice,
        deleteFinanceNotice,
        addTeacherReview,
        submitLeaveApplication,
        updateLeaveStatus,
        uploadNurseryPhoto,
        toggleChartPhoto,
        addExamResult,
        addSchoolNotice,
        updateNoticeStatus,
        deleteSchoolNotice,
        deleteAllSchoolNotices,
        bookPTMAppointment,
        updatePTMStatus,
        addTutor,
        deleteTutor,
        suspendTutor,
        unassignTutor,
        principalAddTutor,
        selectTutor,
        approveTutor,
        rejectTutor,
        sendTutorInquiry,
        replyTutorInquiry,
        sendParentMessage,
        replyParentMessage
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};