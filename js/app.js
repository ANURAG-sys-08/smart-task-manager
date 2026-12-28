const STORAGE_KEY = "taskflow_tasks_v1";

// Application State
let tasks = [];
let currentFilter = "all";
let searchQuery = "";

// DOM Elements
const elements = {
  sidebar: document.getElementById("sidebar"),
  sidebarOverlay: document.getElementById("sidebarOverlay"),
  mobileMenuBtn: document.getElementById("mobileMenuBtn"),
  navItems: document.querySelectorAll(".nav-item"),
  pageTitle: document.getElementById("pageTitle"),
  currentDate: document.getElementById("currentDate"),

  // Stats
  statTotal: document.getElementById("statTotal"),
  statCompleted: document.getElementById("statCompleted"),
  statPending: document.getElementById("statPending"),
  statOverdue: document.getElementById("statOverdue"),

  // Sidebar Badges
  badgeAll: document.getElementById("badgeAll"),
  badgePending: document.getElementById("badgePending"),
  badgeCompleted: document.getElementById("badgeCompleted"),
  badgeHigh: document.getElementById("badgeHigh"),
  badgeToday: document.getElementById("badgeToday"),
  badgeOverdue: document.getElementById("badgeOverdue"),

  // Search & List
  searchInput: document.getElementById("searchInput"),
  clearSearchBtn: document.getElementById("clearSearchBtn"),
  resultCount: document.getElementById("resultCount"),
  tasksList: document.getElementById("tasksList"),
  emptyState: document.getElementById("emptyState"),
  emptyTitle: document.getElementById("emptyTitle"),
  emptyMessage: document.getElementById("emptyMessage"),

  // Modal & Form
  taskModal: document.getElementById("taskModal"),
  modalTitle: document.getElementById("modalTitle"),
  openModalBtn: document.getElementById("openModalBtn"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelModalBtn: document.getElementById("cancelModalBtn"),
  taskForm: document.getElementById("taskForm"),
  taskId: document.getElementById("taskId"),
  taskTitle: document.getElementById("taskTitle"),
  taskDescription: document.getElementById("taskDescription"),
  taskPriority: document.getElementById("taskPriority"),
  taskDueDate: document.getElementById("taskDueDate"),
  titleError: document.getElementById("titleError"),

  // Toast
  toastContainer: document.getElementById("toastContainer"),
};

const FILTER_TITLES = {
  all: "All Tasks",
  pending: "Pending Tasks",
  completed: "Completed Tasks",
  high: "High Priority",
  today: "Today",
  overdue: "Overdue",
};

// =========================
// Date Helpers
// =========================
const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const isTaskOverdue = (task) => {
  if (!task.dueDate || task.completed) return false;
  return task.dueDate < getTodayString();
};

const isTaskToday = (task) => {
  if (!task.dueDate) return false;
  return task.dueDate === getTodayString();
};

// =========================
// LocalStorage Helpers
// =========================
const loadTasks = () => {
  try {
    const rawData = localStorage.getItem(STORAGE_KEY);
    if (!rawData) return [];
    const parsed = JSON.parse(rawData);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Invalid LocalStorage data. Resetting tasks.", error);
    return [];
  }
};

const saveTasks = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
};

// Unique ID generator
const generateId = () => {
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
};

