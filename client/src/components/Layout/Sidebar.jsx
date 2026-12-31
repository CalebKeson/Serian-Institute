// src/components/Layout/Sidebar.jsx
//
// Large screens: a column beside the page, which folds down to icons.
// Phones and tablets: hidden until the menu button in the top bar slides it in.
//
// Keep every component here at the top level of the file. One created inside
// another is new on each render, so React rebuilds it and the menu loses its scroll.

import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import {
  Bell, ChevronDown, ChevronUp, LogOut, PanelLeftClose, PanelLeftOpen, Settings, UserCircle, X
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { useRequestStore } from '../../stores/requestStore';
import { useStudentStore } from '../../stores/studentStore';
import { useCourseStore } from '../../stores/courseStore';
import { usePaymentStore } from '../../stores/paymentStore';
import { useInstructorStore } from '../../stores/instructorStore';
import api from '../../services/api';
import { getSections, findActiveHref } from './navigation';

const CLOSED_GROUPS_KEY = 'sidebar-closed-groups';

const ROLE_COLORS = {
  admin: { avatar: 'from-red-500 to-pink-600', badge: 'bg-red-500/20 text-red-400' },
  receptionist: { avatar: 'from-blue-500 to-purple-600', badge: 'bg-blue-500/20 text-blue-400' },
  instructor: { avatar: 'from-purple-500 to-indigo-600', badge: 'bg-purple-500/20 text-purple-400' },
  student: { avatar: 'from-indigo-500 to-blue-600', badge: 'bg-indigo-500/20 text-indigo-400' },
  parent: { avatar: 'from-purple-500 to-indigo-600', badge: 'bg-purple-500/20 text-purple-400' }
};
const DEFAULT_COLORS = { avatar: 'from-blue-500 to-indigo-600', badge: 'bg-gray-500/20 text-gray-400' };

const formatBadge = (count) => (count >= 1000 ? `${(count / 1000).toFixed(1)}k` : count);

const readClosedGroups = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CLOSED_GROUPS_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

/** The numbers beside the links. They refresh by themselves in the background. */
const useCounts = (role) => {
  const requests = useRequestStore(s => s.todayCount);
  const students = useStudentStore(s => s.studentCount);
  const courses = useCourseStore(s => s.courseCount);
  const instructors = useInstructorStore(s => s.instructorCount);
  const fetchOutstandingReport = usePaymentStore(s => s.fetchOutstandingReport);
  const [mine, setMine] = useState({ myCourses: 0, myStudents: 0 });

  useEffect(() => {
    if (!['admin', 'receptionist'].includes(role)) return;
    fetchOutstandingReport();
    const interval = setInterval(fetchOutstandingReport, 300000);
    return () => clearInterval(interval);
  }, [role, fetchOutstandingReport]);

  useEffect(() => {
    if (role !== 'instructor') return;
    api.get('/courses?instructor=true&limit=1000')
      .then(response => {
        const list = response.data.data || [];
        setMine({
          myCourses: list.length,
          myStudents: list.reduce((sum, course) => sum + (course.enrolledStudents?.length || 0), 0)
        });
      })
      .catch(error => console.error('Failed to fetch instructor counts:', error));
  }, [role]);

  useEffect(() => {
    const stores = [
      ...(['admin', 'instructor', 'receptionist'].includes(role) ? [useCourseStore] : []),
      ...(['admin', 'receptionist'].includes(role) ? [useStudentStore, useInstructorStore] : [])
    ];
    stores.forEach(store => store.getState().startPolling());
    return () => stores.forEach(store => store.getState().stopPolling());
  }, [role]);

  return { requests, students, courses, instructors, ...mine };
};

const NavLink = ({ item, isActive, count, iconsOnly, isSub, onClick }) => {
  const { icon: Icon, name, href, urgent } = item;
  const badgeColor = urgent ? 'bg-red-500' : isActive ? 'bg-white/25' : 'bg-blue-500/80';

  return (
    <Link
      to={href}
      onClick={onClick}
      title={iconsOnly ? name : undefined}
      aria-label={iconsOnly ? name : undefined}
      aria-current={isActive ? 'page' : undefined}
      className={`relative flex items-center rounded-lg font-medium transition-colors ${
        iconsOnly ? 'justify-center h-10' : isSub ? 'px-3 py-2 lg:py-1.5 text-xs' : 'px-3 py-2.5 lg:py-2 text-sm'
      } ${isActive ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}
    >
      <Icon className={`flex-shrink-0 ${iconsOnly ? 'w-5 h-5' : isSub ? 'w-3.5 h-3.5 mr-3' : 'w-4 h-4 mr-3'}`} />
      {!iconsOnly && <span className="flex-1 truncate">{name}</span>}
      {count > 0 && (iconsOnly
        ? <span className={`absolute top-1.5 right-2 h-2 w-2 rounded-full ${urgent ? 'bg-red-500' : 'bg-blue-400'}`} />
        : (
          <span className={`ml-2 h-5 min-w-5 px-1.5 text-white text-[10px] rounded-full flex items-center justify-center ${badgeColor}`}>
            {formatBadge(count)}
          </span>
        ))}
    </Link>
  );
};

const NavGroup = ({ item, activeHref, isOpen, iconsOnly, onToggle, onLinkClick }) => {
  const { icon: Icon, name, submenu } = item;
  const hasActive = submenu.some(sub => sub.href === activeHref);

  if (iconsOnly) {
    return (
      <button
        type="button"
        onClick={onToggle}
        title={name}
        aria-label={`${name}: open the menu`}
        className={`w-full h-10 flex items-center justify-center rounded-lg transition-colors ${
          hasActive ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white hover:bg-white/10'
        }`}
      >
        <Icon className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={`w-full flex items-center px-3 py-2.5 lg:py-2 text-sm font-medium rounded-lg transition-colors hover:text-white hover:bg-white/10 ${
          hasActive ? 'text-white' : 'text-gray-400'
        }`}
      >
        <Icon className="w-4 h-4 mr-3 flex-shrink-0" />
        <span className="flex-1 text-left truncate">{name}</span>
        <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform ${isOpen ? '' : '-rotate-90'}`} />
      </button>
      {isOpen && (
        <div className="ml-4 mt-0.5 pl-2 border-l border-white/10 space-y-0.5">
          {submenu.map(sub => (
            <NavLink key={sub.href} item={sub} isSub isActive={sub.href === activeHref} onClick={onLinkClick} />
          ))}
        </div>
      )}
    </div>
  );
};

const UserPanel = ({ iconsOnly, onLinkClick }) => {
  const user = useAuthStore(s => s.user);
  const logout = useAuthStore(s => s.logout);
  const unread = useNotificationStore(s => s.unreadCount);
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef(null);
  const colors = ROLE_COLORS[user?.role] || DEFAULT_COLORS;

  useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e) => !panelRef.current?.contains(e.target) && setIsOpen(false);
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [isOpen]);

  const choose = () => {
    setIsOpen(false);
    onLinkClick();
  };
  const menuItem = 'flex items-center w-full px-3 py-2 text-sm transition-colors hover:bg-white/10';

  return (
    <div className="p-3 border-t border-white/10 bg-white/5 flex-shrink-0">
      <Link
        to="/notifications"
        onClick={onLinkClick}
        title={iconsOnly ? 'Notifications' : undefined}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        className={`flex items-center mb-1 rounded-lg text-sm font-medium transition-colors ${
          iconsOnly ? 'justify-center h-10' : 'px-3 py-2'
        } ${pathname === '/notifications' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}
      >
        <span className="relative">
          <Bell className={iconsOnly ? 'w-5 h-5' : 'w-4 h-4'} />
          {unread > 0 && (
            <span className="absolute -top-2 -right-2 h-4 min-w-4 px-0.5 bg-red-500 rounded-full flex items-center justify-center text-white text-[10px] font-bold">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </span>
        {!iconsOnly && <span className="ml-3">Notifications</span>}
      </Link>

      <div className="relative" ref={panelRef}>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-label={iconsOnly ? `${user?.name}: account menu` : undefined}
          title={iconsOnly ? user?.name : undefined}
          className={`w-full flex items-center rounded-xl hover:bg-white/10 transition-colors ${iconsOnly ? 'justify-center py-1.5' : 'space-x-3 p-2'}`}
        >
          <span className={`h-9 w-9 bg-gradient-to-r ${colors.avatar} rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
            {user?.name?.charAt(0).toUpperCase()}
          </span>
          {!iconsOnly && (
            <>
              <span className="flex-1 min-w-0 text-left">
                <span className="block text-sm font-medium text-white truncate">{user?.name}</span>
                <span className={`inline-block text-[10px] px-1.5 py-0.5 rounded-full capitalize ${colors.badge}`}>{user?.role}</span>
              </span>
              {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </>
          )}
        </button>

        {isOpen && (
          <div className={`absolute bottom-full left-0 mb-1 py-1 bg-gray-800 rounded-xl border border-white/10 shadow-xl overflow-hidden ${iconsOnly ? 'w-48' : 'right-0'}`}>
            <Link to="/profile" onClick={choose} className={`${menuItem} text-gray-300 hover:text-white`}>
              <UserCircle className="w-4 h-4 mr-2" /> My Profile
            </Link>
            <Link to="/settings" onClick={choose} className={`${menuItem} text-gray-300 hover:text-white`}>
              <Settings className="w-4 h-4 mr-2" /> Settings
            </Link>
            <div className="border-t border-white/10 my-1" />
            <button type="button" onClick={() => { choose(); logout(); }} className={`${menuItem} text-red-400 hover:text-red-300`}>
              <LogOut className="w-4 h-4 mr-2" /> Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * iconsOnly   folded down to icons (large screens only)
 * isOpen      slid in over the page (phones and tablets only)
 */
const Sidebar = ({ iconsOnly, onToggleIcons, isOpen, onClose }) => {
  const role = useAuthStore(s => s.user?.role);
  const location = useLocation();
  const counts = useCounts(role);
  const navRef = useRef(null);
  const [closedGroups, setClosedGroups] = useState(readClosedGroups);

  const sections = useMemo(() => getSections(role), [role]);
  const activeHref = findActiveHref(sections, location);

  const saveClosedGroups = (next) => {
    setClosedGroups(next);
    try {
      localStorage.setItem(CLOSED_GROUPS_KEY, JSON.stringify(next));
    } catch { /* storage is off: remembered until the page reloads */ }
  };

  const toggleGroup = (name) => {
    if (iconsOnly) {
      // The links need the room, so unfold the sidebar with this group open
      onToggleIcons();
      saveClosedGroups(closedGroups.filter(n => n !== name));
      return;
    }
    saveClosedGroups(closedGroups.includes(name) ? closedGroups.filter(n => n !== name) : [...closedGroups, name]);
  };

  // Arriving at a page inside a closed group opens that group
  useEffect(() => {
    const group = sections.flatMap(s => s.items).find(item => item.submenu?.some(sub => sub.href === activeHref));
    if (group) setClosedGroups(closed => (closed.includes(group.name) ? closed.filter(n => n !== group.name) : closed));
  }, [sections, activeHref]);

  // Bring the highlighted link into view, moving the menu only if it is out of sight
  useLayoutEffect(() => {
    const nav = navRef.current;
    const link = nav?.querySelector('[aria-current="page"]');
    if (!link) return;
    const box = nav.getBoundingClientRect();
    const at = link.getBoundingClientRect();
    if (at.top < box.top || at.bottom > box.bottom) {
      nav.scrollTop += at.top - box.top - (box.height - at.height) / 2;
    }
  }, [activeHref, iconsOnly, isOpen]);

  return (
    <aside
      id="sidebar"
      aria-label="Main menu"
      className={`no-print fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] h-dvh flex flex-col bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 shadow-2xl shadow-black/20 transition-[translate,width,visibility] duration-200
        ${isOpen ? 'translate-x-0' : '-translate-x-full invisible'}
        lg:visible lg:translate-x-0 lg:sticky lg:top-0 lg:bottom-auto lg:z-30 lg:h-screen lg:flex-shrink-0 ${iconsOnly ? 'lg:w-[72px]' : 'lg:w-64'}`}
    >
      <div className={`flex items-center border-b border-white/10 flex-shrink-0 ${iconsOnly ? 'flex-col gap-2 py-3' : 'p-4'}`}>
        <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">SI</span>
        </div>
        {!iconsOnly && (
          <div className="ml-3 flex-1 min-w-0">
            <p className="text-lg font-bold text-white truncate">Serian Institute</p>
            <p className="text-xs text-gray-400 capitalize truncate">{role}</p>
          </div>
        )}
        <button
          type="button"
          onClick={onToggleIcons}
          title={iconsOnly ? 'Expand the menu' : 'Collapse the menu'}
          aria-label={iconsOnly ? 'Expand the menu' : 'Collapse the menu'}
          className="hidden lg:flex p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
        >
          {iconsOnly ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the menu"
          className="lg:hidden flex items-center justify-center h-11 w-11 -mr-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav ref={navRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-2 px-3 space-y-0.5 sidebar-scroll">
        {sections.map((section, i) => (
          <React.Fragment key={section.title || i}>
            {section.title && (iconsOnly
              ? <div className="my-2 mx-2 h-px bg-white/10" />
              : (
                <div className="flex items-center gap-2 px-3 pt-4 pb-2">
                  <div className="h-px flex-1 bg-white/10" />
                  <section.icon className="w-3 h-3 text-gray-500 flex-shrink-0" />
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{section.title}</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
              ))}
            {section.items.map(item => (item.submenu ? (
              <NavGroup
                key={item.name}
                item={item}
                activeHref={activeHref}
                isOpen={!closedGroups.includes(item.name)}
                iconsOnly={iconsOnly}
                onToggle={() => toggleGroup(item.name)}
                onLinkClick={onClose}
              />
            ) : (
              <NavLink
                key={item.name}
                item={item}
                count={counts[item.badge]}
                isActive={item.href === activeHref}
                iconsOnly={iconsOnly}
                onClick={onClose}
              />
            )))}
          </React.Fragment>
        ))}
      </nav>

      <UserPanel iconsOnly={iconsOnly} onLinkClick={onClose} />
    </aside>
  );
};

export default Sidebar;
