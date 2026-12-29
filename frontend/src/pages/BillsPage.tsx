import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, createBills, createPayment, getBills } from '../api.ts'
import type { Bill, PaymentMethod } from '../api.ts'
import { billStatus, formatDate, formatMoney, formatMonth } from '../bills.ts'
import type { BillStatus } from '../bills.ts'
import Header from '../components/Header.tsx'
import type { Page } from '../components/Header.tsx'
import Panel from '../components/Panel.tsx'
import SkyButton from '../components/SkyButton.tsx'

const fieldClass =
  'mt-1 block min-h-11 w-full rounded-card border border-field bg-background px-3'
const buttonClass =
  'min-h-11 rounded-card bg-primary px-5 font-semibold text-background hover:bg-primary-dark disabled:opacity-60'

const statusColor: Record<BillStatus, string> = {
  Paid: 'text-success',
  Overdue: 'text-danger',
  'Part paid': 'text-warning',
  Unpaid: 'text-text',
}

// The same table is used two times: for unpaid bills and for paid bills.
// Only the unpaid table gets onPay, so only its rows have a button.
function BillsTable({ bills, onPay }: { bills: Bill[]; onPay?: (bill: Bill) => void }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-card bg-surface">
      <table className="w-full table-fixed text-left whitespace-nowrap max-sm:min-w-3xl">
        <thead>
          <tr className="border-b border-line text-muted">
            <th scope="col" className="px-5 py-3 font-semibold">Flat</th>
            <th scope="col" className="px-5 py-3 font-semibold">Status</th>
            <th scope="col" className="px-5 py-3 text-right font-semibold">Amount</th>
            <th scope="col" className="px-5 py-3 text-right font-semibold">Paid</th>
            <th scope="col" className="px-5 py-3 font-semibold">Due date</th>
            {onPay && <th scope="col" className="px-5 py-3 font-semibold">Payment</th>}
          </tr>
        </thead>
        <tbody>
          {bills.map((bill) => (
            <tr key={bill.id} className="border-b border-line last:border-0">
              <td className="px-5 py-3 font-semibold">{bill.flatNumber}</td>
              <td className={`px-5 py-3 font-semibold ${statusColor[billStatus(bill)]}`}>
                {billStatus(bill)}
              </td>
              <td className="px-5 py-3 text-right tabular-nums">{formatMoney(bill.amount)}</td>
              <td className="px-5 py-3 text-right tabular-nums">{formatMoney(bill.paidAmount)}</td>
              <td className="px-5 py-3">{formatDate(bill.dueDate)}</td>
              {onPay && (
                <td className="px-5 py-1">
                  <button
                    type="button"
                    onClick={() => onPay(bill)}
                    aria-label={`Record payment for flat ${bill.flatNumber}`}
                    className="min-h-11 font-semibold text-primary underline underline-offset-4 hover:text-text"
                  >
                    Record
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BillsPage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const [bills, setBills] = useState<Bill[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [chosenMonth, setChosenMonth] = useState('')
  const [message, setMessage] = useState('')

  // The "Create bills" form
  const [creating, setCreating] = useState(false)
  const [month, setMonth] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // The "Record payment" form
  const [payingBill, setPayingBill] = useState<Bill | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('upi')

  function loadBills() {
    return getBills()
      .then((list) => {
        setBills(list)
        setLoadState('ready')
      })
      .catch(() => setLoadState('failed'))
  }

  useEffect(() => {
    loadBills()
  }, [])

  function closeForm() {
    setCreating(false)
    setFormError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')

    if (month === '' || dueDate === '' || !(Number(amount) >= 1)) {
      setFormError('Fill in the month, the due date and an amount of at least 1.')
      return
    }
    if (dueDate < `${month}-01`) {
      setFormError('The due date cannot be before the bill month.')
      return
    }

    setSaving(true)
    try {
      const result = await createBills(month, Number(amount), dueDate)
      await loadBills()
      setChosenMonth(`${month}-01`)
      setMessage(`${result.created} bills created for ${formatMonth(`${month}-01`)}.`)
      closeForm()
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFormError('Every flat already has a bill for this month.')
      } else {
        setFormError('Could not create the bills. Check that the backend is running, then try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  function openPayment(bill: Bill) {
    setPayingBill(bill)
    setPayAmount(String(bill.amount - bill.paidAmount)) // most people pay the full amount
    setFormError('')
    setMessage('')
  }

  function closePayment() {
    setPayingBill(null)
    setFormError('')
  }

  async function handlePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!payingBill) return
    setFormError('')

    const value = Number(payAmount)
    if (!(value >= 1)) {
      setFormError('Enter an amount of at least 1.')
      return
    }

    setSaving(true)
    try {
      await createPayment(payingBill.id, value, method)
      await loadBills()
      setMessage(`${formatMoney(value)} recorded for flat ${payingBill.flatNumber}.`)
      closePayment()
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFormError('This is more than the pending amount. Check the number.')
      } else {
        setFormError('Could not save the payment. Check that the backend is running, then try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  // The backend sends the newest month first. A Set removes the repeated months.
  const months = [...new Set(bills.map((bill) => bill.billMonth))]
  const currentMonth = chosenMonth || months[0]
  const monthBills = bills
    .filter((bill) => bill.billMonth === currentMonth)
    .sort((a, b) => a.flatNumber.localeCompare(b.flatNumber, undefined, { numeric: true }))

  // filter() makes a new list, so each bill goes into exactly one of these two.
  const unpaidBills = monthBills.filter((bill) => billStatus(bill) !== 'Paid')
  const paidBills = monthBills.filter((bill) => billStatus(bill) === 'Paid')

  const total = monthBills.reduce((sum, bill) => sum + bill.amount, 0)
  const collected = monthBills.reduce((sum, bill) => sum + bill.paidAmount, 0)
  const percent = total === 0 ? 0 : Math.min(100, Math.round((collected / total) * 100))

  return (
    <div className="scene flex min-h-dvh flex-col">
      <div className="stars" />
      <SkyButton />
      <div className="skyline" />
      <div className="ground" />

      <Header
        page="bills"
        onNavigate={onNavigate}
        actionLabel="Create bills"
        onAction={() => setCreating(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-24">
        <h1 className="text-4xl font-semibold">Bills</h1>
        <p role="status" className="mt-3 text-success empty:hidden">{message}</p>

        {loadState === 'loading' && <p className="mt-6">Loading bills...</p>}

        {loadState === 'failed' && (
          <div role="alert" className="mt-6 rounded-card bg-surface p-6">
            <p className="font-semibold text-danger">Could not load bills</p>
            <p className="mt-1">Check that the backend is running on port 8080, then try again.</p>
            <button
              type="button"
              onClick={() => {
                setLoadState('loading')
                loadBills()
              }}
              className={`mt-4 ${buttonClass}`}
            >
              Try again
            </button>
          </div>
        )}

        {loadState === 'ready' && bills.length === 0 && (
          <p className="mt-6 rounded-card bg-surface p-6">
            No bills yet. Use "Create bills" to bill every flat for a month.
          </p>
        )}

        {loadState === 'ready' && bills.length > 0 && (
          <>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
              <label className="block w-56">
                Month
                <select
                  value={currentMonth}
                  onChange={(event) => setChosenMonth(event.target.value)}
                  className={fieldClass}
                >
                  {months.map((value) => (
                    <option key={value} value={value}>{formatMonth(value)}</option>
                  ))}
                </select>
              </label>

              <div className="w-full sm:w-96">
                <p>
                  <span className="text-2xl font-semibold">{formatMoney(collected)}</span>{' '}
                  collected of {formatMoney(total)}
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">
                  <div className="bar h-full bg-primary" style={{ width: `${percent}%` }} />
                </div>
              </div>
            </div>

            <section className="mt-10">
              <h2 className="text-2xl font-semibold">Not paid ({unpaidBills.length})</h2>
              {unpaidBills.length === 0 ? (
                <p className="mt-3 rounded-card bg-surface p-5">Every flat has paid for this month.</p>
              ) : (
                <BillsTable bills={unpaidBills} onPay={openPayment} />
              )}
            </section>

            <section className="mt-10">
              <h2 className="text-2xl font-semibold">Paid ({paidBills.length})</h2>
              {paidBills.length === 0 ? (
                <p className="mt-3 rounded-card bg-surface p-5">No flat has paid for this month yet.</p>
              ) : (
                <BillsTable bills={paidBills} />
              )}
            </section>
          </>
        )}
      </main>

      {payingBill && (
        <Panel title={`Flat ${payingBill.flatNumber}`} onClose={closePayment}>
          <p className="mt-4 text-muted">
            {formatMonth(payingBill.billMonth)}, pending{' '}
            {formatMoney(payingBill.amount - payingBill.paidAmount)}
          </p>
          <form onSubmit={handlePayment} noValidate className="mt-6">
            <label className="block">
              Amount received (₹)
              <input type="number" min="1" value={payAmount} onChange={(event) => setPayAmount(event.target.value)} className={fieldClass} />
            </label>
            <label className="mt-5 block">
              Payment method
              <select value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)} className={fieldClass}>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank transfer</option>
              </select>
            </label>
            <p role="alert" className="mt-4 text-danger empty:hidden">{formError}</p>
            <button type="submit" disabled={saving} className={`mt-6 w-full ${buttonClass}`}>
              {saving ? 'Saving...' : 'Record payment'}
            </button>
          </form>
        </Panel>
      )}

      {creating && (
        <Panel title="Create bills" onClose={closeForm}>
          <p className="mt-4 text-muted">
            This creates one bill for every flat that has no bill for the month.
          </p>
          <form onSubmit={handleSubmit} noValidate className="mt-6">
            <label className="block">
              Month
              <input type="month" placeholder="2027-01" value={month} onChange={(event) => setMonth(event.target.value)} className={fieldClass} />
            </label>
            <label className="mt-5 block">
              Amount per flat (₹)
              <input type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className={fieldClass} />
            </label>
            <label className="mt-5 block">
              Due date
              <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className={fieldClass} />
            </label>
            <p id="form-error" role="alert" className="mt-4 text-danger empty:hidden">{formError}</p>
            <button type="submit" disabled={saving} className={`mt-6 w-full ${buttonClass}`}>
              {saving ? 'Creating...' : 'Create bills'}
            </button>
          </form>
        </Panel>
      )}
    </div>
  )
}

export default BillsPage
