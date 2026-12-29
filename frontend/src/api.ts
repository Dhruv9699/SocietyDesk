// These types match the JSON sent by the Spring Boot backend.
export type Flat = {
  id: number
  flatNumber: string
  residentId: number | null
}

export type Resident = {
  id: number
  name: string
  phone: string
  role: string
}

export class ApiError extends Error {
  status: number

  constructor(status: number) {
    super(`Request failed with status ${status}`)
    this.status = status
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, options)
  // fetch does not throw for 409 or 500, so we check the status ourselves.
  if (!response.ok) {
    throw new ApiError(response.status)
  }
  return response.json()
}

export function getFlats() {
  return request<Flat[]>('/flats')
}

export function getResidents() {
  return request<Resident[]>('/residents')
}

export function createFlat(flatNumber: string, residentId: number | null) {
  return request<Flat>('/flats', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ flatNumber, residentId }),
  })
}
