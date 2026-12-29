import { FLOORS } from '../floors.ts'

type Props = {
  liftNumber: number // the number on the small screen, it counts while the lift moves
  chosenFloor: number
  freeOn: (floor: number) => number
  onChoose: (floor: number) => void
}

// 7, 6, 5 ... 1: the top floor is the first button, like in a real lift.
const floors = Array.from({ length: FLOORS }, (_, index) => FLOORS - index)

function Lift({ liftNumber, chosenFloor, freeOn, onChoose }: Props) {
  return (
    <nav aria-label="Lift" className="hall self-start rounded-card p-2 lg:p-4">
      {/* Screen readers read the floor title, so they don't need every number here. */}
      <p aria-hidden="true" className="lift-screen">{liftNumber}</p>

      <div className="mt-2 grid grid-cols-7 gap-0.5 lg:mt-3 lg:grid-cols-1">
        {floors.map((floor) => {
          const free = freeOn(floor)
          return (
            <button
              key={floor}
              type="button"
              onClick={() => onChoose(floor)}
              aria-label={`Floor ${floor}, ${free} free`}
              aria-current={floor === chosenFloor ? 'true' : undefined}
              className="lift-button"
            >
              <span className="lift-circle">{floor}</span>
              <span className="text-xs lg:text-sm">{free} free</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export default Lift
