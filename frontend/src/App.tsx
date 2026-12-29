import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { getBills, getBookings, getComplaints, getFlats, getResidents } from './api.ts'
import type { Bill, Booking, Complaint, Flat, Resident } from './api.ts'
import { findOverdueFlatIds } from './bills.ts'
import Footer from './components/Footer.tsx'
import Header from './components/Header.tsx'
import type { Page } from './components/Header.tsx'
import LoadError from './components/LoadError.tsx'
import { BillsSkeleton, ComplaintsSkeleton, FlatsSkeleton } from './components/Skeletons.tsx'
import SkyButton from './components/SkyButton.tsx'
import { animateChange, reducedMotion, saveDoorPosition, scrollToTop } from './motion.ts'
import BillsPage from './pages/BillsPage.tsx'
import ComplaintsPage from './pages/ComplaintsPage.tsx'
import FlatsPage from './pages/FlatsPage.tsx'
import InsidePage from './pages/InsidePage.tsx'
import { secondaryButtonClass } from './styles.ts'

// The text of the header button on each page.
const actionLabels: Record<Page, string> = {
  flats: 'Add flat',
  bills: 'Create bills',
  complaints: 'New complaint',
}

// The order in the menu. It tells us if a page is to the left or to the right.
const pageOrder: Page[] = ['flats', 'bills', 'complaints']

// The door halves need this time to swing. It is the same as in index.css.
const DOOR_TIME = 500

