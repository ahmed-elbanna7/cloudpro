import { useEffect, useState } from 'react'
import { useAuth } from '../AuthContext'
import api from '../api'
import styles from './Dashboard.module.css'

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    dueDate: task?.dueDate ? task.dueDate.split('T')[0] : ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await onSave({
        title: form.title,
        description: form.description || null,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null
      })
      onClose()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <h2>{task ? 'Edit Task' : 'New Task'}</h2>
        <form onSubmit={handleSubmit} className={styles.modalForm}>
          <div className={styles.field}>
            <label>Title *</label>
            <input
              value={form.title}
              onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              placeholder="What needs to be done?"
              required
            />
          </div>
          <div className={styles.field}>
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="Add details..."
              rows={3}
            />
          </div>
          <div className={styles.field}>
            <label>Due Date</label>
            <input
              type="date"
              value={form.dueDate}
              onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))}
            />
          </div>
          {error && <p className="error">{error}</p>}
          <div className={styles.modalActions}>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Saving...' : task ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const isOverdue = task.dueDate && !task.isCompleted && new Date(task.dueDate) < new Date()
  const formatDate = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <div className={`${styles.taskCard} ${task.isCompleted ? styles.completed : ''}`}>
      <button
        className={`${styles.checkbox} ${task.isCompleted ? styles.checked : ''}`}
        onClick={() => onToggle(task.id)}
        title={task.isCompleted ? 'Mark incomplete' : 'Mark complete'}
      >
        {task.isCompleted && '✓'}
      </button>

      <div className={styles.taskBody}>
        <p className={styles.taskTitle}>{task.title}</p>
        {task.description && <p className={styles.taskDesc}>{task.description}</p>}
        {task.dueDate && (
          <span className={`${styles.dueDate} ${isOverdue ? styles.overdue : ''}`}>
            {isOverdue ? '⚠ ' : '📅 '}
            {formatDate(task.dueDate)}
          </span>
        )}
      </div>

      <div className={styles.taskActions}>
        <button className={styles.iconBtn} onClick={() => onEdit(task)} title="Edit">✏️</button>
        <button className={`${styles.iconBtn} ${styles.deleteBtn}`} onClick={() => onDelete(task.id)} title="Delete">🗑</button>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // null | 'new' | taskObject
  const [filter, setFilter] = useState('all') // all | active | completed

  useEffect(() => {
    fetchTasks()
  }, [])

  const fetchTasks = async () => {
    try {
      const res = await api.get('/tasks')
      setTasks(res.data)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async data => {
    const res = await api.post('/tasks', data)
    setTasks(p => [res.data, ...p])
  }

  const handleUpdate = task => async data => {
    const res = await api.put(`/tasks/${task.id}`, data)
    setTasks(p => p.map(t => t.id === task.id ? res.data : t))
  }

  const handleToggle = async id => {
    const res = await api.patch(`/tasks/${id}/toggle`)
    setTasks(p => p.map(t => t.id === id ? res.data : t))
  }

  const handleDelete = async id => {
    if (!confirm('Delete this task?')) return
    await api.delete(`/tasks/${id}`)
    setTasks(p => p.filter(t => t.id !== id))
  }

  const filtered = tasks.filter(t =>
    filter === 'all' ? true :
    filter === 'active' ? !t.isCompleted :
    t.isCompleted
  )

  const stats = {
    total: tasks.length,
    completed: tasks.filter(t => t.isCompleted).length,
    active: tasks.filter(t => !t.isCompleted).length
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.logo}>✦</span>
          <span className={styles.logoText}>Task Manager</span>
        </div>
        <div className={styles.headerRight}>
          <span className={styles.userName}>{user?.name}</span>
          <button className="btn-ghost" onClick={logout}>Sign out</button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.topRow}>
          <div>
            <h2 className={styles.greeting}>Good to see you, {user?.name?.split(' ')[0]} 👋</h2>
            <p className={styles.statsText}>
              {stats.completed}/{stats.total} tasks completed · {stats.active} remaining
            </p>
          </div>
          <button className="btn-primary" onClick={() => setModal('new')}>+ New Task</button>
        </div>

        <div className={styles.filters}>
          {['all', 'active', 'completed'].map(f => (
            <button
              key={f}
              className={`${styles.filterBtn} ${filter === f ? styles.activeFilter : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              <span className={styles.filterCount}>
                {f === 'all' ? stats.total : f === 'active' ? stats.active : stats.completed}
              </span>
            </button>
          ))}
        </div>

        <div className={styles.taskList}>
          {loading ? (
            <p className={styles.empty}>Loading tasks...</p>
          ) : filtered.length === 0 ? (
            <div className={styles.empty}>
              <p>No {filter !== 'all' ? filter : ''} tasks yet.</p>
              {filter === 'all' && (
                <button className="btn-primary" onClick={() => setModal('new')} style={{ marginTop: '1rem' }}>
                  Create your first task
                </button>
              )}
            </div>
          ) : (
            filtered.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onEdit={t => setModal(t)}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>
      </main>

      {modal && (
        <TaskModal
          task={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSave={modal === 'new' ? handleCreate : handleUpdate(modal)}
        />
      )}
    </div>
  )
}
