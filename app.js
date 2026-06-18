/**
 * Google Tasks Clone
 * Core JS Logic & State Management (Multi-List & Settings Upgrades)
 */

// --- Application State ---
let state = {
  tasks: [],
  lists: [], // Array of list objects: { id: string, name: string, icon: string, type: 'default'|'custom' }
  currentTab: 'all', // Active tab ID: 'all', 'finished', or a list ID (e.g. 'default', 'personal')
  activeEditTaskId: null,
  lastDeletedTask: null // Store for Undo functionality
};

// --- DOM Cache ---
const DOM = {
  sidebar: document.getElementById('sidebar'),
  menuToggle: document.getElementById('menu-toggle-btn'),
  themeToggle: document.getElementById('theme-toggle-btn'),
  themeToggleIcon: document.querySelector('#theme-toggle-btn .material-symbols-outlined'),
  themeToggleText: document.querySelector('#theme-toggle-btn span:last-child'),
  settingsBtn: document.getElementById('settings-btn'),
  
  listTabAll: document.getElementById('list-tab-all'),
  listTabFinished: document.getElementById('list-tab-finished'),
  listsGroup: document.getElementById('lists-group'),
  sidebarEditListsBtn: document.getElementById('sidebar-edit-lists-btn'),
  currentListTitle: document.getElementById('current-list-title'),
  
  tasksContainer: document.getElementById('tasks-container'),
  emptyState: document.getElementById('empty-state'),
  activeTasksList: document.getElementById('active-tasks-list'),
  
  completedSection: document.getElementById('completed-section'),
  completedToggle: document.getElementById('completed-toggle'),
  completedCount: document.getElementById('completed-count'),
  completedTasksList: document.getElementById('completed-tasks-list'),
  
  // Quick Add
  quickAddContainer: document.getElementById('quick-add-container'),
  quickAddCollapsed: document.getElementById('quick-add-collapsed'),
  quickAddForm: document.getElementById('quick-add-form'),
  taskInput: document.getElementById('task-input'),
  taskDescInput: document.getElementById('task-desc-input'),
  quickDateBtn: document.getElementById('quick-date-btn'),
  quickDatePicker: document.getElementById('quick-date-picker'),
  quickDateText: document.getElementById('quick-date-text'),
  quickStarBtn: document.getElementById('quick-star-btn'),
  quickStarIcon: document.getElementById('quick-star-icon'),
  quickAddCancel: document.getElementById('quick-add-cancel'),
  quickAddSave: document.getElementById('quick-add-save'),
  
  // Details Drawer
  drawerOverlay: document.getElementById('drawer-overlay'),
  drawer: document.getElementById('details-drawer'),
  drawerClose: document.getElementById('drawer-close'),
  drawerStarBtn: document.getElementById('drawer-star-btn'),
  drawerDeleteBtn: document.getElementById('drawer-delete-btn'),
  drawerTitle: document.getElementById('drawer-title'),
  drawerDescription: document.getElementById('drawer-description'),
  drawerDate: document.getElementById('drawer-date'),
  drawerClearDate: document.getElementById('drawer-clear-date'),
  drawerListSelect: document.getElementById('drawer-list-select'),
  drawerSaveBtn: document.getElementById('drawer-save-btn'),
  
  // Edit Lists Modal
  listModalOverlay: document.getElementById('list-modal-overlay'),
  listModal: document.getElementById('list-modal'),
  listModalClose: document.getElementById('list-modal-close'),
  manageListsList: document.getElementById('manage-lists-list'),
  addListForm: document.getElementById('add-list-form'),
  newListNameInput: document.getElementById('new-list-name-input'),

  // Toasts
  toastContainer: document.getElementById('toast-container')
};

// --- Quick Add Form Temporary State ---
let quickAddState = {
  dueDate: '',
  starred: false
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupTheme();
  setupEventListeners();
  renderSidebarLists();
  render();
});

// --- Theme Management ---
function setupTheme() {
  const savedTheme = localStorage.getItem('google_tasks_theme') || 'light';
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    DOM.themeToggleIcon.textContent = 'light_mode';
    DOM.themeToggleText.textContent = 'Light Mode';
  } else {
    document.body.classList.remove('dark-mode');
    DOM.themeToggleIcon.textContent = 'dark_mode';
    DOM.themeToggleText.textContent = 'Dark Mode';
  }
}

