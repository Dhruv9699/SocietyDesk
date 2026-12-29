import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, createFlat, getFlats, getResidents } from '../api.ts'
import type { Flat, Resident } from '../api.ts'

const fieldClass =
  'mt-1 block min-h-11 w-full rounded-card border border-field bg-surface px-3'
const buttonClass =
  'min-h-11 rounded-card bg-primary px-4 font-semibold text-white hover:bg-primary-dark disabled:opacity-60'

function FlatsPage() {
  const [flats, setFlats] = useState<Flat[]>([])
  const [residents, setResidents] = useState<Resident[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading')

  const [flatNumber, setFlatNumber] = useState('')
  const [residentId, setResidentId] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [savedMessage, setSavedMessage] = useState('')

  function loadData() {
    Promise.all([getFlats(), getResidents()])
      .then(([flatList, residentList]) => {
        setFlats(flatList)
        setResidents(residentList)
        setLoadState('ready')
      })
      .catch(() => setLoadState('failed'))
  }

  // The empty list [] means: run this once, when the page first opens.
  useEffect(() => {
    loadData()
  }, [])

  function retry() {
    setLoadState('loading')
    loadData()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page
    setFormError('')
    setSavedMessage('')

    const number = flatNumber.trim()
    if (number === '') {
      setFormError('Enter a flat number.')
      return
    }

    setSaving(true)
    try {
      const newFlat = await createFlat(number, residentId === '' ? null : Number(residentId))
      setFlats((current) => [...current, newFlat])
      setFlatNumber('')
      setResidentId('')
      setSavedMessage(`Flat ${newFlat.flatNumber} added.`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFormError(`Flat ${number} already exists. Use a different number.`)
      } else {
        setFormError('Could not add the flat. Check that the backend is running, then try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  function residentName(id: number | null) {
    if (id === null) return 'No resident'
    return residents.find((resident) => resident.id === id)?.name ?? 'Unknown resident'
  }

  // numeric: true puts A-2 before A-10.
  const sortedFlats = [...flats].sort((a, b) =>
    a.flatNumber.localeCompare(b.flatNumber, undefined, { numeric: true }),
  )

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-2xl font-semibold">Flats</h1>

      {loadState === 'loading' && <p className="mt-6 text-muted">Loading flats...</p>}

      {loadState === 'failed' && (
        <div role="alert" className="mt-6 rounded-card border border-danger bg-surface p-4">
          <p className="font-semibold text-danger">Could not load flats</p>
          <p className="mt-1">Check that the backend is running on port 8080, then try again.</p>
          <button type="button" onClick={retry} className={`mt-4 ${buttonClass}`}>
            Try again
          </button>
        </div>
      )}

      {loadState === 'ready' && (
        <div className="mt-6 grid items-start gap-6 md:grid-cols-[18rem_1fr]">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-card border border-line bg-surface p-4"
          >
            <h2 className="text-lg font-semibold">Add a flat</h2>

            <label className="mt-4 block">
              Flat number
              <input
                value={flatNumber}
                onChange={(event) => setFlatNumber(event.target.value)}
                autoComplete="off"
                aria-invalid={formError !== ''}
                aria-describedby="form-error"
                className={fieldClass}
              />
            </label>

            <label className="mt-4 block">
              Resident (optional)
              <select
                value={residentId}
                onChange={(event) => setResidentId(event.target.value)}
                className={fieldClass}
              >
                <option value="">No resident</option>
                {residents.map((resident) => (
                  <option key={resident.id} value={resident.id}>
                    {resident.name}
                  </option>
                ))}
              </select>
            </label>

            <p id="form-error" role="alert" className="mt-3 text-danger empty:hidden">
              {formError}
            </p>
            <p role="status" className="mt-3 text-success empty:hidden">
              {savedMessage}
            </p>

            <button type="submit" disabled={saving} className={`mt-4 w-full ${buttonClass}`}>
              {saving ? 'Adding...' : 'Add flat'}
            </button>
          </form>

          {sortedFlats.length === 0 ? (
            <p className="rounded-card border border-line bg-surface p-4 text-muted">
              No flats yet. Add the first one using the form.
            </p>
          ) : (
            <div className="rounded-card border border-line bg-surface">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th scope="col" className="px-4 py-3 font-semibold">Flat</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Resident</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedFlats.map((flat) => (
                    <tr key={flat.id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3 font-semibold wrap-anywhere">{flat.flatNumber}</td>
                      <td className={`px-4 py-3 wrap-anywhere ${flat.residentId === null ? 'text-muted' : ''}`}>
                        {residentName(flat.residentId)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </main>
  )
}

export default FlatsPage
