import { useEffect, useRef, useState } from 'react'
import type { Booking, Flat, Resident } from '../api.ts'
import BookingForm from '../components/BookingForm.tsx'
import BookingRequests from '../components/BookingRequests.tsx'
import FlatDoor from '../components/FlatDoor.tsx'
import Lift from '../components/Lift.tsx'
import { FLATS_PER_FLOOR, FLOORS, floorOf } from '../floors.ts'
import { reducedMotion } from '../motion.ts'

// Close (200) + count (400) + open (200) = 800 ms. The door time is also in index.css.
const LIFT_DOOR_TIME = 200
const COUNT_TIME = 400

type Props = {
  flats: Flat[]
  residents: Resident[]
  bookings: Booking[]
  onBooked: (booking: Booking) => void
  onReload: () => Promise<void>
}

function InsidePage({ flats, residents, bookings, onBooked, onReload }: Props) {
  // Three numbers, because they change at different times during the ride.
  const [chosenFloor, setChosenFloor] = useState(1) // the yellow button: changes at once
  const [liftNumber, setLiftNumber] = useState(1) // the screen: counts 1, 2, 3 ...
  const [shownFloor, setShownFloor] = useState(1) // the corridor: changes behind closed doors
  const [doorsClosed, setDoorsClosed] = useState(false)
  const timers = useRef<number[]>([])

  const [flatToBook, setFlatToBook] = useState<Flat | null>(null)

  const requests = bookings.filter((booking) => booking.status === 'pending')
  const requestedFlatIds = new Set(requests.map((booking) => booking.flatId))

  function flatsOn(floor: number) {
    return flats
      .filter((flat) => floorOf(flat.flatNumber) === String(floor))
      .sort((a, b) => a.flatNumber.localeCompare(b.flatNumber))
  }

  // A requested flat is not free, because nobody else can book it.
  function freeOn(floor: number) {
    return flatsOn(floor).filter((flat) => flat.residentId === null && !requestedFlatIds.has(flat.id)).length
  }

  function stopTimers() {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = []
  }

  function goToFloor(next: number) {
    if (next === chosenFloor || next < 1 || next > FLOORS) return
    // A new click stops the old ride. The new one starts from the number on the screen.
    stopTimers()
    setChosenFloor(next)

    if (reducedMotion()) {
      setLiftNumber(next)
      setShownFloor(next)
      setDoorsClosed(false)
      return
    }

    setDoorsClosed(true)
    const steps = Math.abs(next - liftNumber)
    const direction = next > liftNumber ? 1 : -1
    for (let step = 1; step <= steps; step++) {
      timers.current.push(window.setTimeout(
        () => setLiftNumber(liftNumber + step * direction),
        // More floors means faster counting, so every ride takes the same time.
        LIFT_DOOR_TIME + (COUNT_TIME / steps) * step,
      ))
    }
    timers.current.push(window.setTimeout(() => {
      setShownFloor(next)
      setDoorsClosed(false)
    }, LIFT_DOOR_TIME + COUNT_TIME))
  }

  // Without this, the timers would still run after the user goes outside.
  useEffect(() => stopTimers, [])

  // No list at the end: the listener must always use the newest chosenFloor.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
      if (flatToBook) return // the side panel is open
      event.preventDefault() // the arrow keys must not scroll the page too
      goToFloor(chosenFloor + (event.key === 'ArrowUp' ? 1 : -1))
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  })

  const shownFlats = flatsOn(shownFloor)

  return (
    <>
      <main className="mx-auto mt-5 grid w-full max-w-6xl gap-6 lg:grid-cols-[9.5rem_1fr] lg:gap-8">
        <Lift liftNumber={liftNumber} chosenFloor={chosenFloor} freeOn={freeOn} onChoose={goToFloor} />

        <div className="min-w-0">
          <div aria-live="polite" className="flex flex-wrap items-baseline gap-x-4">
            <h1 className="text-4xl font-extrabold tracking-tight">Floor {shownFloor}</h1>
            <p className="text-muted">
              {shownFlats.length === 0
                ? 'No flats are added on this floor yet.'
                : `${freeOn(shownFloor)} of ${shownFlats.length} flats free`}
            </p>
          </div>

          {/* We look out of the lift, so its doors close in front of the corridor. */}
          <div className={`corridor hall ${doorsClosed ? 'corridor-closed' : ''}`}>
            <ul className="lg:grid lg:grid-cols-5">
              {shownFlats.map((flat) => (
                <FlatDoor
                  key={flat.id}
                  flat={flat}
                  residentName={residents.find((resident) => resident.id === flat.residentId)?.name}
                  requested={requestedFlatIds.has(flat.id)}
                  onBook={() => setFlatToBook(flat)}
                />
              ))}
              {/* Shutters where no flat is added yet, the same as outside. */}
              {Array.from({ length: Math.max(0, FLATS_PER_FLOOR - shownFlats.length) }, (_, index) => (
                <li key={`shutter-${index}`} className="flat max-lg:hidden">
                  <div className="flat-wall"><div className="flat-shutter" /></div>
                  <p className="flat-text text-muted">Not added yet</p>
                </li>
              ))}
            </ul>
            <div className="lift-door lift-door-left" />
            <div className="lift-door lift-door-right" />
          </div>

          <BookingRequests requests={requests} onReload={onReload} />
        </div>
      </main>

      {flatToBook && (
        <BookingForm
          flat={flatToBook}
          onClose={() => setFlatToBook(null)}
          onBooked={onBooked}
          // The form already shows an error, so a failed reload needs no second one.
          onRefused={() => { onReload().catch(() => {}) }}
        />
      )}
    </>
  )
}

export default InsidePage