function toggleTheme() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('google_tasks_theme', isDark ? 'dark' : 'light');
  DOM.themeToggleIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
  DOM.themeToggleText.textContent = isDark ? 'Light Mode' : 'Dark Mode';
  showToast(isDark ? 'Dark theme enabled' : 'Light theme enabled');
}

// --- Data Persistence ---
function loadData() {
  // Load Lists
  const savedLists = localStorage.getItem('google_tasks_lists_v2');
  if (savedLists) {
    try {
      state.lists = JSON.parse(savedLists);
    } catch (e) {
      console.error("Failed to parse lists, seeding defaults", e);
      seedDefaultLists();
    }
  } else {
    seedDefaultLists();
  }

  // Load Tasks
  const savedTasks = localStorage.getItem('google_tasks_list_v2');
  if (savedTasks) {
    try {
      state.tasks = JSON.parse(savedTasks);
      
      // Ensure all tasks have a listId (migration from v1)
      state.tasks.forEach(task => {
        if (!task.listId) {
          task.listId = 'default';
        }
      });
    } catch (e) {
      console.error("Failed to parse tasks, seeding defaults", e);
      seedDefaultTasks();
    }
  } else {
    seedDefaultTasks();
  }
}

function seedDefaultLists() {
  state.lists = [
    { id: 'default', name: 'Default', icon: 'home', type: 'default' },
    { id: 'personal', name: 'Personal', icon: 'person', type: 'custom' },
    { id: 'shopping', name: 'Shopping', icon: 'shopping_cart', type: 'custom' },
    { id: 'wishlist', name: 'Wishlist', icon: 'favorite', type: 'custom' },
    { id: 'work', name: 'Work', icon: 'work', type: 'custom' }
  ];
  saveLists();
}

function seedDefaultTasks() {
  state.tasks = [
    {
      id: '1',
      title: 'Welcome to Google Tasks! 📝',
      description: 'This is a premium task manager clone. Try completing this task by clicking the checkbox.',
      dueDate: new Date().toISOString().split('T')[0],
      completed: false,
      starred: false,
      listId: 'default'
    },
    {
      id: '2',
      title: 'Personal task example 🏃‍♂️',
      description: 'Tasks can be categorized in different lists to keep them organized.',
      dueDate: '',
      completed: false,
      starred: false,
      listId: 'personal'
    },
    {
      id: '3',
      title: 'Shopping checklist 🛒',
      description: 'Pick up milk, eggs, and bread.',
      dueDate: '',
      completed: false,
      starred: false,
      listId: 'shopping'
    },
    {
      id: '4',
      title: 'Work assignment 💼',
      description: 'Complete project documentation and push to GitHub.',
      dueDate: '',
      completed: false,
      starred: true,
      listId: 'work'
    }
  ];
  saveTasks();
}

function saveTasks() {
  localStorage.setItem('google_tasks_list_v2', JSON.stringify(state.tasks));
}

function saveLists() {
  localStorage.setItem('google_tasks_lists_v2', JSON.stringify(state.lists));
}

function saveData() {
  saveTasks();
  saveLists();
}

// --- Helpers ---
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

function formatDateDisplay(dateString) {
  if (!dateString) return '';
  
  // Parse date as local time to prevent timezone shift issues
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Strip hours
  today.setHours(0,0,0,0);
  tomorrow.setHours(0,0,0,0);
  date.setHours(0,0,0,0);

  if (date.getTime() === today.getTime()) {
    return 'Today';
  } else if (date.getTime() === tomorrow.getTime()) {
    return 'Tomorrow';
  }

  // Format e.g., "Jun 24" or "Jun 24, 2026"
  const options = { month: 'short', day: 'numeric' };
  if (date.getFullYear() !== today.getFullYear()) {
    options.year = 'numeric';
  }
  return date.toLocaleDateString('en-US', options);
}

function isOverdue(dateString, completed) {
  if (!dateString || completed) return false;
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0,0,0,0);
  date.setHours(0,0,0,0);
  return date < today;
}

