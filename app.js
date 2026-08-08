// Focus Flow App State Management
document.addEventListener('DOMContentLoaded', () => {
    // State
    let tasks = [];
    let currentFilter = 'all';
    let searchQuery = '';
    let currentSort = 'newest';

    // DOM Elements Cache
    const todoForm = document.getElementById('todo-form');
    const todoInput = document.getElementById('todo-input');
    const todoCategory = document.getElementById('todo-category');
    const todoPriority = document.getElementById('todo-priority');
    const todoDate = document.getElementById('todo-date');
    const formError = document.getElementById('form-error');
    
    const searchInput = document.getElementById('search-input');
    const filterTabs = document.querySelectorAll('.filter-tab');
    const sortSelect = document.getElementById('sort-select');
    
    const todoList = document.getElementById('todo-list');
    const emptyState = document.getElementById('empty-state');
    
    const currentDateEl = document.getElementById('current-date');
    const progressPercent = document.getElementById('progress-percent');
    const progressFill = document.getElementById('progress-fill');
    const progressStats = document.getElementById('progress-stats');
    
    const tasksCount = document.getElementById('tasks-count');
    const clearCompletedBtn = document.getElementById('clear-completed-btn');

    // Initialize App
    function init() {
        // Load data from Local Storage
        const savedTasks = localStorage.getItem('focus_flow_tasks');
        if (savedTasks) {
            try {
                tasks = JSON.parse(savedTasks);
            } catch (e) {
                console.error("Error parsing tasks from local storage", e);
                tasks = [];
            }
        }
        
        // Setup Date display
        setupDateWidget();
        
        // Add Event Listeners
        todoForm.addEventListener('submit', handleAddTask);
        searchInput.addEventListener('input', handleSearch);
        sortSelect.addEventListener('change', handleSortChange);
        clearCompletedBtn.addEventListener('click', handleClearCompleted);
        
        filterTabs.forEach(tab => {
            tab.addEventListener('click', handleFilterChange);
        });

        // Focus text input initially
        todoInput.focus();

        // Render initial view
        render();
    }

    // Date display setup
    function setupDateWidget() {
        const today = new Date();
        const optionsDay = { weekday: 'long' };
        const optionsDate = { month: 'short', day: 'numeric', year: 'numeric' };
        
        currentDateEl.querySelector('.day-name').textContent = today.toLocaleDateString('en-US', optionsDay);
        currentDateEl.querySelector('.date-detail').textContent = today.toLocaleDateString('en-US', optionsDate);
        
        // Set minimum date selector value to today
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        todoDate.min = `${yyyy}-${mm}-${dd}`;
    }

    // CRUD: Add Task
    function handleAddTask(e) {
        e.preventDefault();
        const text = todoInput.value.trim();
        
        // Simple Form Validation
        if (!text) {
            showError("Task content cannot be blank.");
            return;
        }

        // Hide any previous errors
        hideError();

        const newTask = {
            id: String(Date.now()),
            text: text,
            completed: false,
            category: todoCategory.value,
            priority: todoPriority.value,
            dueDate: todoDate.value || null,
            createdAt: Date.now()
        };

        tasks.unshift(newTask);
        saveTasks();
        
        // Reset form inputs (excluding dropdown preferences)
        todoInput.value = '';
        todoDate.value = '';
        todoInput.focus();

        render();
    }

    // CRUD: Toggle Complete
    function toggleTaskComplete(id) {
        tasks = tasks.map(task => {
            if (task.id === id) {
                return { ...task, completed: !task.completed };
            }
            return task;
        });
        saveTasks();
        render();
    }

    // CRUD: Edit Task Text
    function editTaskText(id, newText) {
        if (!newText.trim()) return;
        
        tasks = tasks.map(task => {
            if (task.id === id) {
                return { ...task, text: newText.trim() };
            }
            return task;
        });
        saveTasks();
        render();
    }

    // CRUD: Delete Task
    function deleteTask(id, listItemElement) {
        // Trigger deletion animation first
        listItemElement.classList.add('deleting');
        
        // Wait for slide-out animation to complete, then remove
        listItemElement.addEventListener('animationend', () => {
            tasks = tasks.filter(task => task.id !== id);
            saveTasks();
            render();
        }, { once: true });
    }

    // CRUD: Clear Completed
    function handleClearCompleted() {
        tasks = tasks.filter(task => !task.completed);
        saveTasks();
        render();
    }

    // Local Storage Helpers
    function saveTasks() {
        localStorage.setItem('focus_flow_tasks', JSON.stringify(tasks));
    }

    // Validation Feedback UI Helpers
    function showError(message) {
        formError.textContent = message;
        formError.classList.add('visible');
        todoInput.classList.add('invalid');
        todoInput.focus();
    }

    function hideError() {
        formError.textContent = '';
        formError.classList.remove('visible');
        todoInput.classList.remove('invalid');
    }

    // Search and Filters Handlers
    function handleSearch(e) {
        searchQuery = e.target.value.toLowerCase();
        render();
    }

    function handleFilterChange(e) {
        filterTabs.forEach(tab => tab.classList.remove('active'));
        e.target.classList.add('active');
        
        currentFilter = e.target.getAttribute('data-filter');
        render();
    }

    function handleSortChange(e) {
        currentSort = e.target.value;
        render();
    }

    // Date formatting helper
    function formatDateDisplay(dateString) {
        if (!dateString) return '';
        const d = new Date(dateString);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    // Helper to evaluate overdue status
    function isOverdue(dateString, isCompleted) {
        if (!dateString || isCompleted) return false;
        
        const today = new Date();
        today.setHours(0,0,0,0);
        
        const dueDate = new Date(dateString);
        dueDate.setHours(0,0,0,0);
        
        return dueDate < today;
    }

    // Rendering Pipeline
    function render() {
        // 1. Filter Tasks
        let filteredTasks = tasks.filter(task => {
            const matchesSearch = task.text.toLowerCase().includes(searchQuery);
            
            if (currentFilter === 'active') {
                return matchesSearch && !task.completed;
            } else if (currentFilter === 'completed') {
                return matchesSearch && task.completed;
            }
            return matchesSearch;
        });

        // 2. Sort Tasks
        filteredTasks.sort((a, b) => {
            if (currentSort === 'oldest') {
                return a.createdAt - b.createdAt;
            } else if (currentSort === 'priority') {
                const priorityWeight = { high: 3, medium: 2, low: 1 };
                return priorityWeight[b.priority] - priorityWeight[a.priority];
            } else if (currentSort === 'due-date') {
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                return new Date(a.dueDate) - new Date(b.dueDate);
            }
            // default newest first
            return b.createdAt - a.createdAt;
        });

        // 3. Render Empty State vs. Tasks
        if (filteredTasks.length === 0) {
            emptyState.style.display = 'flex';
            todoList.style.display = 'none';
        } else {
            emptyState.style.display = 'none';
            todoList.style.display = 'flex';
        }

        // Clear list contents
        todoList.innerHTML = '';

        // 4. Generate Task Elements
        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `todo-item ${task.completed ? 'completed' : ''}`;
            li.setAttribute('data-id', task.id);

            // Left segment (Checkbox + Details)
            const leftDiv = document.createElement('div');
            leftDiv.className = 'todo-item-left';

            // Custom Checkbox
            const checkboxLabel = document.createElement('label');
            checkboxLabel.className = 'checkbox-wrapper';
            
            const checkboxInput = document.createElement('input');
            checkboxInput.type = 'checkbox';
            checkboxInput.className = 'checkbox-hidden';
            checkboxInput.checked = task.completed;
            checkboxInput.addEventListener('change', () => toggleTaskComplete(task.id));

            const customSpan = document.createElement('span');
            customSpan.className = 'checkbox-custom';
            // Checked indicator SVG icon
            customSpan.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            `;

            checkboxLabel.appendChild(checkboxInput);
            checkboxLabel.appendChild(customSpan);
            leftDiv.appendChild(checkboxLabel);

            // Task Content details
            const detailsWrapper = document.createElement('div');
            detailsWrapper.className = 'todo-details-wrapper';

            const textContainer = document.createElement('div');
            textContainer.className = 'todo-text-container';

            const textSpan = document.createElement('span');
            textSpan.className = 'todo-text';
            textSpan.textContent = task.text;
            
            // Double click task content to trigger inline editing
            textSpan.addEventListener('dblclick', () => startEditing(task.id, textSpan, detailsWrapper));

            textContainer.appendChild(textSpan);
            detailsWrapper.appendChild(textContainer);

            // Badges row
            const metaDiv = document.createElement('div');
            metaDiv.className = 'todo-meta';

            // Priority Badge
            const priorityBadge = document.createElement('span');
            priorityBadge.className = `badge priority-badge-${task.priority}`;
            priorityBadge.textContent = task.priority;
            metaDiv.appendChild(priorityBadge);

            // Category Badge
            const categoryBadge = document.createElement('span');
            categoryBadge.className = `badge category-badge-${task.category}`;
            categoryBadge.textContent = task.category;
            metaDiv.appendChild(categoryBadge);

            // Due Date Badge (if present)
            if (task.dueDate) {
                const dateBadge = document.createElement('span');
                const overdue = isOverdue(task.dueDate, task.completed);
                dateBadge.className = `date-badge ${overdue ? 'overdue' : ''}`;
                
                const calendarIcon = `
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                `;
                
                dateBadge.innerHTML = `${calendarIcon} <span>${formatDateDisplay(task.dueDate)}${overdue ? ' (Overdue)' : ''}</span>`;
                metaDiv.appendChild(dateBadge);
            }

            detailsWrapper.appendChild(metaDiv);
            leftDiv.appendChild(detailsWrapper);
            li.appendChild(leftDiv);

            // Right segment (Action Controls)
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'todo-actions';

            // Edit Action Button
            const editBtn = document.createElement('button');
            editBtn.className = 'btn-action btn-action-edit';
            editBtn.setAttribute('aria-label', 'Edit task');
            editBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
            `;
            editBtn.addEventListener('click', () => startEditing(task.id, textSpan, detailsWrapper));

            // Delete Action Button
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn-action btn-action-delete';
            deleteBtn.setAttribute('aria-label', 'Delete task');
            deleteBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
            `;
            deleteBtn.addEventListener('click', () => deleteTask(task.id, li));

            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(deleteBtn);
            li.appendChild(actionsDiv);

            // Append item to container
            todoList.appendChild(li);
        });

        // 5. Update Daily Metrics & Stats Panel
        updateStats();
    }

    // Inline edit action trigger
    function startEditing(id, textSpan, detailsWrapper) {
        // Check if editing is already active for this task
        if (detailsWrapper.querySelector('.edit-input')) return;
        
        const originalText = textSpan.textContent;
        const parentContainer = textSpan.parentNode;
        
        // Hide standard text layout
        textSpan.style.display = 'none';

        // Create edit field input
        const editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'edit-input';
        editInput.value = originalText;
        
        // Append input and focus
        parentContainer.appendChild(editInput);
        editInput.focus();

        // Save action helper
        function finishEditing() {
            const updatedText = editInput.value.trim();
            if (updatedText && updatedText !== originalText) {
                editTaskText(id, updatedText);
            } else {
                // Restore previous state if input is empty or unchanged
                textSpan.style.display = '';
                editInput.remove();
            }
        }

        // Listen for actions
        editInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                finishEditing();
            } else if (e.key === 'Escape') {
                textSpan.style.display = '';
                editInput.remove();
            }
        });

        editInput.addEventListener('blur', () => {
            finishEditing();
        });
    }

    // Performance & Stats Counter Updates
    function updateStats() {
        const total = tasks.length;
        const completed = tasks.filter(task => task.completed).length;
        const active = total - completed;

        // Progress Percent
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        progressPercent.textContent = `${percent}%`;
        progressFill.style.width = `${percent}%`;

        // Progress Text Label
        progressStats.textContent = `${completed} of ${total} tasks completed`;

        // Footer Summary Stats
        tasksCount.textContent = `${active} ${active === 1 ? 'task' : 'tasks'} left`;

        // Enable or disable Clear Completed action button
        clearCompletedBtn.disabled = completed === 0;
    }

    // Run application
    init();
});
