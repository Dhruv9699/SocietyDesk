import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createComplaint, getComplaints, getResidents, updateComplaintStatus } from '../api.ts'
import type { Complaint, ComplaintStatus, Resident } from '../api.ts'
import Header from '../components/Header.tsx'
import type { Page } from '../components/Header.tsx'
import Panel from '../components/Panel.tsx'
import SkyButton from '../components/SkyButton.tsx'

const fieldClass =
  'mt-1 block min-h-11 w-full rounded-card border border-field bg-background px-3'
const buttonClass =
  'min-h-11 rounded-card bg-primary px-5 font-semibold text-background hover:bg-primary-dark disabled:opacity-60'

// The three columns, and the button that moves a complaint to the next step.
const columns: {
  status: ComplaintStatus
  title: string
  empty: string
  next: ComplaintStatus
  action: string
}[] = [
  { status: 'open', title: 'Open', empty: 'No open complaints.', next: 'in_progress', action: 'Start work' },
  { status: 'in_progress', title: 'In progress', empty: 'Nothing in progress.', next: 'resolved', action: 'Mark resolved' },
  { status: 'resolved', title: 'Resolved', empty: 'Nothing resolved yet.', next: 'open', action: 'Open again' },
]

function ComplaintsPage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [residents, setResidents] = useState<Resident[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [moveError, setMoveError] = useState('')

  // The "New complaint" form
  const [adding, setAdding] = useState(false)
  const [residentId, setResidentId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  function loadData() {
    Promise.all([getComplaints(), getResidents()])
      .then(([complaintList, residentList]) => {
        setComplaints(complaintList)
        setResidents(residentList)
        setLoadState('ready')
      })
      .catch(() => setLoadState('failed'))
  }

  useEffect(() => {
    loadData()
  }, [])

  function closeForm() {
    setAdding(false)
    setFormError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')

    if (residentId === '' || title.trim() === '' || description.trim() === '') {
      setFormError('Choose a resident and fill in the title and details.')
      return
    }

    setSaving(true)
    try {
      const created = await createComplaint(Number(residentId), title, description)
      setComplaints((current) => [created, ...current])
      setResidentId('')
      setTitle('')
      setDescription('')
      closeForm()
    } catch {
      setFormError('Could not save the complaint. Check that the backend is running, then try again.')
    } finally {
      setSaving(false)
    }
  }

  async function move(complaint: Complaint, status: ComplaintStatus) {
    setMoveError('')
    try {
      const updated = await updateComplaintStatus(complaint.id, status)
      // Replace only the complaint that changed.
      setComplaints((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    } catch {
      setMoveError('Could not change the status. Check that the backend is running, then try again.')
    }
  }

  function residentName(id: number) {
    return residents.find((resident) => resident.id === id)?.name ?? 'Unknown resident'
  }

  return (
    <div className="scene flex min-h-dvh flex-col">
      <div className="stars" />
      <SkyButton />
      <div className="skyline" />
      <div className="ground" />

      <Header
        page="complaints"
        onNavigate={onNavigate}
        actionLabel="New complaint"
        onAction={() => setAdding(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-24">
        <h1 className="text-4xl font-semibold">Complaints</h1>
        <p role="alert" className="mt-3 text-danger empty:hidden">{moveError}</p>

        {loadState === 'loading' && <p className="mt-6">Loading complaints...</p>}

        {loadState === 'failed' && (
          <div role="alert" className="mt-6 rounded-card bg-surface p-6">
            <p className="font-semibold text-danger">Could not load complaints</p>
            <p className="mt-1">Check that the backend is running on port 8080, then try again.</p>
            <button
              type="button"
              onClick={() => {
                setLoadState('loading')
                loadData()
              }}
              className={`mt-4 ${buttonClass}`}
            >
              Try again
            </button>
          </div>
        )}

        {loadState === 'ready' && (
          <div className="mt-8 grid items-start gap-6 md:grid-cols-3">
            {columns.map((column) => {
              const list = complaints.filter((complaint) => complaint.status === column.status)
              return (
                <section key={column.status}>
                  <h2 className="text-2xl font-semibold">{column.title} ({list.length})</h2>
                  {list.length === 0 && <p className="mt-3 text-muted">{column.empty}</p>}
                  <ul className="mt-3 space-y-3">
                    {list.map((complaint) => (
                      <li key={complaint.id} className="rounded-card bg-surface p-5 wrap-anywhere">
                        <h3 className="text-lg font-semibold">{complaint.title}</h3>
                        <p className="mt-1">{complaint.description}</p>
                        <p className="mt-3 text-sm text-muted">
                          {residentName(complaint.residentId)},{' '}
                          {new Date(complaint.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                        <button
                          type="button"
                          onClick={() => move(complaint, column.next)}
                          aria-label={`${column.action}: ${complaint.title}`}
                          className="mt-2 min-h-11 font-semibold text-primary underline underline-offset-4 hover:text-text"
                        >
                          {column.action}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        )}
      </main>

      {adding && (
        <Panel title="New complaint" onClose={closeForm}>
          <form onSubmit={handleSubmit} noValidate className="mt-6">
            <label className="block">
              Resident
              <select value={residentId} onChange={(event) => setResidentId(event.target.value)} className={fieldClass}>
                <option value="">Choose a resident</option>
                {residents.map((resident) => (
                  <option key={resident.id} value={resident.id}>{resident.name}</option>
                ))}
              </select>
            </label>
            <label className="mt-5 block">
              Title
              <input value={title} onChange={(event) => setTitle(event.target.value)} className={fieldClass} />
            </label>
            <label className="mt-5 block">
              Details
              <textarea rows={4} value={description} onChange={(event) => setDescription(event.target.value)} className={`${fieldClass} py-2`} />
            </label>
            <p role="alert" className="mt-4 text-danger empty:hidden">{formError}</p>
            <button type="submit" disabled={saving} className={`mt-6 w-full ${buttonClass}`}>
              {saving ? 'Saving...' : 'Save complaint'}
            </button>
          </form>
        </Panel>
      )}
    </div>
  )
}

export default ComplaintsPage