// --- Render Operations ---
function renderSidebarLists() {
  DOM.listsGroup.innerHTML = '';
  
  state.lists.forEach(list => {
    const btn = document.createElement('button');
    btn.className = `nav-item ${state.currentTab === list.id ? 'active' : ''}`;
    btn.dataset.listId = list.id;
    btn.innerHTML = `
      <span class="material-symbols-outlined">${list.icon || 'format_list_bulleted'}</span>
      <span>${escapeHtml(list.name)}</span>
    `;
    
    btn.addEventListener('click', () => {
      selectList(list.id);
      if (window.innerWidth <= 768) {
        DOM.sidebar.classList.remove('open');
      }
    });
    
    DOM.listsGroup.appendChild(btn);
  });
}

function selectList(listId) {
  state.currentTab = listId;
  closeDetailsDrawer();
  
  // Toggle system lists
  DOM.listTabAll.classList.toggle('active', listId === 'all');
  DOM.listTabFinished.classList.toggle('active', listId === 'finished');
  
  renderSidebarLists();
  render();
}

function render() {
  DOM.activeTasksList.innerHTML = '';
  DOM.completedTasksList.innerHTML = '';

  // Determine Title & Filter tasks
  let filteredTasks = [];
  
  if (state.currentTab === 'all') {
    filteredTasks = state.tasks;
    DOM.currentListTitle.textContent = 'All List';
  } else if (state.currentTab === 'finished') {
    filteredTasks = state.tasks.filter(t => t.completed);
    DOM.currentListTitle.textContent = 'Finished Tasks';
  } else {
    const activeList = state.lists.find(l => l.id === state.currentTab);
    DOM.currentListTitle.textContent = activeList ? activeList.name : 'My Tasks';
    filteredTasks = state.tasks.filter(t => t.listId === state.currentTab);
  }

  let activeTasks = [];
  let completedTasks = [];

  if (state.currentTab === 'finished') {
    // In finished tab, show all completed tasks directly in the main list
    activeTasks = filteredTasks;
    completedTasks = [];
  } else {
    activeTasks = filteredTasks.filter(t => !t.completed);
    completedTasks = filteredTasks.filter(t => t.completed);
  }

  // Handle Empty State
  const showEmptyState = (state.currentTab === 'finished' ? activeTasks.length === 0 : filteredTasks.length === 0);
  if (showEmptyState) {
    DOM.emptyState.style.display = 'flex';
    DOM.activeTasksList.style.display = 'none';
    DOM.completedSection.style.display = 'none';
    
    if (state.currentTab === 'finished') {
      DOM.emptyState.querySelector('h2').textContent = 'No finished tasks';
      DOM.emptyState.querySelector('p').textContent = 'Completed tasks will show up here.';
    } else {
      DOM.emptyState.querySelector('h2').textContent = 'All clear!';
      DOM.emptyState.querySelector('p').textContent = 'Tasks you add will appear here.';
    }
  } else {
    DOM.emptyState.style.display = 'none';
    DOM.activeTasksList.style.display = 'flex';
    
    // Render Active / Uncompleted Tasks
    activeTasks.forEach(task => {
      DOM.activeTasksList.appendChild(createTaskElement(task));
    });

    // Render Completed Tasks Accordion
    if (completedTasks.length > 0) {
      DOM.completedSection.style.display = 'block';
      DOM.completedCount.textContent = completedTasks.length;
      completedTasks.forEach(task => {
        DOM.completedTasksList.appendChild(createTaskElement(task));
      });
    } else {
      DOM.completedSection.style.display = 'none';
    }
  }
}