function App() {
  const [page, setPage] = useState<Page>('flats')
  const [formOpen, setFormOpen] = useState(false)

  // The inside of the building is not in the menu, so it is not a Page.
  const [inside, setInside] = useState(false)
  const [doorOpen, setDoorOpen] = useState(false)
  const doorTimer = useRef(0)

  // The data lives here because App stays on the screen when the page changes.
  // null means "not loaded yet". An empty list means "loaded, but nothing there".
  const [flats, setFlats] = useState<Flat[] | null>(null)
  const [residents, setResidents] = useState<Resident[] | null>(null)
  const [bills, setBills] = useState<Bill[] | null>(null)
  const [complaints, setComplaints] = useState<Complaint[] | null>(null)
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [failed, setFailed] = useState(false)

  // Counts the changes made by the user. See loadAll.
  const changes = useRef(0)

  async function loadAll() {
    // If the user saves something while we wait, this answer is already old.
    // We ignore it, so that it does not hide the new change.
    const changesAtStart = changes.current
    function keep<T>(setList: (list: T) => void) {
      return (list: T) => {
        if (changes.current === changesAtStart) setList(list)
      }
    }

    // The five requests run together, and each list is shown when it arrives.
    // allSettled waits for all of them, so one error doesn't hide the other lists.
    const results = await Promise.allSettled([
      getFlats().then(keep(setFlats)),
      getResidents().then(keep(setResidents)),
      getBills().then(keep(setBills)),
      getComplaints().then(keep(setComplaints)),
      getBookings().then(keep(setBookings)),
    ])
    setFailed(results.some((result) => result.status === 'rejected'))
  }

  // Call this after every save.
  function reloadAfterChange() {
    changes.current += 1
    return loadAll()
  }

  // Approving a booking changes three lists. We show them together. Otherwise the
  // door could say "Available" for a moment, before the new resident arrives.
  async function reloadBookings() {
    changes.current += 1
    const changesAtStart = changes.current
    const [newFlats, newResidents, newBookings] = await Promise.all([getFlats(), getResidents(), getBookings()])
    if (changes.current !== changesAtStart) return
    setFlats(newFlats)
    setResidents(newResidents)
    setBookings(newBookings)
  }

  useEffect(() => {
    loadAll()
  }, [])

  function enterBuilding() {
    if (doorOpen) return // the door is already opening
    setDoorOpen(true)
    // First the door opens, then the view zooms into it.
    doorTimer.current = window.setTimeout(() => {
      saveDoorPosition()
      animateChange('enter', () => {
        setInside(true)
        window.scrollTo(0, 0)
      })
      loadAll()
    }, reducedMotion() ? 0 : DOOR_TIME)
  }

  // The same steps backwards: zoom out of the open door, then close it.
  async function leaveBuilding() {
    await animateChange('leave', () => setInside(false), () => {
      const door = document.querySelector<HTMLElement>('.door')
      door?.scrollIntoView({ block: 'nearest' }) // on a phone the door is far down
      door?.focus({ preventScroll: true })
      saveDoorPosition()
    })
    setDoorOpen(false)
  }

  function openPage(next: Page) {
    // Someone can click the menu while the door is still opening.
    window.clearTimeout(doorTimer.current)
    setDoorOpen(false)
    if (next === page) {
      scrollToTop()
    } else {
      const goesRight = pageOrder.indexOf(next) > pageOrder.indexOf(page)
      animateChange(goesRight ? 'page-next' : 'page-previous', () => {
        setPage(next)
        setFormOpen(false)
        window.scrollTo(0, 0) // a new page starts at the top
      })
    }
    loadAll() // The saved data is shown at once. This refreshes it quietly.
  }

  function retry() {
    setFailed(false) // show the grey shapes again
    loadAll()
  }

  function closeForm() {
    setFormOpen(false)
  }

  // The error is shown only when a page has no saved data to show.
  function waiting(skeleton: ReactNode) {
    return failed ? <LoadError onRetry={retry} /> : skeleton
  }

  let ready = false
  let content: ReactNode

  if (page === 'flats') {
    ready = flats !== null && residents !== null && bills !== null
    content = flats && residents && bills ? (
      <FlatsPage
        flats={flats}
        residents={residents}
        bills={bills}
        formOpen={formOpen}
        doorOpen={doorOpen}
        onEnter={enterBuilding}
        onCloseForm={closeForm}
        onAdded={(flat) => {
          setFlats((list) => list && [...list, flat])
          reloadAfterChange()
        }}
      />
    ) : waiting(<FlatsSkeleton />)
  } else if (page === 'bills') {
    ready = bills !== null && flats !== null && residents !== null
    content = bills && flats && residents ? (
      <BillsPage
        bills={bills}
        flats={flats}
        residents={residents}
        formOpen={formOpen}
        onCloseForm={closeForm}
        onBillsCreated={reloadAfterChange}
        onPaid={(billId, amount) => {
          // A bill that is now fully paid moves to the other list.
          animateChange('move', () => {
            setBills((list) => list && list.map((bill) => (
              bill.id === billId ? { ...bill, paidAmount: bill.paidAmount + amount } : bill
            )))
          })
          reloadAfterChange()
        }}
      />
    ) : waiting(<BillsSkeleton />)
  } else {
    ready = complaints !== null && residents !== null
    content = complaints && residents ? (
      <ComplaintsPage
        complaints={complaints}
        residents={residents}
        formOpen={formOpen}
        onCloseForm={closeForm}
        onAdded={(complaint) => {
          setComplaints((list) => list && [complaint, ...list])
          reloadAfterChange()
        }}
        onUpdated={(updated) => {
          // Replace only the complaint that changed. Its card moves to the new column.
          animateChange('move', () => {
            setComplaints((list) => list && list.map((item) => (item.id === updated.id ? updated : item)))
          })
          reloadAfterChange()
        }}
      />
    ) : waiting(<ComplaintsSkeleton />)
  }

  if (inside) {
    return (
      <div className="lobby min-h-dvh p-4 lg:p-8">
        {/* The door button is gone now, so the keyboard focus moves here.
            It is outside InsidePage, so it also works when the data can't load. */}
        <button type="button" onClick={leaveBuilding} autoFocus className={secondaryButtonClass}>
          Go outside
        </button>
        {flats && residents && bookings ? (
          <InsidePage
            flats={flats}
            residents={residents}
            bookings={bookings}
            onBooked={(booking) => {
              setBookings((list) => list && [booking, ...list])
              reloadAfterChange()
            }}
            onReload={reloadBookings}
          />
        ) : waiting(<p role="status" className="mt-10 text-muted">Loading the floors...</p>)}
      </div>
    )
  }

  return (
    <div className="scene">
      {/* These are outside the pages, so they stay still when the page changes. */}
      <div className="sky">
        <div className="stars" />
      </div>
      <SkyButton />
      <div className="first-screen">
        <Header
          page={page}
          onNavigate={openPage}
          actionLabel={actionLabels[page]}
          actionDisabled={!ready}
          onAction={() => setFormOpen(true)}
        />
        {content}
      </div>
      {/* The numbers come from the lists above, so the footer needs no request. */}
      <Footer
        flatCount={flats && flats.length}
        overdueCount={bills && findOverdueFlatIds(bills).size}
        openComplaintCount={complaints && complaints.filter((item) => item.status === 'open').length}
        onNavigate={openPage}
      />
    </div>
  )
}

export default App
