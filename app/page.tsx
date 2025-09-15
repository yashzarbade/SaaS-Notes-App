'use client'

import { useState, useEffect } from 'react'

interface User {
  id: string
  email: string
  role: 'ADMIN' | 'MEMBER'
  tenant: {
    id: string
    slug: string
    name: string
    plan: 'FREE' | 'PRO'
  }
}

interface Note {
  id: string
  title: string
  content?: string
  createdAt: string
  user: { email: string }
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [showLogin, setShowLogin] = useState(true)
  const [showCreateNote, setShowCreateNote] = useState(false)
  
  // Login form state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  
  // Create note form state
  const [newNoteTitle, setNewNoteTitle] = useState('')
  const [newNoteContent, setNewNoteContent] = useState('')

  const apiUrl = typeof window !== 'undefined' ? window.location.origin : ''

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      setUser(JSON.parse(userData))
      setShowLogin(false)
      fetchNotes(token)
    }
  }, [])

  const login = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Login failed')
      }

      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      setUser(data.user)
      setShowLogin(false)
      fetchNotes(data.token)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setNotes([])
    setShowLogin(true)
    setEmail('')
    setPassword('')
  }

  const fetchNotes = async (token?: string) => {
    const authToken = token || localStorage.getItem('token')
    if (!authToken) return

    try {
      const response = await fetch(`${apiUrl}/api/notes`, {
        headers: { Authorization: `Bearer ${authToken}` },
      })

      if (response.ok) {
        const data = await response.json()
        setNotes(data.notes)
      }
    } catch (err) {
      console.error('Failed to fetch notes:', err)
    }
  }

  const createNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNoteTitle.trim()) return

    setIsLoading(true)
    setError('')

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${apiUrl}/api/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newNoteTitle,
          content: newNoteContent,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create note')
      }

      setNotes([data.note, ...notes])
      setNewNoteTitle('')
      setNewNoteContent('')
      setShowCreateNote(false)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const deleteNote = async (noteId: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${apiUrl}/api/notes/${noteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        setNotes(notes.filter(note => note.id !== noteId))
      }
    } catch (err) {
      console.error('Failed to delete note:', err)
    }
  }

  const upgradeTenant = async () => {
    if (!user) return

    setIsLoading(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${apiUrl}/api/tenants/${user.tenant.slug}/upgrade`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const updatedUser = { ...user, tenant: { ...user.tenant, plan: 'PRO' as const } }
        setUser(updatedUser)
        localStorage.setItem('user', JSON.stringify(updatedUser))
        setError('')
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to upgrade')
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  if (showLogin) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Sign in to your account
          </h2>
          <div className="mt-4 text-sm text-gray-600 text-center">
            <p>Test accounts (password: "password"):</p>
            <p>admin@acme.test, user@acme.test</p>
            <p>admin@globex.test, user@globex.test</p>
          </div>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="card">
            <form onSubmit={login} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                  Email address
                </label>
                <div className="mt-1">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    className="input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="mt-1">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              {error && (
                <div className="text-red-600 text-sm">{error}</div>
              )}

              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full btn btn-primary disabled:opacity-50"
                >
                  {isLoading ? 'Signing in...' : 'Sign in'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold">Notes App</h1>
              {user && (
                <div className="ml-4 text-sm text-gray-600">
                  {user.tenant.name} ({user.tenant.plan})
                </div>
              )}
            </div>
            <div className="flex items-center space-x-4">
              {user && (
                <>
                  <span className="text-sm text-gray-700">
                    {user.email} ({user.role})
                  </span>
                  <button onClick={logout} className="btn btn-secondary">
                    Logout
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">My Notes</h2>
          <div className="flex space-x-2">
            {user?.tenant.plan === 'FREE' && user?.role === 'ADMIN' && (
              <button
                onClick={upgradeTenant}
                disabled={isLoading}
                className="btn btn-primary disabled:opacity-50"
              >
                Upgrade to Pro
              </button>
            )}
            <button
              onClick={() => setShowCreateNote(true)}
              className="btn btn-primary"
            >
              Create Note
            </button>
          </div>
        </div>

        {user?.tenant.plan === 'FREE' && (
          <div className="mb-4 bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded">
            Free plan: {notes.length}/3 notes used
            {notes.length >= 3 && ' - Upgrade to Pro for unlimited notes!'}
          </div>
        )}

        {showCreateNote && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-md w-full p-6">
              <h3 className="text-lg font-medium mb-4">Create New Note</h3>
              <form onSubmit={createNote} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Title</label>
                  <input
                    type="text"
                    required
                    className="input mt-1"
                    value={newNoteTitle}
                    onChange={(e) => setNewNoteTitle(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Content</label>
                  <textarea
                    rows={4}
                    className="input mt-1"
                    value={newNoteContent}
                    onChange={(e) => setNewNoteContent(e.target.value)}
                  />
                </div>
                <div className="flex space-x-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="btn btn-primary disabled:opacity-50"
                  >
                    {isLoading ? 'Creating...' : 'Create'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateNote(false)
                      setNewNoteTitle('')
                      setNewNoteContent('')
                      setError('')
                    }}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <div key={note.id} className="card">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-medium text-gray-900">{note.title}</h3>
                <button
                  onClick={() => deleteNote(note.id)}
                  className="text-red-600 hover:text-red-800 text-sm"
                >
                  Delete
                </button>
              </div>
              {note.content && (
                <p className="text-gray-600 mb-2">{note.content}</p>
              )}
              <div className="text-xs text-gray-500">
                By {note.user.email} • {new Date(note.createdAt).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>

        {notes.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900">No notes yet</h3>
            <p className="text-gray-600">Create your first note to get started.</p>
          </div>
        )}
      </main>
    </div>
  )
}