function createTaskElement(task) {
  const li = document.createElement('li');
  // Check completion styling
  li.className = `task-item ${task.completed ? 'completed-item' : ''} ${state.activeEditTaskId === task.id ? 'active-edit' : ''}`;
  li.dataset.id = task.id;

  // Due Date Badge
  let badgeHTML = '';
  if (task.dueDate) {
    const overdue = isOverdue(task.dueDate, task.completed);
    const dateFormatted = formatDateDisplay(task.dueDate);
    
    // Find list title for Context if viewing 'All List' or 'Finished'
    let listBadgeHTML = '';
    if (state.currentTab === 'all' || state.currentTab === 'finished') {
      const listObj = state.lists.find(l => l.id === task.listId);
      if (listObj) {
        listBadgeHTML = `
          <div class="badge">
            <span class="material-symbols-outlined">folder</span>
            <span>${escapeHtml(listObj.name)}</span>
          </div>
        `;
      }
    }

    badgeHTML = `
      <div class="badge ${overdue ? 'overdue' : ''}">
        <span class="material-symbols-outlined">event</span>
        <span>${dateFormatted}${overdue ? ' (Overdue)' : ''}</span>
      </div>
      ${listBadgeHTML}
    `;
  } else if (state.currentTab === 'all' || state.currentTab === 'finished') {
    const listObj = state.lists.find(l => l.id === task.listId);
    if (listObj) {
      badgeHTML = `
        <div class="badge">
          <span class="material-symbols-outlined">folder</span>
          <span>${escapeHtml(listObj.name)}</span>
        </div>
      `;
    }
  }

  // Description Sneak Peek
  const descHTML = task.description ? `<p class="task-desc-text">${escapeHtml(task.description)}</p>` : '';
  const badgesContainerHTML = badgeHTML ? `<div class="task-badges">${badgeHTML}</div>` : '';

  li.innerHTML = `
    <div class="checkbox-container">
      <input type="checkbox" class="custom-checkbox" ${task.completed ? 'checked' : ''} aria-label="Mark completed">
      <span class="checkmark"></span>
    </div>
    <div class="task-content-wrapper">
      <span class="task-title-text">${escapeHtml(task.title)}</span>
      ${descHTML}
      ${badgesContainerHTML}
    </div>
    <button class="star-toggle-btn ${task.starred ? 'starred' : ''}" aria-label="Star Task">
      <span class="material-symbols-outlined">star</span>
    </button>
  `;

  // Bind checkbox toggle complete
  const checkbox = li.querySelector('.custom-checkbox');
  checkbox.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleTaskComplete(task.id);
  });

  // Toggle star
  const starBtn = li.querySelector('.star-toggle-btn');
  starBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleTaskStar(task.id);
  });

  // Open details drawer
  li.addEventListener('click', () => {
    openDetailsDrawer(task.id);
  });

  return li;
}

function escapeHtml(unsafe) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// --- Task Actions ---
function addTask(title, description, dueDate, starred) {
  // Determine correct list target
  let targetListId = state.currentTab;
  if (state.currentTab === 'all' || state.currentTab === 'finished') {
    targetListId = 'default'; // Fallback
  }

  const newTask = {
    id: generateId(),
    title: title.trim(),
    description: description.trim(),
    dueDate: dueDate,
    completed: false,
    starred: starred,
    listId: targetListId
  };
  
  state.tasks.unshift(newTask);
  saveTasks();
  render();
  
  const listName = state.lists.find(l => l.id === targetListId)?.name || 'list';
  showToast(`Task added to "${listName}"`);
}

function updateTask(id, updatedFields) {
  state.tasks = state.tasks.map(task => {
    if (task.id === id) {
      return { ...task, ...updatedFields };
    }
    return task;
  });
  saveTasks();
  render();
}

function deleteTask(id) {
  const taskToDeleteIndex = state.tasks.findIndex(t => t.id === id);
  if (taskToDeleteIndex !== -1) {
    state.lastDeletedTask = {
      task: state.tasks[taskToDeleteIndex],
      index: taskToDeleteIndex
    };
    state.tasks.splice(taskToDeleteIndex, 1);
    saveTasks();
    
    if (state.activeEditTaskId === id) {
      closeDetailsDrawer();
    }
    
    render();
    showToast('Task deleted', true);
  }
}

function undoDelete() {
  if (state.lastDeletedTask) {
    const { task, index } = state.lastDeletedTask;
    state.tasks.splice(index, 0, task);
    state.lastDeletedTask = null;
    saveTasks();
    render();
    showToast('Task restored');
  }
}

function toggleTaskComplete(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    const newCompletedState = !task.completed;
    updateTask(id, { completed: newCompletedState });
    
    if (newCompletedState) {
      showToast('Task marked completed');
    } else {
      showToast('Task marked active');
    }
  }
}

function toggleTaskStar(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    updateTask(id, { starred: !task.starred });
  }
}

// --- Quick Add Panel Interactions ---
function expandQuickAdd() {
  DOM.quickAddCollapsed.style.display = 'none';
  DOM.quickAddForm.style.display = 'flex';
  DOM.quickAddContainer.style.borderRadius = 'var(--radius-m)';
  DOM.taskInput.focus();
}

