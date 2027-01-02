// server.js
import express from "express";
import cors from "cors";
import connectDB from "./config/database.js";

// Existing routes
import authRoutes from './routes/auth.route.js'; 
import studentRoutes from './routes/student.route.js'; 
import instructorRoutes from './routes/instructor.route.js';
import courseRoutes from './routes/course.route.js';
import courseListingRoutes from './routes/courseListing.route.js';
import enrollmentRoutes from './routes/enrollment.route.js';  
import attendanceRoutes from './routes/attendance.route.js';  
import requestRoutes from './routes/request.route.js';
import notificationRoutes from './routes/notification.route.js'; 
import gradeRoutes from './routes/grades.route.js';
import paymentRoutes from './routes/payment.route.js'; 
import dashboardRoutes from './routes/dashboard.route.js';
import reportsRoutes from './routes/reports.route.js';
import eventRoutes from './routes/event.route.js';
import userRoutes from './routes/user.route.js'; 

// Income & Expense routes
import incomeSourceRoutes from './routes/incomeSource.route.js'; 
import incomeTransactionRoutes from './routes/incomeTransaction.route.js';
import directorRoutes from './routes/director.route.js';
import expenseCategoryRoutes from './routes/expenseCategory.route.js';
import expenseRoutes from './routes/expense.route.js';
import financialReportRoutes from './routes/financialReport.route.js';

// Referral routes
import referralRoutes from './routes/referral.route.js';

// analytics routes
import analyticsRoutes from './routes/analytics.route.js';
import publicRoutes from './routes/public.route.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to database
connectDB();

// ==================== CORS CONFIGURATION ====================
const allowedOrigins = [
  'https://sbtc.ac.ke',
  'https://www.sbtc.ac.ke',
  'https://serian-institute-live.vercel.app',
  'https://serian-institute.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5000'
];

// CORS middleware
app.use((req, res, next) => {
  const origin = req.headers.origin;
  
  if (allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
});

app.use(express.json());

// ==================== HEALTH CHECK ====================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    cors_enabled: true,
    allowed_origins: allowedOrigins,
    request_origin: req.headers.origin || 'no origin'
  });
});

// Basic route  
app.get("/", (req, res) => {
  res.json({
    message: "Serian Management API is running!",
    version: "1.0.0",
  });
});

app.get('/api/debug', async (req, res) => {
  const mongoose = await import('mongoose');
  
  res.json({
    status: 'server running',
    timestamp: new Date().toISOString(),
    env: {
      mongodb_uri_exists: !!process.env.MONGODB_URI,
      mongodb_uri_format: process.env.MONGODB_URI ? 
        (process.env.MONGODB_URI.includes('mongodb+srv') ? 'srv' : 'standard') : null,
      jwt_exists: !!process.env.JWT_SECRET,
      node_env: process.env.NODE_ENV
    },
    mongoose: {
      readyState: mongoose.default.connection.readyState,
      states: {
        0: 'disconnected',
        1: 'connected', 
        2: 'connecting',
        3: 'disconnecting'
      }
    }
  });
});

// ==================== EXISTING ROUTES ====================
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/instructors', instructorRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/course-list', courseListingRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes); 
app.use('/api/events', eventRoutes);
app.use('/api/users', userRoutes);
// ==================== INCOME & EXPENSE ROUTES ==================== 
app.use('/api/income-sources', incomeSourceRoutes);
app.use('/api/income', incomeTransactionRoutes);
app.use('/api/directors', directorRoutes);
app.use('/api/expense-categories', expenseCategoryRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/financial', financialReportRoutes);
app.use('/api/referrals', referralRoutes); 
app.use('/api/analytics', analyticsRoutes);
app.use('/api/public', publicRoutes); 

// ==================== ERROR HANDLING MIDDLEWARE ==================== 
app.use((error, req, res, next) => {  
  const statusCode = error.statusCode || 500; 
  const message = error.message || "Internal Server Error";   
  console.error('Error:', error); 
  
  const origin = req.headers.origin; 
  if (allowedOrigins.includes(origin)) {   
    res.header('Access-Control-Allow-Origin', origin); 
  } 
  
  res.status(statusCode).json({   
    statusCode, 
    success: false, 
    message  
  });  
});

// ==================== 404 HANDLER - FIXED ====================
// Instead of app.use('*', ...), use app.use with no path or a regex
app.use((req, res) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl} - Route not found`
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`✅ CORS enabled for origins:`, allowedOrigins);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Export for Vercel serverless function
export default app;