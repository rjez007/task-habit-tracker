# Cadence — Task Manager & Habit Tracker

A clean, local-first task manager and habit tracker built with **React, TypeScript, and Vite**. Track daily tasks with priorities and subtasks, build lasting habits with streaks and a GitHub-style activity heatmap, and keep full control of your data with `localStorage` persistence and JSON export/import.

**Live App (GitHub Pages):** https://rjez007.github.io/task-habit-tracker/

## Features

- **Overview Dashboard**
  - Today's habit progress ring, open/overdue task counts, longest active streak, and 7-day consistency score
  - One-click Today's Habits check-ins and Focus Tasks list
  - Interactive 14-day Habits vs. Tasks completion bar chart
  - Tasks-by-category completion breakdown and 16-week combined habit heatmap
- **Task Manager**
  - Inline quick-add bar (title, priority, category, due date) and full task editor modal
  - Subtask checklists, custom categories, relative due-date badges (Today / Tomorrow / Overdue)
  - Filter by status (`Active`, `All`, `Overdue`, `Done`), priority, category, or search text, plus smart sorting
  - Undoable delete & bulk Clear Completed actions
- **Habit Tracker**
  - Interactive rolling 7-day check-in grid
  - Current streak, longest streak, weekly goal progress, and 30-day completion rate per habit
  - 16-week contribution heatmap with aggregate or single-habit inspection (click squares to edit historical dates)
- **Local-First Storage & Backup**
  - Automatic persistence in browser `localStorage`
  - One-click **JSON Export** and validated **JSON Import** (Replace or Merge modes)
- **Theme & Ergonomics**
  - Light & dark themes with system preference detection and zero flash on reload
  - Responsive layout (desktop sidebar + mobile bottom navigation)
  - Keyboard shortcuts: `1`/`2`/`3` switch views, `N` new task, `H` new habit, `D` toggle theme

## Local Development

```bash
npm install
npm run dev
```

### Build & Lint

```bash
npm run lint
npm run build
npm run preview
```

## GitHub Pages Deployment

Deployment is automated via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Every push to `main` builds the production bundle (`dist/`) and publishes it directly to GitHub Pages.