function collapseQuickAdd() {
  DOM.quickAddForm.reset();
  DOM.quickAddCollapsed.style.display = 'flex';
  DOM.quickAddForm.style.display = 'none';
  DOM.quickAddContainer.style.borderRadius = 'var(--radius-xl)';
  
  quickAddState.dueDate = '';
  quickAddState.starred = false;
  DOM.quickDateText.textContent = 'Set date';
  DOM.quickDateBtn.classList.remove('active');
  DOM.quickStarBtn.classList.remove('active');
  DOM.quickStarIcon.textContent = 'star';
  DOM.quickAddSave.disabled = true;
  
  DOM.taskDescInput.rows = 1;
}

// --- Details Drawer Management ---
function openDetailsDrawer(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;

  state.activeEditTaskId = id;
  
  // UI highlight in list
  document.querySelectorAll('.task-item').forEach(item => {
    item.classList.remove('active-edit');
    if (item.dataset.id === id) {
      item.classList.add('active-edit');
    }
  });

  // Populate drawer content
  DOM.drawerTitle.value = task.title;
  DOM.drawerDescription.value = task.description || '';
  DOM.drawerDate.value = task.dueDate || '';
  updateDrawerDateClearBtn();
  updateDrawerStarBtnState(task.starred);

  // Populate list dropdown in drawer
  DOM.drawerListSelect.innerHTML = '';
  state.lists.forEach(list => {
    const option = document.createElement('option');
    option.value = list.id;
    option.textContent = list.name;
    option.selected = (list.id === task.listId);
    DOM.drawerListSelect.appendChild(option);
  });

  // Open drawer overlay
  DOM.drawerOverlay.classList.add('open');
  DOM.drawer.classList.add('open');
}

function closeDetailsDrawer() {
  state.activeEditTaskId = null;
  document.querySelectorAll('.task-item').forEach(item => item.classList.remove('active-edit'));
  DOM.drawerOverlay.classList.remove('open');
  DOM.drawer.classList.remove('open');
}

function saveDrawerData() {
  if (state.activeEditTaskId) {
    const title = DOM.drawerTitle.value.trim();
    if (!title) {
      showToast('Task title cannot be empty');
      return;
    }
    
    updateTask(state.activeEditTaskId, {
      title: title,
      description: DOM.drawerDescription.value.trim(),
      dueDate: DOM.drawerDate.value,
      listId: DOM.drawerListSelect.value
    });
    
    closeDetailsDrawer();
    showToast('Changes saved');
  }
}

function updateDrawerStarBtnState(starred) {
  if (starred) {
    DOM.drawerStarBtn.classList.add('starred');
    DOM.drawerStarBtn.style.color = 'var(--color-star)';
    DOM.drawerStarBtn.querySelector('.material-symbols-outlined').textContent = 'star';
    DOM.drawerStarBtn.querySelector('.material-symbols-outlined').style.fontVariationSettings = "'FILL' 1";
  } else {
    DOM.drawerStarBtn.classList.remove('starred');
    DOM.drawerStarBtn.style.color = '';
    DOM.drawerStarBtn.querySelector('.material-symbols-outlined').textContent = 'star';
    DOM.drawerStarBtn.querySelector('.material-symbols-outlined').style.fontVariationSettings = "'FILL' 0";
  }
}

function updateDrawerDateClearBtn() {
  if (DOM.drawerDate.value) {
    DOM.drawerClearDate.style.display = 'flex';
  } else {
    DOM.drawerClearDate.style.display = 'none';
  }
}

// --- Edit Lists Modal Operations ---
function openListModal() {
  renderManageLists();
  DOM.listModalOverlay.classList.add('open');
  DOM.listModal.classList.add('open');
}

function closeListModal() {
  DOM.listModalOverlay.classList.remove('open');
  DOM.listModal.classList.remove('open');
  DOM.newListNameInput.value = '';
}

