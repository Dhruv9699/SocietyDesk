import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, createFlat, getBills, getFlats, getResidents } from '../api.ts'
import type { Bill, Flat, Resident } from '../api.ts'
import { billStatus, formatMoney } from '../bills.ts'
import Building from '../components/Building.tsx'
import Header from '../components/Header.tsx'
import type { Page } from '../components/Header.tsx'
import Panel from '../components/Panel.tsx'
import SkyButton from '../components/SkyButton.tsx'

type Filter = 'all' | 'occupied' | 'empty'

const fieldClass =
  'mt-1 block min-h-11 w-full rounded-card border border-field bg-background px-3'
const buttonClass =
  'min-h-11 rounded-card bg-primary px-5 font-semibold text-background hover:bg-primary-dark disabled:opacity-60'

function FlatsPage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  // Data from the backend
  const [flats, setFlats] = useState<Flat[]>([])
  const [residents, setResidents] = useState<Resident[]>([])
  const [bills, setBills] = useState<Bill[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading')

  // What the user is looking at
  const [view, setView] = useState<'building' | 'list'>('building')
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Flat | null>(null)
  const [adding, setAdding] = useState(false)

  // The "Add flat" form
  const [flatNumber, setFlatNumber] = useState('')
  const [residentId, setResidentId] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  function loadData() {
    Promise.all([getFlats(), getResidents(), getBills()])
      .then(([flatList, residentList, billList]) => {
        setFlats(flatList)
        setResidents(residentList)
        setBills(billList)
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

  function closeForm() {
    setAdding(false)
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
      setFlats((current) => [...current, newFlat])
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

  const overdueFlatIds = new Set(
    bills.filter((bill) => billStatus(bill) === 'Overdue').map((bill) => bill.flatId),
  )

  // All the money that the selected flat still has to pay.
  const pending = bills
    .filter((bill) => bill.flatId === selected?.id)
    .reduce((sum, bill) => sum + Math.max(0, bill.amount - bill.paidAmount), 0)

  const selectedResident = selected ? residentOf(selected) : undefined

  return (
    <div className="scene flex min-h-dvh flex-col">
      <div className="stars" />
      <SkyButton />
      <div className="skyline" />
      <div className="ground" />

      <Header
        page="flats"
        onNavigate={onNavigate}
        actionLabel="Add flat"
        onAction={() => setAdding(true)}
      />

      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-5 pt-6 lg:grid-cols-[34rem_1fr]">
        <div className="lg:pt-[clamp(1rem,100dvh-42rem,4rem)]">
          <h1 className="mb-[0.85em] origin-top scale-y-120 text-6xl leading-[1.1] sm:text-7xl sm:leading-[1.1] lg:text-[min(4.5rem,10dvh)] lg:leading-[1.1] font-bold [-webkit-text-stroke:0.03em_currentColor] text-balance">
            See your whole <br className="max-sm:hidden" />
            society at <br className="max-sm:hidden" />
            once
          </h1>
          <p className="mt-4 text-lg text-muted">
            A yellow window means someone lives there. A red window has an overdue bill.
          </p>

          {loadState === 'ready' && (
            <>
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
                    className="min-h-11 rounded-card border border-field bg-background px-4 aria-pressed:border-text aria-pressed:bg-text aria-pressed:font-semibold aria-pressed:text-background"
                  >
                    {item.label} {item.count}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setView(view === 'building' ? 'list' : 'building')}
                  className="ml-2 min-h-11 underline underline-offset-4 hover:text-primary"
                >
                  {view === 'building' ? 'Show as a list' : 'Show the building'}
                </button>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-col justify-end">
          {loadState === 'loading' && <p className="mb-24 text-center">Loading flats...</p>}

          {loadState === 'failed' && (
            <div role="alert" className="mb-24 rounded-card bg-surface p-6">
              <p className="font-semibold text-danger">Could not load flats</p>
              <p className="mt-1">Check that the backend is running on port 8080, then try again.</p>
              <button type="button" onClick={retry} className={`mt-4 ${buttonClass}`}>
                Try again
              </button>
            </div>
          )}

          {loadState === 'ready' && flats.length === 0 && (
            <p className="mb-24 rounded-card bg-surface p-6">
              No flats yet. Add the first one with the "Add flat" button.
            </p>
          )}

          {loadState === 'ready' && flats.length > 0 && view === 'building' && (
            <div className="pb-8">
              <Building flats={sortedFlats} overdueFlatIds={overdueFlatIds} matches={matches} onSelect={setSelected} />
            </div>
          )}

          {loadState === 'ready' && flats.length > 0 && view === 'list' && (
            <div className="mb-24 self-stretch rounded-card bg-surface lg:mb-auto lg:mt-16">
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

      {adding && (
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
    </div>
  )
}

export default FlatsPage
