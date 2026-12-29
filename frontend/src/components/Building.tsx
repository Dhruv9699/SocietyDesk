import type { Flat } from '../api.ts'

type Props = {
  flats: Flat[]
  matches: (flat: Flat) => boolean
  onSelect: (flat: Flat) => void
}

// '302' -> '3', '1204' -> '12'. Numbers like 'A-2' go to 'Other'.
function floorOf(flatNumber: string) {
  return /^\d{3,4}$/.test(flatNumber) ? flatNumber.slice(0, -2) : 'Other'
}

function Building({ flats, matches, onSelect }: Props) {
  // Group the flats by floor: { '1': [101], '2': [205], ... }
  const floors: Record<string, Flat[]> = {}
  for (const flat of flats) {
    const floor = floorOf(flat.flatNumber)
    floors[floor] = [...(floors[floor] ?? []), flat]
  }

  // The top floor comes first, like in a real building.
  const floorNames = Object.keys(floors).sort((a, b) =>
    b.localeCompare(a, undefined, { numeric: true }),
  )

  // The widest floor decides how many windows each row has (3 to 5).
  const widest = Math.max(...Object.values(floors).map((list) => list.length))
  const columns = Math.min(5, Math.max(3, widest))

  // Each occupied flat waits for its turn to light up.
  const occupied = flats.filter((flat) => flat.residentId !== null)

  return (
    <section aria-label="Building" className="building mx-auto w-full" style={{ maxWidth: columns * 108 + 70 }}>
      <div className="tank" />
      <div className="roof" />

      <div className="wall">
        {floorNames.map((floor) => (
          <div key={floor} className="mb-4 flex items-center gap-3">
            <p className="w-4 shrink-0 text-sm font-semibold" title={`Floor ${floor}`}>
              {floor === 'Other' ? '–' : floor}
            </p>

            <div
              className="grid flex-1 gap-3"
              style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
            >
              {floors[floor].map((flat) => (
                <button
                  key={flat.id}
                  type="button"
                  onClick={() => onSelect(flat)}
                  aria-label={`Flat ${flat.flatNumber}, ${flat.residentId === null ? 'empty' : 'occupied'}`}
                  className={`window ${matches(flat) ? '' : 'window-dim'}`}
                >
                  {flat.residentId !== null && (
                    <span
                      className="light"
                      style={{ animationDelay: `${occupied.indexOf(flat) * 250 + 900}ms` }}
                    />
                  )}
                  <span className="window-number">{flat.flatNumber}</span>
                </button>
              ))}

              {/* Fill the rest of the floor so that the wall is not empty. */}
              {Array.from({ length: Math.max(0, columns - floors[floor].length) }, (_, i) => (
                <div key={i} className="shutter" />
              ))}
            </div>
          </div>
        ))}

        <div className="door" />
      </div>
    </section>
  )
}

export default Building
