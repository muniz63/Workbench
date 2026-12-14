import React, { useState, useEffect } from 'react';
import {
  Home,
  CheckSquare,
  Edit3,
  Calendar,
  FileText,
  BarChart3,
  FileSpreadsheet,
  Wrench,
  Settings,
  Lock,
  ChevronDown,
  LogOut,
  Download
} from 'lucide-react';
import { useTimer } from '../../contexts/TimerContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { PWAInstallModal } from '../Common/PWAInstallModal';
import type { UserProfile } from '../../types';

interface LeftSidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  tasks?: Array<{ id: string; completed: boolean }>;
  focusHours?: number;
  focusGoalHours?: number;
  onLock?: () => void;
  currentUser?: UserProfile | null;
  onOpenSettings?: () => void;
  onLogout?: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeView,
  setActiveView,
  tasks = [],
  focusHours = 0,
  focusGoalHours = 5,
  onLock,
  currentUser,
  onOpenSettings,
  onLogout,
}) => {
  const { remainingSeconds, isRunning } = useTimer();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const { isInstallable, isStandalone, isIOS, showGuideModal, setShowGuideModal, installApp } = usePWAInstall();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showUserMenu && !(e.target as HTMLElement).closest('.left-sidebar-user-menu-container')) {
        setShowUserMenu(false);
      }
    };
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, [showUserMenu]);

  const pendingCount = tasks.filter((t) => !t.completed).length;

  const timerBadge = isRunning
    ? `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, '0')}`
    : undefined;

  const menuGroups = [
    {
      label: '工作',
      items: [
        { id: 'dashboard', label: '首页', icon: Home },
        { id: 'todos', label: '待办事项', icon: CheckSquare, badge: pendingCount > 0 ? String(pendingCount) : undefined },
        { id: 'reports', label: '工作日报', icon: FileText },
        { id: 'statistics', label: '周报', icon: BarChart3 },
      ],
    },
    {
      label: '记录',
      items: [
        { id: 'notes', label: '快速记录', icon: Edit3 },
        { id: 'calendar', label: '日程', icon: Calendar },
        { id: 'files', label: '文件', icon: FileSpreadsheet },
      ],
    },
    {
      label: '其他',
      items: [
        { id: 'tools', label: '工具', icon: Wrench, badge: timerBadge },
        { id: 'settings', label: '设置', icon: Settings },
      ],
    },
  ];

  const focusPercent = focusGoalHours > 0
    ? Math.min(100, Math.round((focusHours / focusGoalHours) * 100))
    : 0;

  return (
    <aside className="w-[204px] h-screen bg-[#EEEFF1] text-[#1C1D21] border-r border-[rgba(28,29,33,0.08)] flex flex-col flex-shrink-0 select-none px-3 py-5 z-20">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-2 mb-6">
        <img src="/logo.svg" alt="个人工作台" className="w-[34px] h-[34px] rounded-[8px] flex-shrink-0" />
        <div className="min-w-0">
          <div className="text-[15px] font-semibold tracking-tight text-[#1C1D21] truncate leading-tight">个人工作台</div>
        </div>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex flex-col">
        {menuGroups.map((group) => (
          <div key={group.label} className="mb-4 last:mb-0">
            <div className="px-2.5 mb-1.5 text-[11px] tracking-[0.06em] text-[#6B7280]">{group.label}</div>
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveView(item.id)}
                    className={`w-full min-h-9 flex items-center justify-between px-2.5 py-2 rounded-[9px] text-[13.5px] cursor-pointer ${
                      isActive
                        ? 'bg-[rgba(28,29,33,0.07)] text-[#1C1D21] font-semibold'
                        : 'text-[#43474F] hover:bg-[rgba(28,29,33,0.05)] hover:text-[#1C1D21] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        size={17}
                        strokeWidth={isActive ? 2.1 : 1.8}
                        className={isActive ? 'text-[#5E6AD2]' : 'text-[#6B7280]'}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className="text-[11.5px] font-semibold text-[#D97706]"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="flex-1" />

      {/* PWA Install */}
      {!isStandalone && (
        <button
          type="button"
          onClick={installApp}
          className="w-full min-h-9 flex items-center justify-between px-2.5 py-2 mb-3 rounded-[9px] text-[12.5px] bg-white/60 hover:bg-white text-[#43474F] border border-[rgba(28,29,33,0.09)] font-medium cursor-pointer"
          title="将工作台安装为独立桌面/手机应用"
        >
          <span className="flex items-center gap-2">
            <Download size={14} />
            <span>安装为桌面应用</span>
          </span>
          <span className="text-[10px] text-[#6B7280] font-mono font-bold">PWA</span>
        </button>
      )}

      {/* Focus + User */}
      <div className="border-t border-[rgba(28,29,33,0.09)] pt-3.5 relative left-sidebar-user-menu-container">
        <div className="px-2">
          <div className="flex items-center justify-between text-[11.5px] text-[#6B7280]">
            <span>今日专注</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>{focusPercent}%</span>
          </div>
          <div className="text-[19px] font-semibold text-[#1C1D21] mt-1 mb-2" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {focusHours} <span className="text-[12px] font-medium text-[#6B7280]">/ {focusGoalHours} 小时</span>
          </div>
          <div className="h-1 rounded-full bg-[rgba(28,29,33,0.1)] overflow-hidden">
            <div className="h-full rounded-full bg-[#5E6AD2]" style={{ width: `${focusPercent}%` }} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-3.5 px-1">
          <div
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer select-none"
            title="个人选项"
          >
            <div className="w-8 h-8 rounded-full bg-[#5E6AD2] text-white flex items-center justify-center text-[13px] font-semibold overflow-hidden flex-shrink-0 ring-1 ring-white/20">
              {currentUser?.avatar_url && !avatarBroken ? (
                <img
                  src={currentUser.avatar_url.replace('/uploads/avatars/presets/', '/avatars/presets/')}
                  alt={currentUser.username}
                  className="w-full h-full object-cover"
                  onError={() => setAvatarBroken(true)}
                />
              ) : (
                <span>{currentUser?.username ? currentUser.username.slice(0, 1) : '用'}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-[#1C1D21] truncate leading-tight">
                {currentUser?.username || '用户'}
              </div>
            </div>
            <ChevronDown
              size={13}
              className={`text-[#6B7280] transition-transform duration-200 flex-shrink-0 ${showUserMenu ? 'rotate-180' : ''}`}
            />
          </div>

          {onLock && (
            <button
              type="button"
              onClick={onLock}
              className="flex items-center gap-1 min-h-8 py-1 px-2 rounded-lg hover:bg-[rgba(28,29,33,0.06)] text-[#6B7280] hover:text-[#1C1D21] text-[12.5px] font-medium cursor-pointer flex-shrink-0"
              title="锁定工作台"
            >
              <Lock size={13} className="flex-shrink-0" />
              <span>锁定</span>
            </button>
          )}
        </div>

        {/* Upward Dropdown Menu */}
        {showUserMenu && (
          <div className="absolute left-0 bottom-full mb-2 w-full bg-[#FFFFFF] border border-[rgba(28,29,33,0.08)] rounded-2xl shadow-[0_16px_44px_-12px_rgba(28,29,33,0.22)] py-2 z-50 animate-fade-in">
            <div className="px-3.5 py-2 border-b border-[rgba(28,29,33,0.08)] mb-1">
              <div className="text-[14px] font-semibold text-[#1C1D21] truncate">
                {currentUser?.username || '未登录'}
              </div>
              <div className="text-[12px] text-[#6B7280]">个人空间</div>
            </div>
            {!isStandalone && (
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  installApp();
                }}
                className="w-full min-h-9 px-3.5 py-2 text-[14px] text-left text-[#5E6AD2] hover:bg-[#F1F2F4] flex items-center gap-2.5 cursor-pointer font-medium"
              >
                <Download size={15} />
                <span>安装为独立应用</span>
              </button>
            )}
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  onOpenSettings();
                }}
                className="w-full min-h-9 px-3.5 py-2 text-[14px] text-left text-[#1C1D21] hover:bg-[#F1F2F4] flex items-center gap-2.5 cursor-pointer"
              >
                <Settings size={15} />
                <span>个人设置</span>
              </button>
            )}
            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  setShowUserMenu(false);
                  onLogout();
                }}
                className="w-full min-h-9 px-3.5 py-2 text-[14px] text-left text-[#D64545] hover:bg-[#F1F2F4] flex items-center gap-2.5 cursor-pointer"
              >
                <LogOut size={15} />
                <span>退出登录</span>
              </button>
            )}
          </div>
        )}
      </div>

      <PWAInstallModal
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        isIOS={isIOS}
        onNativeInstall={installApp}
        isInstallable={isInstallable}
      />
    </aside>
  );
};

export default LeftSidebar;