function renderManageLists() {
  DOM.manageListsList.innerHTML = '';
  
  state.lists.forEach(list => {
    const li = document.createElement('li');
    li.className = 'manage-list-item';
    
    const isDefault = (list.id === 'default');
    
    li.innerHTML = `
      <input type="text" class="manage-list-item-title-input" value="${escapeHtml(list.name)}" ${isDefault ? 'disabled' : ''} aria-label="Rename List">
      <div class="manage-list-item-actions">
        ${!isDefault ? `
          <button class="icon-button delete-list-btn" title="Delete list">
            <span class="material-symbols-outlined">delete</span>
          </button>
        ` : '<span style="font-size:12px; color:var(--color-outline); padding-right:8px;">Default</span>'}
      </div>
    `;

    // Handle inline rename
    const nameInput = li.querySelector('.manage-list-item-title-input');
    nameInput.addEventListener('change', () => {
      const newName = nameInput.value.trim();
      if (newName) {
        renameList(list.id, newName);
      } else {
        nameInput.value = list.name;
      }
    });

    // Handle delete click
    if (!isDefault) {
      const deleteBtn = li.querySelector('.delete-list-btn');
      deleteBtn.addEventListener('click', () => {
        deleteList(list.id);
      });
    }

    DOM.manageListsList.appendChild(li);
  });
}

function addList(name) {
  const cleanName = name.trim();
  if (!cleanName) return;

  // Check duplicate name
  const exists = state.lists.some(l => l.name.toLowerCase() === cleanName.toLowerCase());
  if (exists) {
    showToast('A list with this name already exists');
    return;
  }

  const newList = {
    id: generateId(),
    name: cleanName,
    icon: 'format_list_bulleted',
    type: 'custom'
  };

  state.lists.push(newList);
  saveLists();
  renderSidebarLists();
  renderManageLists();
  showToast(`List "${cleanName}" created`);
}

function renameList(id, newName) {
  state.lists = state.lists.map(list => {
    if (list.id === id) {
      return { ...list, name: newName };
    }
    return list;
  });
  saveLists();
  renderSidebarLists();
  render();
  showToast('List renamed');
}

function deleteList(id) {
  const listObj = state.lists.find(l => l.id === id);
  if (!listObj) return;

  // Move tasks in deleted list to Default
  let movedCount = 0;
  state.tasks = state.tasks.map(task => {
    if (task.listId === id) {
      movedCount++;
      return { ...task, listId: 'default' };
    }
    return task;
  });

  // Remove list
  state.lists = state.lists.filter(l => l.id !== id);
  saveData();

  // If deleted list was active, route back to default
  if (state.currentTab === id) {
    selectList('default');
  } else {
    renderSidebarLists();
    render();
  }

  renderManageLists();
  
  if (movedCount > 0) {
    showToast(`List deleted. ${movedCount} task(s) moved to "Default" list.`);
  } else {
    showToast('List deleted');
  }
}

// --- Toast System ---
function showToast(message, showUndo = false) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  
  const textSpan = document.createElement('span');
  textSpan.textContent = message;
  toast.appendChild(textSpan);

  if (showUndo) {
    const undoBtn = document.createElement('button');
    undoBtn.className = 'toast-action';
    undoBtn.textContent = 'Undo';
    undoBtn.addEventListener('click', () => {
      undoDelete();
      toast.remove();
    });
    toast.appendChild(undoBtn);
  }

  DOM.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(12px)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// --- Event Listeners Setup ---
