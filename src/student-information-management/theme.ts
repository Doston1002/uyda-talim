import { SimUserRole } from './contexts/SimAuthContext';

export interface SimRoleTheme {
  label: string;
  description: string;
  gradient: string;
  gradientHover: string;
  lightBg: string;
  badge: string;
  ring: string;
  dot: string;
  navActive: string;
  iconBg: string;
}

export const simRoleThemes: Record<SimUserRole, SimRoleTheme> = {
  admin: {
    label: 'Administrator',
    description: 'Barcha maktablar va direktorlarni boshqarish',
    gradient: 'from-indigo-600 to-purple-600',
    gradientHover: 'hover:from-indigo-700 hover:to-purple-700',
    lightBg: 'from-indigo-50 via-purple-50 to-white',
    badge: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    ring: 'focus:ring-indigo-500',
    dot: 'bg-indigo-500',
    navActive: 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md',
    iconBg: 'bg-gradient-to-br from-indigo-600 to-purple-600',
  },
  direktor: {
    label: 'Direktor',
    description: "Maktab o'quvchilarini boshqarish",
    gradient: 'from-blue-600 to-indigo-600',
    gradientHover: 'hover:from-blue-700 hover:to-indigo-700',
    lightBg: 'from-gray-50 via-blue-50/30 to-white',
    badge: 'bg-gray-100 text-blue-700 border-gray-200',
    ring: 'focus:ring-blue-500',
    dot: 'bg-blue-600',
    navActive: 'bg-gray-900 text-white shadow-md',
    iconBg: 'bg-blue-600',
  },
};

export function getSimRoleTheme(role?: SimUserRole): SimRoleTheme {
  return simRoleThemes[role ?? 'direktor'];
}
