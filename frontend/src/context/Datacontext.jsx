// src/context/DataContext.js
import React, { createContext, useContext, useState } from "react";
import { INITIAL_DATA } from "../utils/mockData";

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [data, setData] = useState(INITIAL_DATA);

  // ── Teachers ──────────────────────────────────────────────
  const addTeacher = (teacher) =>
    setData((prev) => ({ ...prev, teachers: [...prev.teachers, { ...teacher, id: Date.now() }] }));

  const removeTeacher = (id) =>
    setData((prev) => ({ ...prev, teachers: prev.teachers.filter((t) => t.id !== id) }));

  // ── Students ──────────────────────────────────────────────
  const addStudent = (student) =>
    setData((prev) => ({ ...prev, students: [...prev.students, { ...student, id: Date.now() }] }));

  const removeStudent = (id) =>
    setData((prev) => ({ ...prev, students: prev.students.filter((s) => s.id !== id) }));

  // ── Classes ───────────────────────────────────────────────
  const addClass = (cls) =>
    setData((prev) => ({ ...prev, classes: [...prev.classes, { ...cls, id: Date.now() }] }));

  // ── Diaries ───────────────────────────────────────────────
  const addDiary = (diary) =>
    setData((prev) => ({ ...prev, diaries: [{ ...diary, id: Date.now(), date: "Today" }, ...prev.diaries] }));

  const updateDiary = (id, updates) =>
    setData((prev) => ({ ...prev, diaries: prev.diaries.map((d) => (d.id === id ? { ...d, ...updates } : d)) }));

  // ── Complaints ────────────────────────────────────────────
  const addComplaint = (complaint) =>
    setData((prev) => ({ ...prev, complaints: [{ ...complaint, id: Date.now(), status: "Pending", date: "Today" }, ...prev.complaints] }));

  const resolveComplaint = (id) =>
    setData((prev) => ({ ...prev, complaints: prev.complaints.map((c) => (c.id === id ? { ...c, status: "Resolved" } : c)) }));

  const removeComplaint = (id) =>
    setData((prev) => ({ ...prev, complaints: prev.complaints.filter((c) => c.id !== id) }));

  return (
    <DataContext.Provider value={{ data, addTeacher, removeTeacher, addStudent, removeStudent, addClass, addDiary, updateDiary, addComplaint, resolveComplaint, removeComplaint }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}