// Prevent XSS when injecting user text into template literals
const escapeHtml = (str) => {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

// =========================
// Notifications (Toast)
// =========================
const showToast = (message) => {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  elements.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
};

// =========================
// Filtering & Stats Logic
// =========================
const getFilteredTasks = () => {
  return tasks
    .filter((task) => {
      switch (currentFilter) {
        case "pending":
          return !task.completed;
        case "completed":
          return task.completed;
        case "high":
          return task.priority === "high";
        case "today":
          return isTaskToday(task);
        case "overdue":
          return isTaskOverdue(task);
        default:
          return true;
      }
    })
    .filter((task) =>
      task.title.toLowerCase().includes(searchQuery.toLowerCase().trim())
    );
};

const updateStats = () => {
  const stats = tasks.reduce(
    (acc, task) => {
      acc.total += 1;
      if (task.completed) acc.completed += 1;
      else acc.pending += 1;
      if (task.priority === "high") acc.high += 1;
      if (isTaskToday(task)) acc.today += 1;
      if (isTaskOverdue(task)) acc.overdue += 1;
      return acc;
    },
    { total: 0, completed: 0, pending: 0, high: 0, today: 0, overdue: 0 }
  );

  // Dashboard cards
  elements.statTotal.textContent = stats.total;
  elements.statCompleted.textContent = stats.completed;
  elements.statPending.textContent = stats.pending;
  elements.statOverdue.textContent = stats.overdue;

  // Sidebar badges
  elements.badgeAll.textContent = stats.total;
  elements.badgePending.textContent = stats.pending;
  elements.badgeCompleted.textContent = stats.completed;
  elements.badgeHigh.textContent = stats.high;
  elements.badgeToday.textContent = stats.today;
  elements.badgeOverdue.textContent = stats.overdue;
};

// =========================
// Rendering
// =========================
const renderTasks = () => {
  const filteredTasks = getFilteredTasks();
  elements.pageTitle.textContent = FILTER_TITLES[currentFilter] || "All Tasks";
  elements.resultCount.textContent = `${filteredTasks.length} ${
    filteredTasks.length === 1 ? "task" : "tasks"
  }`;

  if (filteredTasks.length === 0) {
    elements.tasksList.innerHTML = "";
    elements.emptyState.classList.remove("hidden");

    if (searchQuery.trim()) {
      elements.emptyTitle.textContent = "No matching tasks";
      elements.emptyMessage.textContent = `No tasks matched "${searchQuery}". Try a different keyword.`;
    } else {
      elements.emptyTitle.textContent = "No tasks here yet";
      elements.emptyMessage.textContent =
        'Click "+ New Task" to create a task and stay organized.';
    }
    return;
  }

  elements.emptyState.classList.add("hidden");

  elements.tasksList.innerHTML = filteredTasks
    .map((task) => {
      const overdue = isTaskOverdue(task);
      const today = isTaskToday(task);
      let dueClass = "due-badge";
      let dueText = task.dueDate ? formatDisplayDate(task.dueDate) : "";

      if (overdue) {
        dueClass += " overdue";
        dueText = `Overdue · ${dueText}`;
      } else if (today) {
        dueClass += " today";
        dueText = `Today · ${dueText}`;
      }

      return `
        <article class="task-card ${task.completed ? "completed" : ""}" data-id="${task.id}">
          <input
            type="checkbox"
            class="task-checkbox"
            data-action="toggle"
            aria-label="Mark task as ${task.completed ? "pending" : "completed"}"
            ${task.completed ? "checked" : ""}
          />
          <div class="task-body">
            <div class="task-title-row">
              <h3 class="task-title">${escapeHtml(task.title)}</h3>
            </div>
            ${
              task.description
                ? `<p class="task-desc">${escapeHtml(task.description)}</p>`
                : ""
            }
            <div class="task-meta">
              <span class="badge priority-${task.priority}">
                ${task.priority} priority
              </span>
              ${
                dueText
                  ? `<span class="badge ${dueClass}">📅 ${dueText}</span>`
                  : ""
              }
            </div>
          </div>
          <div class="task-actions">
            <button class="icon-btn" data-action="edit" title="Edit task" aria-label="Edit task">✏️</button>
            <button class="icon-btn delete" data-action="delete" title="Delete task" aria-label="Delete task">🗑️</button>
          </div>
        </article>
      `;
    })
    .join("");
};

const refreshUI = () => {
  updateStats();
  renderTasks();
};

// =========================
// Modal Controls
// =========================
const openModal = (taskToEdit = null) => {
  elements.titleError.classList.add("hidden");

  if (taskToEdit) {
    elements.modalTitle.textContent = "Edit Task";
    elements.taskId.value = taskToEdit.id;
    elements.taskTitle.value = taskToEdit.title;
    elements.taskDescription.value = taskToEdit.description || "";
    elements.taskPriority.value = taskToEdit.priority;
    elements.taskDueDate.value = taskToEdit.dueDate || "";
  } else {
    elements.modalTitle.textContent = "Create New Task";
    elements.taskForm.reset();
    elements.taskId.value = "";
    elements.taskPriority.value = "medium";
  }

  elements.taskModal.classList.remove("hidden");
  elements.taskTitle.focus();
};

const closeModal = () => {
  elements.taskModal.classList.add("hidden");
  elements.taskForm.reset();
  elements.taskId.value = "";
  elements.titleError.classList.add("hidden");
};

// =========================
// CRUD Operations
// =========================
const handleFormSubmit = (e) => {
  e.preventDefault();
  const title = elements.taskTitle.value.trim();

  if (!title) {
    elements.titleError.classList.remove("hidden");
    elements.taskTitle.focus();
    return;
  }

  const id = elements.taskId.value;
  const taskData = {
    title,
    description: elements.taskDescription.value.trim(),
    priority: elements.taskPriority.value,
    dueDate: elements.taskDueDate.value,
  };

  if (id) {
    const existingTask = tasks.find((task) => task.id === id);
    if (existingTask) {
      Object.assign(existingTask, taskData);
      showToast("Task updated successfully!");
    }
  } else {
    tasks.unshift({
      id: generateId(),
      ...taskData,
      completed: false,
      createdAt: new Date().toISOString(),
    });
    showToast("Task added successfully!");
  }

  saveTasks();
  closeModal();
  refreshUI();
};

const toggleTaskCompletion = (id) => {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();
  refreshUI();
  showToast(
    task.completed ? "Task marked as completed!" : "Task moved to pending."
  );
};

const deleteTask = (id) => {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  const confirmed = confirm(`Are you sure you want to delete "${task.title}"?`);
  if (!confirmed) return;

  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  refreshUI();
  showToast("Task deleted.");
};

// =========================
// Event Listeners
// =========================
const bindEvents = () => {
  // Open / Close Modal
  elements.openModalBtn.addEventListener("click", () => openModal());
  elements.closeModalBtn.addEventListener("click", closeModal);
  elements.cancelModalBtn.addEventListener("click", closeModal);

  elements.taskModal.addEventListener("click", (e) => {
    if (e.target === elements.taskModal) closeModal();
  });

  // Hide validation error while typing
  elements.taskTitle.addEventListener("input", () => {
    if (elements.taskTitle.value.trim()) {
      elements.titleError.classList.add("hidden");
    }
  });

  // Form submit
  elements.taskForm.addEventListener("submit", handleFormSubmit);

  // Task list delegation (toggle, edit, delete)
  elements.tasksList.addEventListener("click", (e) => {
    const card = e.target.closest(".task-card");
    if (!card) return;
    const id = card.dataset.id;
    const action = e.target.dataset.action;

    if (action === "toggle") toggleTaskCompletion(id);
    if (action === "edit") {
      const task = tasks.find((t) => t.id === id);
      if (task) openModal(task);
    }
    if (action === "delete") deleteTask(id);
  });

  // Sidebar filter navigation
  elements.navItems.forEach((item) => {
    item.addEventListener("click", () => {
      elements.navItems.forEach((btn) => btn.classList.remove("active"));
      item.classList.add("active");
      currentFilter = item.dataset.filter;
      elements.sidebar.classList.remove("open");
      elements.sidebarOverlay.classList.remove("open");
      renderTasks();
    });
  });

  // Dynamic search
  elements.searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    elements.clearSearchBtn.classList.toggle("hidden", !searchQuery);
    renderTasks();
  });

  elements.clearSearchBtn.addEventListener("click", () => {
    searchQuery = "";
    elements.searchInput.value = "";
    elements.clearSearchBtn.classList.add("hidden");
    elements.searchInput.focus();
    renderTasks();
  });

  // Mobile sidebar toggle
  elements.mobileMenuBtn.addEventListener("click", () => {
    elements.sidebar.classList.add("open");
    elements.sidebarOverlay.classList.add("open");
  });

  elements.sidebarOverlay.addEventListener("click", () => {
    elements.sidebar.classList.remove("open");
    elements.sidebarOverlay.classList.remove("open");
  });
};

// =========================
// Initialization
// =========================
const init = () => {
  elements.currentDate.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  tasks = loadTasks();
  bindEvents();
  refreshUI();
};

init();