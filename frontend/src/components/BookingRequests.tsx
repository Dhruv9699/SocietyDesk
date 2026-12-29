import { useRef, useState } from 'react'
import { ApiError, updateBookingStatus } from '../api.ts'
import type { Booking } from '../api.ts'
import { buttonClass, secondaryButtonClass } from '../styles.ts'

type Props = {
  requests: Booking[]
  onReload: () => Promise<void>
}

// The secretary's list of pending bookings.
function BookingRequests({ requests, onReload }: Props) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const title = useRef<HTMLHeadingElement>(null)

  async function decide(id: number, status: 'approved' | 'rejected') {
    setError('')
    setSaving(true)
    try {
      await updateBookingStatus(id, status)
    } catch (problem) {
      const refused = problem instanceof ApiError && problem.status === 409
      setError(refused
        ? 'This request was already answered, or someone lives in this flat now.'
        : 'Could not save. Check that the backend is running, then try again.')
    }

    // We reload after an error too, because then our list may be old.
    try {
      await onReload()
    } catch {
      setError((text) => text || 'Saved, but the new data did not load. Go outside and come in again.')
    }
    setSaving(false)
    // The clicked button may be gone now, so the keyboard focus needs a new place.
    title.current?.focus()
  }

  return (
    <section className="mt-8">
      <h2 ref={title} tabIndex={-1} className="w-fit text-2xl font-bold">
        Booking requests ({requests.length})
      </h2>
      <p role="alert" className="mt-2 text-danger empty:hidden">{error}</p>
      {requests.length === 0 && <p className="mt-2 text-muted">No requests are waiting.</p>}

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {requests.map((request) => (
          <li key={request.id} className="hall rounded-card p-5 wrap-anywhere">
            <h3 className="text-lg font-bold">Flat {request.flatNumber}</h3>
            <p className="mt-1">{request.name}</p>
            <p className="text-muted">{request.phone}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => decide(request.id, 'approved')}
                aria-label={`Approve flat ${request.flatNumber} for ${request.name}`}
                className={buttonClass}
              >
                Approve
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => decide(request.id, 'rejected')}
                aria-label={`Reject flat ${request.flatNumber} for ${request.name}`}
                className={secondaryButtonClass}
              >
                Reject
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default BookingRequests
