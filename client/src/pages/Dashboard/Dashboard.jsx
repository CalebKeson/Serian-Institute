// src/pages/Dashboard/Dashboard.jsx
import React from 'react';
import { useAuthStore } from '../../stores/authStore';
import AdminDashboard from './AdminDashboard';
import InstructorDashboard from './InstructorDashboard';
import WelcomeDashboard from './WelcomeDashboard';

const Dashboard = () => {
  const { user } = useAuthStore();
  
  if (!user) return null;

  switch (user.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'instructor':
      return <InstructorDashboard />;
    default:
      return <WelcomeDashboard />;
  }
};

export default Dashboard;
