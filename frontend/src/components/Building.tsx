import type { Flat } from '../api.ts'
import { FLATS_PER_FLOOR, FLOORS, floorOf } from '../floors.ts'

type Props = {
  flats: Flat[]
  overdueFlatIds: Set<number>
  matches: (flat: Flat) => boolean
  onSelect: (flat: Flat) => void
  doorOpen: boolean
  onEnter: () => void
}

function Building({ flats, overdueFlatIds, matches, onSelect, doorOpen, onEnter }: Props) {
  // The building always has 7 floors, also when some flats are not added yet.
  // Start with empty floors: { '1': [], '2': [], ... }
  const floors: Record<string, Flat[]> = {}
  for (let floor = 1; floor <= FLOORS; floor++) floors[floor] = []
  for (const flat of flats) {
    const floor = floorOf(flat.flatNumber)
    floors[floor] = [...(floors[floor] ?? []), flat]
  }
  // A flat added later must still stand in its place: 101, 102, 103 ...
  for (const list of Object.values(floors)) {
    list.sort((a, b) => a.flatNumber.localeCompare(b.flatNumber, undefined, { numeric: true }))
  }

  // The top floor comes first, like in a real building.
  const floorNames = Object.keys(floors).sort((a, b) =>
    b.localeCompare(a, undefined, { numeric: true }),
  )

  // Each floor waits for the floor under it. The last floor starts at 1.2 s and
  // its light needs 0.3 s, so everything is on after 1.5 s.
  const delayPerFloor = 1200 / (floorNames.length - 1)

  return (
    <section aria-label="Building" className="building mx-auto w-full max-w-148">
      <div className="tank" />
      <div className="roof" />

      <div className="wall">
        {floorNames.map((floor, index) => (
          <div key={floor} className="floor">
            <p className="w-3 shrink-0 text-sm font-semibold" title={`Floor ${floor}`}>
              {floor === 'Other' ? '–' : floor}
            </p>

            {/* 10 windows in a row are too small for a finger on a phone, so there it is 5 + 5. */}
            <div className="grid flex-1 grid-cols-5 gap-1.5 sm:grid-cols-10">
              {floors[floor].map((flat) => {
                const overdue = overdueFlatIds.has(flat.id)
                const occupied = flat.residentId !== null
                return (
                  <button
                    key={flat.id}
                    type="button"
                    onClick={() => onSelect(flat)}
                    aria-label={`Flat ${flat.flatNumber}, ${occupied ? 'occupied' : 'empty'}${overdue ? ', bill overdue' : ''}`}
                    className={`window ${matches(flat) ? '' : 'window-dim'}`}
                  >
                    {/* Occupied flats are yellow. Flats with an overdue bill are red. */}
                    {(occupied || overdue) && (
                      <span
                        className={`light ${overdue ? 'light-overdue' : ''}`}
                        // index 0 is the top floor, so the bottom floor has no delay.
                        style={{ animationDelay: `${(floorNames.length - 1 - index) * delayPerFloor}ms` }}
                      />
                    )}
                    <span className="window-number">{flat.flatNumber}</span>
                  </button>
                )
              })}

              {/* Closed shutters where no flat is added yet. */}
              {Array.from({ length: Math.max(0, FLATS_PER_FLOOR - floors[floor].length) }, (_, i) => (
                <div key={i} className="shutter" />
              ))}
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={onEnter}
          aria-label="Enter the building"
          className={`door ${doorOpen ? 'door-open' : ''}`}
        >
          <span className="door-half door-left" />
          <span className="door-half door-right" />
          <span className="door-label">Enter</span>
        </button>
      </div>
    </section>
  )
}

export default Building
