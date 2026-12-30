// src/utils/courseTypes.js
// Icon and colours for each course type. Admins can add types, so anything not
// listed here gets the plain style.
import {
  BookOpen,
  Car,
  Cpu,
  Droplets,
  HardHat,
  HeartPulse,
  Scissors,
  Shirt,
  Sparkles,
  Utensils,
  Zap,
} from 'lucide-react';

const style = (icon, badge, panel, iconText) => ({ icon, badge, panel, iconText });

const STYLES = {
  Driving: style(Car, 'bg-red-100 text-red-600', 'bg-red-50', 'text-red-600'),
  Plumbing: style(Droplets, 'bg-blue-100 text-blue-600', 'bg-blue-50', 'text-blue-600'),
  Electrical: style(Zap, 'bg-yellow-100 text-yellow-600', 'bg-yellow-50', 'text-yellow-600'),
  Computer: style(Cpu, 'bg-purple-100 text-purple-600', 'bg-purple-50', 'text-purple-600'),
  Caregiving: style(HeartPulse, 'bg-pink-100 text-pink-600', 'bg-pink-50', 'text-pink-600'),
  Masonry: style(HardHat, 'bg-orange-100 text-orange-600', 'bg-orange-50', 'text-orange-600'),
  'Tailoring & Dressmaking': style(Shirt, 'bg-teal-100 text-teal-600', 'bg-teal-50', 'text-teal-600'),
  Hairdressing: style(Scissors, 'bg-indigo-100 text-indigo-600', 'bg-indigo-50', 'text-indigo-600'),
  'Beauty Therapy': style(Sparkles, 'bg-pink-100 text-pink-600', 'bg-pink-50', 'text-pink-600'),
  Cosmetology: style(Scissors, 'bg-purple-100 text-purple-600', 'bg-purple-50', 'text-purple-600'),
  'Food & Beverage': style(Utensils, 'bg-green-100 text-green-600', 'bg-green-50', 'text-green-600'),
  'Baking & Pastry': style(Utensils, 'bg-yellow-100 text-yellow-600', 'bg-yellow-50', 'text-yellow-600'),
};

const DEFAULT_STYLE = style(BookOpen, 'bg-gray-100 text-gray-600', 'bg-gray-50', 'text-gray-600');

export const getCourseTypeStyle = (courseType) => STYLES[courseType] || DEFAULT_STYLE;
