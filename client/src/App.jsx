import { useEffect, useMemo, useState } from 'react';
import { taskApi } from './api';

  const initialFormState = {
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    dueDateDate: '',
    dueDateTime: '',
  };

const statusLabels = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  done: 'Done',
};

const priorityLabels = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(initialFormState);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('updatedAt');

  function getLocalDateISO(date = new Date()) {
    const d = new Date(date);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function getLocalTimeHHMM(date = new Date()) {
    const d = new Date(date);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function formatDateTimeForDisplay(value) {
    return new Date(value).toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  async function loadTasks() {
    setLoading(true);
    setError('');

    try {
      const data = await taskApi.list({ status: filterStatus === 'all' ? '' : filterStatus, sortBy });
      setTasks(data.tasks || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, [filterStatus, sortBy]);

  const taskSummary = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.status === 'done').length;
    const active = total - completed;
    return { total, completed, active };
  }, [tasks]);

  function validateForm() {
    if (!form.title.trim()) {
      return 'Task title is required.';
    }

    if (form.title.trim().length < 3) {
      return 'Task title must be at least 3 characters.';
    }

    if (form.dueDateDate || form.dueDateTime) {
      if (!form.dueDateDate || !form.dueDateTime) {
        return 'Both due date and time are required.';
      }

      const combined = new Date(`${form.dueDateDate}T${form.dueDateTime}`);
      if (Number.isNaN(combined.getTime())) {
        return 'Due date and time must be valid.';
      }

      if (combined.getTime() < Date.now()) {
        return 'Due date and time cannot be in the past.';
      }
    }

    return '';
  }

  function resetForm() {
    setForm(initialFormState);
    setEditingId(null);
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const validationMessage = validateForm();
    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    setFormError('');

    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate:
        form.dueDateDate && form.dueDateTime
          ? new Date(`${form.dueDateDate}T${form.dueDateTime}`).toISOString()
          : null,
    };

    try {
      if (editingId) {
        await taskApi.update(editingId, payload);
      } else {
        await taskApi.create(payload);
      }

      resetForm();
      await loadTasks();
    } catch (submitError) {
      setFormError(submitError.message);
    }
  }

  function handleEdit(task) {
    console.log('handleEdit called for', task && task._id);
    setEditingId(task._id);
    setForm({
      title: task.title || '',
      description: task.description || '',
      status: task.status || 'todo',
      priority: task.priority || 'medium',
      dueDateDate: task.dueDate ? getLocalDateISO(task.dueDate) : '',
      dueDateTime: task.dueDate ? getLocalTimeHHMM(task.dueDate) : '',
    });
    setFormError('');
  }

  async function handleDelete(id) {
    const confirmation = window.confirm('Delete this task?');
    if (!confirmation) {
      return;
    }

    try {
      await taskApi.remove(id);
      await loadTasks();
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  async function handleQuickStatusChange(task, status) {
    try {
      await taskApi.update(task._id, { ...task, status });
      await loadTasks();
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function handleMarkCompleted(task) {
    try {
      await taskApi.complete(task._id);
      await loadTasks();
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  return (
    <div className="app-shell">
      <main className="dashboard">
        <section className="hero-card">
          <div>
            <p className="eyebrow">COLL-EDGE CONNECT</p>
            <h1>Task Tracker</h1>
            <p className="hero-copy">
              A responsive MERN app for managing tasks with live CRUD updates, filtering, and MongoDB persistence.
            </p>
          </div>

          <div className="stats-row">
            <article className="stat-card">
              <span>Total</span>
              <strong>{taskSummary.total}</strong>
            </article>
            <article className="stat-card">
              <span>Active</span>
              <strong>{taskSummary.active}</strong>
            </article>
            <article className="stat-card">
              <span>Done</span>
              <strong>{taskSummary.completed}</strong>
            </article>
          </div>
        </section>

        <section className="content-grid">
          <form className="panel form-panel" onSubmit={handleSubmit}>
            <div className="panel-header">
              <div>
                <p className="panel-kicker">Task form</p>
                <h2>{editingId ? 'Update task' : 'Create task'}</h2>
              </div>
              {editingId ? (
                <button type="button" className="ghost-button" onClick={resetForm}>
                  Cancel edit
                </button>
              ) : null}
            </div>

            <label>
              Title
              <input
                type="text"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="Plan sprint backlog"
              />
            </label>

            <label>
              Description
              <textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Add any extra context or acceptance criteria"
                rows="4"
              />
            </label>

            <div className="form-grid">
              <label>
                Status
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </label>

              <label>
                Priority
                <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>

            <div className="form-grid">
              <label>
                Due date
                <input
                  type="date"
                  value={form.dueDateDate}
                  onChange={(event) => setForm({ ...form, dueDateDate: event.target.value })}
                  min={getLocalDateISO()}
                />
              </label>

              <label>
                Due time
                <input
                  type="time"
                  value={form.dueDateTime}
                  onChange={(event) => setForm({ ...form, dueDateTime: event.target.value })}
                  min={form.dueDateDate === getLocalDateISO() ? getLocalTimeHHMM() : undefined}
                />
              </label>
            </div>

            {formError ? <p className="error-text">{formError}</p> : null}

            <button className="primary-button" type="submit">
              {editingId ? 'Save changes' : 'Add task'}
            </button>
          </form>

          <section className="panel list-panel">
            <div className="panel-header">
              <div>
                <p className="panel-kicker">Task list</p>
                <h2>Manage tasks</h2>
              </div>
              <button type="button" className="ghost-button" onClick={loadTasks}>
                Refresh
              </button>
            </div>

            <div className="toolbar">
              <label>
                Filter
                <select value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)}>
                  <option value="all">All</option>
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </label>

              <label>
                Sort by
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                  <option value="updatedAt">Recently updated</option>
                  <option value="createdAt">Recently created</option>
                  <option value="dueDate">Due date</option>
                  <option value="priority">Priority</option>
                </select>
              </label>
            </div>

            {loading ? <p className="empty-state">Loading tasks...</p> : null}
            {error ? <p className="error-banner">{error}</p> : null}

            {!loading && tasks.length === 0 ? (
              <div className="empty-state">
                <h3>No tasks yet</h3>
                <p>Create your first task to start tracking work.</p>
              </div>
            ) : null}

            <div className="task-list">
              {tasks.map((task) => (
                <article className="task-card" key={task._id}>
                  <div className="task-header">
                    <div>
                      <h3>{task.title}</h3>
                      <p>{task.description || 'No description provided.'}</p>
                    </div>
                    <span className={`status-pill status-${task.status}`}>{statusLabels[task.status] || task.status}</span>
                  </div>

                  <div className="task-meta">
                    <span>Priority: {priorityLabels[task.priority] || task.priority}</span>
                    <span>Due: {task.dueDate ? formatDateTimeForDisplay(task.dueDate) : 'No date'}</span>
                    {task.overdue ? <span className="status-pill status-overdue">Overdue</span> : null}
                  </div>

                  <div className="task-actions">
                    <select value={task.status} onChange={(event) => handleQuickStatusChange(task, event.target.value)}>
                      <option value="todo">To Do</option>
                      <option value="in-progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                    {task.status !== 'done' ? (
                      <button type="button" className="success-button" onClick={() => handleMarkCompleted(task)}>
                        Mark as completed
                      </button>
                    ) : (
                      <button type="button" className="success-button" disabled>
                        Completed
                      </button>
                    )}
                    <button type="button" className="secondary-button" onClick={() => handleEdit(task)}>
                      Edit
                    </button>
                    <button type="button" className="danger-button" onClick={() => handleDelete(task._id)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}

export default App;
