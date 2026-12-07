import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { Layout, ProtectedRoute } from './components/Layout';
import EmployeeForm from './components/EmployeeForm';
import { LoginPage, SignupPage } from './pages/AuthPages';
import { EmployeeDetailPage, EmployeeListPage } from './pages/EmployeePages';
import './styles.css';

function App() {
  return <AuthProvider><BrowserRouter><Routes><Route element={<Layout />}>
    <Route path="/" element={<Navigate to="/employees" replace />} />
    <Route path="/login" element={<LoginPage />} /><Route path="/signup" element={<SignupPage />} />
    <Route path="/employees" element={<ProtectedRoute><EmployeeListPage /></ProtectedRoute>} />
    <Route path="/employees/add" element={<ProtectedRoute><EmployeeForm /></ProtectedRoute>} />
    <Route path="/employees/:id" element={<ProtectedRoute><EmployeeDetailPage /></ProtectedRoute>} />
    <Route path="/employees/:id/edit" element={<ProtectedRoute><EmployeeForm /></ProtectedRoute>} />
    <Route path="*" element={<section className="not-found"><span className="eyebrow">404 ERROR</span><h1>That page isn't here.</h1><p>The link may be broken, or the page may have moved.</p><a className="button button-primary" href="/employees">Go to employees</a></section>} />
  </Route></Routes></BrowserRouter></AuthProvider>;
}
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
