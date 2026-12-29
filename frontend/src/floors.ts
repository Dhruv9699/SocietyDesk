// Used by the building outside and by the lift inside, so both have the same floors.
export const FLOORS = 7
export const FLATS_PER_FLOOR = 10

// '302' -> '3', '1204' -> '12'. Numbers like 'A-2' go to 'Other'.
export function floorOf(flatNumber: string) {
  return /^\d{3,4}$/.test(flatNumber) ? flatNumber.slice(0, -2) : 'Other'
}
