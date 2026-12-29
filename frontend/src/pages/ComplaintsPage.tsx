import { useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { createComplaint, updateComplaintStatus } from '../api.ts'
import type { Complaint, ComplaintStatus, Resident } from '../api.ts'
import Panel from '../components/Panel.tsx'
import { buttonClass, fieldClass, secondaryButtonClass } from '../styles.ts'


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

type Props = {
  complaints: Complaint[]
  residents: Resident[]
  formOpen: boolean
  onCloseForm: () => void
  onAdded: (complaint: Complaint) => void
  onUpdated: (complaint: Complaint) => void
}

function ComplaintsPage({ complaints, residents, formOpen, onCloseForm, onAdded, onUpdated }: Props) {
  const [moveError, setMoveError] = useState('')

  // The "New complaint" form
  const [residentId, setResidentId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  function closeForm() {
    onCloseForm()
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
      onAdded(created)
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
      onUpdated(await updateComplaintStatus(complaint.id, status))
    } catch {
      setMoveError('Could not change the status. Check that the backend is running, then try again.')
    }
  }

  function residentName(id: number) {
    return residents.find((resident) => resident.id === id)?.name ?? 'Unknown resident'
  }

  return (
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-32">
        <h1 className="text-4xl font-extrabold tracking-tight">Complaints</h1>
        <p role="alert" className="mt-3 text-danger empty:hidden">{moveError}</p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {columns.map((column) => {
            const list = complaints.filter((complaint) => complaint.status === column.status)
            return (
              <section key={column.status} className="min-h-52 rounded-card bg-column p-4">
                <h2 className="px-1 text-xl font-bold">{column.title} ({list.length})</h2>
                {list.length === 0 && <p className="mt-3 px-1 text-muted">{column.empty}</p>}
                <ul className="mt-3 space-y-3">
                  {list.map((complaint) => (
                    <li
                      key={complaint.id}
                      className="moving-card rounded-card bg-surface p-5 wrap-anywhere"
                      style={{ '--card': `complaint-${complaint.id}` } as CSSProperties}
                    >
                      <h3 className="text-lg font-bold">{complaint.title}</h3>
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
                        className={`mt-4 w-full ${column.status === 'resolved' ? secondaryButtonClass : buttonClass}`}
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
      </main>

      {formOpen && (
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
    </>
  )
}

export default ComplaintsPage
