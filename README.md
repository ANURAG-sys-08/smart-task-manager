# TaskFlow — Smart Task Manager Web Application

A clean, modern, and responsive **Smart Task Manager** built with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** using browser **LocalStorage** for persistence. Inspired by SaaS productivity tools like Todoist and Linear, it requires no frameworks, backend, or external libraries.

## Features

- **Task Management (Full CRUD):** Add, edit, and delete tasks (with confirmation), set title, description, priority (`Low`, `Medium`, `High`), and due date, and toggle completion status.
- **Live Dashboard Statistics:** Automatically updates **Total Tasks**, **Completed**, **Pending**, and **Overdue** counts as well as sidebar badges.
- **Multi-View Filtering:** Switch between **All Tasks**, **Pending**, **Completed**, **High Priority**, **Today**, and **Overdue**.
- **Real-Time Search:** Dynamically filter tasks by title while typing, with a quick clear button.
- **LocalStorage Persistence:** Saves and restores tasks across refreshes, with safe `try...catch` and `Array.isArray()` handling for missing or corrupted data.
- **UX & Safety Details:** Input validation (prevents empty titles), unique ID generation, XSS-safe HTML escaping (`escapeHtml`), event delegation, toast notifications, empty states, and a responsive mobile sidebar.

## Project Structure

```text
smart-task-manager/
├── index.html
├── css/
│   └── style.css
└── js/
    └── app.js
