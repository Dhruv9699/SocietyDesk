import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, createFlat } from '../api.ts'
import type { Bill, Flat, Resident } from '../api.ts'
import { findOverdueFlatIds, formatMoney } from '../bills.ts'
import Building from '../components/Building.tsx'
import FlatsIntro from '../components/FlatsIntro.tsx'
import Panel from '../components/Panel.tsx'
import { buttonClass, fieldClass } from '../styles.ts'

type Filter = 'all' | 'occupied' | 'empty'


type Props = {
  flats: Flat[]
  residents: Resident[]
  bills: Bill[]
  formOpen: boolean
  doorOpen: boolean
  onEnter: () => void
  onCloseForm: () => void
  onAdded: (flat: Flat) => void
}

function FlatsPage({ flats, residents, bills, formOpen, doorOpen, onEnter, onCloseForm, onAdded }: Props) {
  // What the user is looking at
  const [view, setView] = useState<'building' | 'list'>('building')
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Flat | null>(null)

  // The "Add flat" form
  const [flatNumber, setFlatNumber] = useState('')
  const [residentId, setResidentId] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  function closeForm() {
    onCloseForm()
    setFormError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // stop the browser from reloading the page
    setFormError('')

    const number = flatNumber.trim()
    if (number === '') {
      setFormError('Enter a flat number.')
      return
    }

    setSaving(true)
    try {
      const newFlat = await createFlat(number, residentId === '' ? null : Number(residentId))
      onAdded(newFlat)
      setFlatNumber('')
      setResidentId('')
      closeForm()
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

  function residentOf(flat: Flat) {
    return residents.find((resident) => resident.id === flat.residentId)
  }

  // True when a flat fits both the filter and the search text.
  function matches(flat: Flat) {
    if (filter === 'occupied' && flat.residentId === null) return false
    if (filter === 'empty' && flat.residentId !== null) return false
    const text = `${flat.flatNumber} ${residentOf(flat)?.name ?? ''}`.toLowerCase()
    return text.includes(search.trim().toLowerCase())
  }

  // numeric: true puts A-2 before A-10.
  const sortedFlats = [...flats].sort((a, b) =>
    a.flatNumber.localeCompare(b.flatNumber, undefined, { numeric: true }),
  )
  const visibleFlats = sortedFlats.filter(matches)
  const occupiedCount = flats.filter((flat) => flat.residentId !== null).length

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: flats.length },
    { value: 'occupied', label: 'Occupied', count: occupiedCount },
    { value: 'empty', label: 'Empty', count: flats.length - occupiedCount },
  ]

  const overdueFlatIds = findOverdueFlatIds(bills)

  // All the money that the selected flat still has to pay.
  const pending = bills
    .filter((bill) => bill.flatId === selected?.id)
    .reduce((sum, bill) => sum + Math.max(0, bill.amount - bill.paidAmount), 0)

  const selectedResident = selected ? residentOf(selected) : undefined

  return (
    <>
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-5 pt-6 xl:grid-cols-[30rem_1fr]">
        <div className="xl:self-center xl:pb-32">
          <FlatsIntro />

          <label className="mt-8 block">
            Search by flat or name
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={fieldClass}
            />
          </label>

          <div className="mt-4 flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                aria-pressed={filter === item.value}
                className="min-h-11 rounded-button border border-field bg-background px-4 font-medium aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:font-bold aria-pressed:text-ink"
              >
                {item.label} {item.count}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setView(view === 'building' ? 'list' : 'building')}
              className="soft-button font-bold"
            >
              {view === 'building' ? 'Show as a list' : 'Show the building'}
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-end">
          {flats.length === 0 && (
            <p className="mb-32 rounded-card bg-surface p-6">
              No flats yet. Add the first one with the "Add flat" button.
            </p>
          )}

          {flats.length > 0 && view === 'building' && (
            <div>
              <Building
                flats={sortedFlats}
                overdueFlatIds={overdueFlatIds}
                matches={matches}
                onSelect={setSelected}
                doorOpen={doorOpen}
                onEnter={onEnter}
              />
            </div>
          )}

          {flats.length > 0 && view === 'list' && (
            <div className="mb-32 self-stretch overflow-hidden rounded-card bg-surface lg:mt-16 lg:mb-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th scope="col" className="px-5 py-3 font-semibold">Flat</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Resident</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Phone</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleFlats.map((flat) => (
                    <tr key={flat.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3 font-semibold wrap-anywhere">{flat.flatNumber}</td>
                      <td className="px-5 py-3 wrap-anywhere">{residentOf(flat)?.name ?? 'Empty'}</td>
                      <td className="px-5 py-3 text-muted">{residentOf(flat)?.phone ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visibleFlats.length === 0 && <p className="p-5">No flat matches your search.</p>}
            </div>
          )}
        </div>
      </main>

      {selected && (
        <Panel title={`Flat ${selected.flatNumber}`} onClose={() => setSelected(null)}>
          {selectedResident ? (
            <dl className="mt-8 space-y-5">
              <div>
                <dt className="text-muted">Resident</dt>
                <dd className="text-xl font-semibold">{selectedResident.name}</dd>
              </div>
              <div>
                <dt className="text-muted">Phone</dt>
                <dd className="text-xl">
                  <a href={`tel:${selectedResident.phone}`} className="underline underline-offset-4">
                    {selectedResident.phone}
                  </a>
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-8 text-lg">This flat is empty.</p>
          )}

          <p className="mt-8 text-muted">Pending bills</p>
          <p className={`text-xl font-semibold ${overdueFlatIds.has(selected.id) ? 'text-danger' : ''}`}>
            {pending === 0 ? 'Nothing to pay' : formatMoney(pending)}
          </p>
        </Panel>
      )}

      {formOpen && (
        <Panel title="Add flat" onClose={closeForm}>
          <form onSubmit={handleSubmit} noValidate className="mt-8">
            <label className="block">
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

            <label className="mt-5 block">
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

            <p id="form-error" role="alert" className="mt-4 text-danger empty:hidden">
              {formError}
            </p>

            <button type="submit" disabled={saving} className={`mt-6 w-full ${buttonClass}`}>
              {saving ? 'Adding...' : 'Add flat'}
            </button>
          </form>
        </Panel>
      )}
    </>
  )
}

export default FlatsPage
