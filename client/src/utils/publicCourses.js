// src/utils/publicCourses.js
// The course list, arranged for the website.

import { Brush, BrickWall, Car, ChefHat, CookingPot, Flower2, HeartPulse, Monitor, Scissors, Shirt, Sparkles, Wrench, Zap } from 'lucide-react';

const ICONS = {
  Plumbing: Wrench,
  Electrical: Zap,
  Masonry: BrickWall,
  'Tailoring & Dressmaking': Shirt,
  Hairdressing: Scissors,
  'Beauty Therapy': Flower2,
  Cosmetology: Brush,
  'Food & Beverage': CookingPot,
  'Baking & Pastry': ChefHat,
  Caregiving: HeartPulse,
  Computer: Monitor,
  Driving: Car
};
/** An admin can add a type, which gets the last icon */
export const getTypeIcon = (type) => ICONS[type] || Sparkles;

const LEVELS = ['III', 'II', 'I']; // the order they are taken in

/** [{ type, count }], in the order of the alphabet */
export const listTypes = (courses) => {
  const counts = new Map();
  for (const { type } of courses) counts.set(type, (counts.get(type) || 0) + 1);
  return [...counts].map(([type, count]) => ({ type, count }));
};

/** The levels of a course become one entry. Short courses and options stay apart. */
export const groupCourses = (courses) => {
  const groups = new Map();
  for (const course of courses) {
    const isLevel = course.variantType === 'level';
    const key = isLevel ? course.name : course._id;
    if (!groups.has(key)) {
      // "Hairdressing (short course)" already says that it is hairdressing
      const title = isLevel || !course.variant ? course.name : course.variant;
      groups.set(key, { key, title, type: course.type, courses: [] });
    }
    groups.get(key).courses.push(course);
  }
  for (const group of groups.values()) {
    group.courses.sort((a, b) => LEVELS.indexOf(a.variant) - LEVELS.indexOf(b.variant));
  }
  return [...groups.values()];
};

/** What the enquiry form calls it, such as "Driving – Motorcycle" */
export const nameGroup = ({ title, type }) => (title.toLowerCase().includes(type.toLowerCase()) ? title : `${type} – ${title}`);
