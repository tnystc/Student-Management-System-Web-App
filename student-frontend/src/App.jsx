import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import AppNavbar from './components/Layout/Navbar';
import LoginPage from './components/Auth/LoginPage';
import RegisterPage from './components/Auth/RegisterPage';
import HomePage from './components/HomePage';
import StudentsPage from './components/Students/StudentsPage';
import CoursesPage from './components/Courses/CoursesPage';
import TermsPage from './components/Terms/TermsPage';
import AdminEnrollmentsPage from './components/Enrollments/AdminEnrollmentsPage';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <AppNavbar />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/enrollments" element={<AdminEnrollmentsPage />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
