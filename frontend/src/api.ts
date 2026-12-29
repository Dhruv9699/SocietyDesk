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

export type Bill = {
  id: number
  flatId: number
  flatNumber: string
  billMonth: string // the first day of the month, like "2027-01-01"
  amount: number
  paidAmount: number
  dueDate: string
}

export function getBills() {
  return request<Bill[]>('/bills')
}

// month looks like "2027-01"
export function createBills(month: string, amount: number, dueDate: string) {
  return request<{ created: number }>('/bills', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ month, amount, dueDate }),
  })
}

export type PaymentMethod = 'upi' | 'cash' | 'bank_transfer'

export function createPayment(billId: number, amount: number, method: PaymentMethod) {
  return request<{ id: number }>('/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ billId, amount, method }),
  })
}

export type ComplaintStatus = 'open' | 'in_progress' | 'resolved'

export type Complaint = {
  id: number
  residentId: number
  title: string
  description: string
  status: ComplaintStatus
  createdAt: string
}

export function getComplaints() {
  return request<Complaint[]>('/complaints')
}

export function createComplaint(residentId: number, title: string, description: string) {
  return request<Complaint>('/complaints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ residentId, title, description }),
  })
}

export function updateComplaintStatus(id: number, status: ComplaintStatus) {
  return request<Complaint>(`/complaints/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}
