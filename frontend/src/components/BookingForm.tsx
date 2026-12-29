import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, createBooking } from '../api.ts'
import type { Booking, Flat } from '../api.ts'
import { buttonClass, fieldClass } from '../styles.ts'
import Panel from './Panel.tsx'

type Props = {
  flat: Flat
  onClose: () => void
  onBooked: (booking: Booking) => void
  onRefused: () => void
}

function BookingForm({ flat, onClose, onBooked, onRefused }: Props) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    // People often write a phone number with spaces, but the backend wants 10 digits.
    const digits = phone.replaceAll(' ', '')
    if (name.trim() === '' || !/^[0-9]{10}$/.test(digits)) {
      setError('Write your name and a phone number with 10 digits.')
      return
    }

    setSending(true)
    try {
      const created = await createBooking(flat.id, name.trim(), digits)
      onBooked({ ...created, flatNumber: flat.flatNumber })
      onClose()
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 409) {
        setError('Someone has already requested this flat.')
        onRefused() // our data is old, so load it again
      } else {
        setError('Could not send the request. Check that the backend is running, then try again.')
      }
      setSending(false)
    }
  }

  return (
    <Panel title={`Book flat ${flat.flatNumber}`} onClose={onClose}>
      <p className="mt-3 text-muted">The secretary will approve or reject your request.</p>
      <form onSubmit={handleSubmit} noValidate className="mt-6">
        <label className="block">
          Name
          <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className={fieldClass} />
        </label>
        <label className="mt-5 block">
          Phone
          <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel-national" className={fieldClass} />
        </label>
        <p role="alert" className="mt-4 text-danger empty:hidden">{error}</p>
        <button type="submit" disabled={sending} className={`mt-6 w-full ${buttonClass}`}>
          {sending ? 'Sending...' : 'Send request'}
        </button>
      </form>
    </Panel>
  )
}

export default BookingForm
