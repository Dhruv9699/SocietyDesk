import type { Flat } from '../api.ts'
import { buttonClass } from '../styles.ts'

type Props = {
  flat: Flat
  residentName: string | undefined
  requested: boolean
  onBook: () => void
}

// One door in the corridor. On a phone it is a row, on a computer a column.
function FlatDoor({ flat, residentName, requested, onBook }: Props) {
  const occupied = flat.residentId !== null

  return (
    <li className="flat">
      <div className="flat-wall">
        <div className={`flat-door ${occupied ? 'flat-door-lit' : ''}`}>
          <span className="flat-number">{flat.flatNumber}</span>
        </div>
      </div>

      <div className="flat-text">
        {occupied && <p className="font-bold wrap-anywhere">{residentName ?? 'Occupied'}</p>}
        {!occupied && requested && <p className="font-bold text-warning">Requested</p>}
        {!occupied && !requested && (
          <>
            <p className="font-bold text-success">Available</p>
            <button
              type="button"
              onClick={onBook}
              aria-label={`Book this flat: ${flat.flatNumber}`}
              className={`${buttonClass} lg:mt-3 lg:w-full lg:px-1`}
            >
              Book this flat
            </button>
          </>
        )}
      </div>
    </li>
  )
}

export default FlatDoor
