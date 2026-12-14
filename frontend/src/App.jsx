import React, { useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';

import Login from './pages/Login';
import TeacherDashboard from './pages/Teacher/TeacherDashboard';
import PrincipalDashboard from './pages/Admin/AdminDashboard';
import ParentDashboard from './pages/Parent/ParentDashboard';
import StudentDashboard from './pages/Student/StudentDashboard';
import TutorDashboard from './pages/Tutor/TutorDashboard';
import MockupShowcase from './pages/MockupShowcase';

const ProtectedRoute = ({ allowedRole, children }) => {
  const { user } = useContext(AuthContext);

  // If no valid authenticated user session exists, always go straight to Login
  if (!user || !user.role || !user.details) {
    return <Navigate to="/" replace />;
  }

  // If logged in as a different role, redirect to their own dashboard
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<Navigate to="/" replace />} />
          <Route path="/tutor-signup" element={<Navigate to="/" replace />} />

          {/* Protected Role Dashboards */}
          <Route
            path="/teacher"
            element={
              <ProtectedRoute allowedRole="teacher">
                <TeacherDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/principal"
            element={
              <ProtectedRoute allowedRole="principal">
                <PrincipalDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/parent"
            element={
              <ProtectedRoute allowedRole="parent">
                <ParentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tutor"
            element={
              <ProtectedRoute allowedRole="tutor">
                <TutorDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="/mockups" element={<MockupShowcase />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
