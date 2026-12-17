import { useColorMode } from '@chakra-ui/react';
import { ReactNode } from 'react';
import { useRouter } from 'next/router';
import { useSimAuth } from '../contexts/SimAuthContext';
import { getSimRoleTheme } from '../theme';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  LogOut,
  GraduationCap,
  UserCog,
  LucideIcon,
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  currentPage: 'dashboard' | 'students' | 'add' | 'direktorlar';
  onNavigate: (page: 'dashboard' | 'students' | 'add' | 'direktorlar') => void;
}

type MenuId = LayoutProps['currentPage'];

interface MenuItem {
  id: MenuId;
  label: string;
  icon: LucideIcon;
}

function getUserInitial(email?: string) {
  if (!email) return '?';
  return email.charAt(0).toUpperCase();
}

export function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  const { user, logout } = useSimAuth();
  const router = useRouter();
  const { colorMode } = useColorMode();
  const isDark = colorMode === 'dark';
  const theme = getSimRoleTheme(user?.role);

  const handleLogout = () => {
    logout();
    router.push('/auth');
  };

  const menuItems: MenuItem[] =
    user?.role === 'admin'
      ? [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'students', label: "O'quvchilar", icon: Users },
          { id: 'direktorlar', label: 'Direktorlar', icon: UserCog },
        ]
      : [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'students', label: "O'quvchilar", icon: Users },
          { id: 'add', label: "Qo'shish", icon: UserPlus },
        ];

  const renderNavButton = (item: MenuItem, compact = false) => {
    const Icon = item.icon;
    const isActive = currentPage === item.id;

    if (compact) {
      return (
        <button
          key={item.id}
          onClick={() => onNavigate(item.id)}
          className={`
            flex-1 flex flex-col items-center justify-center gap-1.5 min-h-[72px] px-3 py-3 rounded-xl font-semibold text-xs sm:text-sm transition-all duration-200
            ${
              isActive
                ? `bg-gradient-to-r ${theme.gradient} text-xs text-gray-500 shadow-md`
                : isDark
                  ? 'text-xs text-gray-500 bg-gray-800 hover:bg-gray-700'
                  : 'text-gray-600 bg-white hover:bg-gray-50'
            }
          `}
        >
          <span
            className={`flex items-center justify-center w-10 h-10 rounded-xl ${
              isActive ? 'bg-white/20' : isDark ? 'bg-gray-700' : 'bg-gray-100'
            }`}
          >
            <Icon className="w-5 h-5" />
          </span>
          <span className="whitespace-nowrap">{item.label}</span>
        </button>
      );
    }

    return (
      <button
        key={item.id}
        onClick={() => onNavigate(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`
          group relative inline-flex items-center gap-4 px-5 py-2.5 rounded-xl font-semibold text-[15px] transition-all duration-200
          ${
            isActive
              ? ` ${theme.gradient} `
              : isDark
                ? ''
                : ''
          }
        `}
      >
        <span
          className={`flex items-center justify-center w-9 h-9${
            isActive
              ? 'bg-gray-100'
              : isDark
                ? ' '
                : ' '
          }`}
        >
          <Icon className="w-[18px] h-[18px]" />
        </span>
        <span className="whitespace-nowrap">{item.label}</span>
      </button>
    );
  };

  return (
    <div className={`sim-app min-h-screen bg-gradient-to-br ${theme.lightBg}`}>
      <header className="fixed top-0 left-0 right-0 z-50 h-[10vh] min-h-[72px] bg-white border-b border-gray-200">
        <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3 lg:w-[300px]">
            <div className={`w-12 h-12 sm:w-14 sm:h-14 ${theme.iconBg} rounded-2xl flex items-center justify-center shadow-md`}>
              <GraduationCap className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-semibold text-gray-500">Boshqaruv paneli</p>
              <h1 className="text-lg sm:text-xl font-bold text-blue-700 leading-tight">
                Inklyuziv Ta&apos;lim
              </h1>
              <span className={`inline-flex mt-1 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${theme.badge}`}>
                {theme.label}
              </span>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-full ${theme.iconBg} flex items-center justify-center text-white font-bold shadow-sm`}>
                {getUserInitial(user?.email)}
              </div>
              <div className="max-w-[190px]">
                <p className="text-sm font-semibold text-gray-800 truncate">{theme.label}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 h-12 px-4 rounded-xl bg-gray-50 border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <LogOut className="w-[18px] h-[18px]" />
              Chiqish
            </button>
          </div>

          <button
            onClick={handleLogout}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl text-red-600 bg-red-50 border border-red-100"
            aria-label="Chiqish"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <aside className="hidden lg:block fixed left-0 top-[10vh] bottom-0 z-40 w-[300px] bg-gray-50 border-r border-gray-200">
        <div className="px-5 pt-8">
          <p className="text-lg font-semibold text-gray-700 mb-4">Boshqaruv</p>
          <div className="space-y-2">
            {menuItems.map(item => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                aria-current={currentPage === item.id ? 'page' : undefined}
                className={`w-full h-14 px-4 rounded-xl flex items-center gap-3 text-[15px] font-semibold transition-colors ${
                  currentPage === item.id
                    ? user?.role === 'admin'
                      ? 'bg-blue-50 text-blue-700 border border-blue-100'
                      : 'bg-gray-900 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${currentPage === item.id ? 'bg-white/10' : 'bg-gray-100'}`}>
                  <item.icon className="w-[18px] h-[18px]" />
                </span>
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <nav className="lg:hidden fixed left-0 right-0 bottom-0 z-50 px-2 pb-2 pt-2 bg-white border-t border-gray-200">
        <div className="grid grid-cols-3 gap-2">
          {menuItems.slice(0, 3).map(item => renderNavButton(item, true))}
        </div>
      </nav>

      <main className="pt-[10vh] lg:pl-[300px] min-h-screen">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-8">
          {children}
        </div>
      </main>
    </div>
  );
}
