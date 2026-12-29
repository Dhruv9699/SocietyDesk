import type { Bill } from './api.ts'

// Small helpers used by both pages.

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 })

export function formatMoney(amount: number) {
  return rupees.format(amount)
}

export function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatMonth(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

// Today in the user's own time zone, like "2026-12-29".
function today() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export type BillStatus = 'Paid' | 'Overdue' | 'Part paid' | 'Unpaid'

export function billStatus(bill: Bill): BillStatus {
  if (bill.paidAmount >= bill.amount) return 'Paid'
  // Dates written as year-month-day can be compared as text.
  if (bill.dueDate < today()) return 'Overdue'
  return bill.paidAmount > 0 ? 'Part paid' : 'Unpaid'
}

// A Set holds each flat only once, even if the flat has two overdue bills.
export function findOverdueFlatIds(bills: Bill[]) {
  return new Set(
    bills.filter((bill) => billStatus(bill) === 'Overdue').map((bill) => bill.flatId),
  )
}
