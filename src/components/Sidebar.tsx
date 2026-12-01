import {
  CheckSquare,
  Database,
  Flame,
  LayoutDashboard,
  Moon,
  Plus,
  Sun,
  Check,
} from 'lucide-react';
import type { ThemeMode, ViewTab } from '../types';

interface SidebarProps {
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
  activeTaskCount: number;
  todayHabitsDone: number;
  totalHabits: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenDataModal: () => void;
  onOpenNewTask: () => void;
  onOpenNewHabit: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  activeTaskCount,
  todayHabitsDone,
  totalHabits,
  theme,
  onToggleTheme,
  onOpenDataModal,
  onOpenNewTask,
  onOpenNewHabit,
}: SidebarProps) {
  const navItems: {
    id: ViewTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string;
    shortcut: string;
  }[] = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, shortcut: '1' },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: CheckSquare,
      badge: String(activeTaskCount),
      shortcut: '2',
    },
    {
      id: 'habits',
      label: 'Habits',
      icon: Flame,
      badge: `${todayHabitsDone}/${totalHabits}`,
      shortcut: '3',
    },
  ];

  return (
    <>
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <Check size={17} strokeWidth={2.75} />
          </div>
          <div>
            <div className="brand-name">Cadence</div>
            <div className="brand-sub">Tasks &amp; Habits</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                className={`nav-item${isActive ? ' active' : ''}`}
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="nav-item-left">
                  <Icon size={17} className="nav-icon" />
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span className="nav-badge">{item.badge}</span>
                ) : (
                  <span className="shortcut-hint">{item.shortcut}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-section-label">Quick Create</div>
        <div className="sidebar-quick-actions">
          <button
            id="sidebar-new-task"
            type="button"
            className="nav-item"
            onClick={onOpenNewTask}
          >
            <span className="nav-item-left">
              <Plus size={16} />
              <span>New Task</span>
            </span>
            <span className="shortcut-hint">N</span>
          </button>
          <button
            id="sidebar-new-habit"
            type="button"
            className="nav-item"
            onClick={onOpenNewHabit}
          >
            <span className="nav-item-left">
              <Plus size={16} />
              <span>New Habit</span>
            </span>
            <span className="shortcut-hint">H</span>
          </button>
        </div>

        <div className="sidebar-footer">
          <button
            id="sidebar-data-backup"
            type="button"
            className="nav-item"
            onClick={onOpenDataModal}
          >
            <span className="nav-item-left">
              <Database size={16} />
              <span>Backup &amp; Data</span>
            </span>
          </button>
          <button
            id="sidebar-theme-toggle"
            type="button"
            className="nav-item"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            <span className="nav-item-left">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </span>
            <span className="shortcut-hint">D</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div className="brand-mark" aria-hidden="true" style={{ width: 26, height: 26 }}>
            <Check size={15} strokeWidth={2.75} />
          </div>
          <span className="brand-name">Cadence</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            id="mobile-data-backup"
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onOpenDataModal}
            aria-label="Backup and import data"
          >
            <Database size={17} />
          </button>
          <button
            id="mobile-theme-toggle"
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn${isActive ? ' active' : ''}`}
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
