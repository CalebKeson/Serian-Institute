// src/components/Layout/navigation.js
// What the sidebar shows to each role, and which link the current page belongs to.

import {
  LayoutDashboard, Users, BookOpen, ClipboardCheck, Award, User, Settings, DollarSign,
  Receipt, CreditCard, TrendingUp, TrendingDown, Wallet, PieChart, FileText, FolderTree,
  Landmark, Heart, BarChart3, Briefcase, Plus, GraduationCap, Calendar, UserPlus,
  CalendarDays, ClipboardList, Trophy, MessageSquare, Library
} from 'lucide-react';

const STAFF = ['admin', 'receptionist'];
const EVERYONE = ['admin', 'receptionist', 'instructor', 'student', 'parent'];

// `badge` names one of the counts the sidebar loads
const SECTIONS = [
  {
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: EVERYONE },
      { name: 'Visitor Requests', href: '/requests', icon: ClipboardList, roles: STAFF, badge: 'requests', urgent: true }
    ]
  },
  {
    title: 'Enquiries',
    icon: MessageSquare,
    items: [
      { name: 'Online Enquiries', href: '/enquiries', icon: MessageSquare, roles: ['admin'] },
      { name: 'Enquiry Analytics', href: '/enquiry-analytics', icon: BarChart3, roles: ['admin'] }
    ]
  },
  {
    title: 'Academic Management',
    icon: BookOpen,
    items: [
      { name: 'My Students', href: '/students', icon: GraduationCap, roles: ['instructor'], badge: 'myStudents' },
      { name: 'My Courses', href: '/courses', icon: BookOpen, roles: ['instructor'], badge: 'myCourses' },
      { name: 'Students', href: '/students', icon: GraduationCap, roles: STAFF, badge: 'students' },
      { name: 'Courses', href: '/courses', icon: BookOpen, roles: STAFF, badge: 'courses' },
      { name: 'Course List', href: '/course-list', icon: Library, roles: ['admin'] },
      { name: 'Instructors', href: '/instructors', icon: UserPlus, roles: STAFF, badge: 'instructors' },
      { name: 'Events', href: '/events', icon: CalendarDays, roles: EVERYONE },
      { name: 'Attendance', href: '/attendance', icon: ClipboardCheck, roles: ['admin', 'instructor'] },
      { name: 'Grades', href: '/grades', icon: Award, roles: ['admin', 'instructor', 'student', 'parent'] }
    ]
  },
  {
    title: 'Referral Management',
    icon: Trophy,
    items: [
      {
        name: 'Referrals', icon: Trophy, roles: ['admin'],
        submenu: [
          { name: 'Manage Referrers', href: '/referrers', icon: Users },
          { name: 'Referral Report', href: '/referral-report', icon: BarChart3 }
        ]
      }
    ]
  },
  {
    title: 'Financial Management',
    icon: DollarSign,
    items: [
      { name: 'My Fees', href: '/my-fees', icon: Wallet, roles: ['student'] },
      {
        name: 'Fee Management', icon: DollarSign, roles: STAFF,
        submenu: [
          { name: 'Fee Dashboard', href: '/fees', icon: PieChart },
          { name: 'Record Payment', href: '/fees/record-payment', icon: CreditCard },
          { name: 'Payment History', href: '/fees/history', icon: Receipt },
          { name: 'Fee Reports', href: '/fees/reports', icon: FileText }
        ]
      },
      {
        name: 'Income', icon: TrendingUp, roles: ['admin'],
        submenu: [
          { name: 'All Income', href: '/income', icon: TrendingUp },
          { name: 'Record Income', href: '/income/record', icon: Plus },
          { name: 'Director Investments', href: '/income?sourceType=director_investment', icon: Landmark },
          { name: 'Grants & Donations', href: '/income?sourceType=grant,donation', icon: Heart },
          { name: 'Income Reports', href: '/income?tab=reports', icon: FileText }
        ]
      },
      {
        name: 'Expenses', icon: TrendingDown, roles: ['admin'],
        submenu: [
          { name: 'All Expenses', href: '/expenses', icon: TrendingDown },
          { name: 'Record Expense', href: '/expenses/add', icon: Plus },
          { name: 'Expense Categories', href: '/expenses/categories', icon: FolderTree },
          { name: 'Expense Reports', href: '/expenses?report=true', icon: FileText }
        ]
      },
      {
        name: 'Financial Reports', icon: BarChart3, roles: ['admin'],
        submenu: [
          { name: 'Financial Dashboard', href: '/financial-dashboard', icon: PieChart },
          { name: 'Profit & Loss', href: '/financial/profit-loss', icon: TrendingUp },
          { name: 'Cash Flow', href: '/financial/cash-flow', icon: Wallet },
          { name: 'Budget vs Actual', href: '/financial/budget-vs-actual', icon: Calendar },
          { name: 'Financial Statements', href: '/financial/statements', icon: Briefcase }
        ]
      }
    ]
  },
  {
    title: 'Administration',
    icon: Settings,
    items: [
      { name: 'Users', href: '/users', icon: Users, roles: ['admin'] },
      {
        name: 'Directors', icon: Landmark, roles: ['admin'],
        submenu: [
          { name: 'All Directors', href: '/directors', icon: Users },
          { name: 'Add Director', href: '/directors/add', icon: Plus },
          { name: 'Director Investments', href: '/directors?tab=investments', icon: TrendingUp },
          { name: 'Director Reports', href: '/directors?tab=reports', icon: FileText }
        ]
      }
    ]
  },
  {
    title: 'User',
    icon: User,
    items: [{ name: 'Profile', href: '/profile', icon: User, roles: EVERYONE }]
  }
];

export const getSections = (role) =>
  SECTIONS
    .map(section => ({ ...section, items: section.items.filter(item => item.roles.includes(role)) }))
    .filter(section => section.items.length);

/**
 * The link to highlight. A page without a link of its own, such as one student's
 * page, belongs to the closest link above it: /students/123 to /students.
 */
export const findActiveHref = (sections, { pathname, search }) => {
  const links = sections.flatMap(s => s.items.flatMap(item => item.submenu || [item]));
  const here = new URLSearchParams(search);

  let best = null;
  let bestScore = 0;
  for (const { href } of links) {
    const [path, query] = href.split('?');
    const isHere = pathname === path;
    if (!isHere && !pathname.startsWith(`${path}/`)) continue;

    let score = path.length * 10;
    if (query) {
      const wanted = [...new URLSearchParams(query)];
      if (!isHere || !wanted.every(([key, value]) => here.get(key) === value)) continue;
      score += wanted.length;
    }
    if (score > bestScore) {
      best = href;
      bestScore = score;
    }
  }
  return best;
};