function setupEventListeners() {
  // Theme Toggle
  DOM.themeToggle.addEventListener('click', toggleTheme);

  // Settings Button Trigger (Placeholder as requested, details later)
  DOM.settingsBtn.addEventListener('click', () => {
    showToast('Settings panel will be configured in the next update!');
  });

  // Navigation (System Fixed Lists: All List)
  DOM.listTabAll.addEventListener('click', () => {
    selectList('all');
    if (window.innerWidth <= 768) {
      DOM.sidebar.classList.remove('open');
    }
  });

  // Navigation (System Fixed Lists: Finished)
  DOM.listTabFinished.addEventListener('click', () => {
    selectList('finished');
    if (window.innerWidth <= 768) {
      DOM.sidebar.classList.remove('open');
    }
  });

  // Mobile Menu Toggling
  DOM.menuToggle.addEventListener('click', () => {
    DOM.sidebar.classList.toggle('open');
  });

  // Click outside sidebar to close on mobile
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768) {
      if (!DOM.sidebar.contains(e.target) && !DOM.menuToggle.contains(e.target) && DOM.sidebar.classList.contains('open')) {
        DOM.sidebar.classList.remove('open');
      }
    }
  });

  // Completed Section Accordion Toggle
  DOM.completedToggle.addEventListener('click', () => {
    const expanded = DOM.completedToggle.getAttribute('aria-expanded') === 'true';
    DOM.completedToggle.setAttribute('aria-expanded', !expanded);
  });

  // --- Quick Add Interactions ---
  DOM.quickAddCollapsed.addEventListener('click', (e) => {
    e.stopPropagation();
    expandQuickAdd();
  });

  DOM.taskInput.addEventListener('input', () => {
    DOM.quickAddSave.disabled = !DOM.taskInput.value.trim();
  });

  DOM.taskDescInput.addEventListener('input', () => {
    DOM.taskDescInput.rows = 1;
    const lines = Math.min(4, Math.floor(DOM.taskDescInput.scrollHeight / 20));
    DOM.taskDescInput.rows = lines || 1;
  });

  DOM.quickDatePicker.addEventListener('change', () => {
    if (DOM.quickDatePicker.value) {
      quickAddState.dueDate = DOM.quickDatePicker.value;
      DOM.quickDateText.textContent = formatDateDisplay(quickAddState.dueDate);
      DOM.quickDateBtn.classList.add('active');
    } else {
      quickAddState.dueDate = '';
      DOM.quickDateText.textContent = 'Set date';
      DOM.quickDateBtn.classList.remove('active');
    }
  });

  DOM.quickStarBtn.addEventListener('click', () => {
    quickAddState.starred = !quickAddState.starred;
    if (quickAddState.starred) {
      DOM.quickStarBtn.classList.add('active');
      DOM.quickStarIcon.textContent = 'star_rate';
    } else {
      DOM.quickStarBtn.classList.remove('active');
      DOM.quickStarIcon.textContent = 'star';
    }
  });

  DOM.quickAddCancel.addEventListener('click', (e) => {
    e.preventDefault();
    collapseQuickAdd();
  });

  document.addEventListener('click', (e) => {
    if (!DOM.quickAddContainer.contains(e.target) && DOM.quickAddForm.style.display === 'flex') {
      collapseQuickAdd();
    }
  });

  DOM.quickAddForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = DOM.taskInput.value.trim();
    const description = DOM.taskDescInput.value.trim();
    if (title) {
      addTask(title, description, quickAddState.dueDate, quickAddState.starred);
      collapseQuickAdd();
    }
  });

  // --- Drawer Interactions ---
  DOM.drawerClose.addEventListener('click', closeDetailsDrawer);
  DOM.drawerOverlay.addEventListener('click', closeDetailsDrawer);
  
  DOM.drawerStarBtn.addEventListener('click', () => {
    if (state.activeEditTaskId) {
      const task = state.tasks.find(t => t.id === state.activeEditTaskId);
      if (task) {
        const nextStarred = !task.starred;
        updateTask(state.activeEditTaskId, { starred: nextStarred });
        updateDrawerStarBtnState(nextStarred);
      }
    }
  });

  DOM.drawerDeleteBtn.addEventListener('click', () => {
    if (state.activeEditTaskId) {
      deleteTask(state.activeEditTaskId);
    }
  });

  DOM.drawerDate.addEventListener('change', () => {
    updateDrawerDateClearBtn();
  });

  DOM.drawerClearDate.addEventListener('click', () => {
    DOM.drawerDate.value = '';
    updateDrawerDateClearBtn();
  });

  DOM.drawerSaveBtn.addEventListener('click', saveDrawerData);

  DOM.drawerTitle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveDrawerData();
    }
  });

  // --- Edit Lists Modal Listeners ---
  DOM.sidebarEditListsBtn.addEventListener('click', () => {
    openListModal();
    if (window.innerWidth <= 768) {
      DOM.sidebar.classList.remove('open');
    }
  });

  DOM.listModalClose.addEventListener('click', closeListModal);
  DOM.listModalOverlay.addEventListener('click', closeListModal);

  DOM.addListForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = DOM.newListNameInput.value.trim();
    if (name) {
      addList(name);
      DOM.newListNameInput.value = '';
    }
  });
}
