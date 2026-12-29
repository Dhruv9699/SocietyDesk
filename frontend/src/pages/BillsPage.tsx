import { useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { ApiError, createBills, createPayment } from '../api.ts'
import type { Bill, Flat, PaymentMethod, Resident } from '../api.ts'
import { billStatus, formatDate, formatMoney, formatMonth } from '../bills.ts'
import type { BillStatus } from '../bills.ts'
import Panel from '../components/Panel.tsx'
import { animateChange } from '../motion.ts'
import { buttonClass, fieldClass, secondaryButtonClass } from '../styles.ts'


// The text and the soft background of each status label.
const statusClass: Record<BillStatus, string> = {
  Paid: 'bg-success/15 text-success',
  Overdue: 'bg-danger/15 text-danger',
  'Part paid': 'bg-warning/15 text-warning',
  Unpaid: 'bg-track text-text',
}

type RowProps = {
  bill: Bill
  residentName: string
  onPay?: () => void // only unpaid bills have it, so only they get a button
}

function BillRow({ bill, residentName, onPay }: RowProps) {
  const status = billStatus(bill)
  return (
    <li
      className="moving-card flex flex-wrap items-center gap-x-5 gap-y-4 rounded-card bg-surface p-5"
      style={{ '--card': `bill-${bill.id}` } as CSSProperties}
    >
      <p className="min-w-12 text-2xl font-extrabold tabular-nums">{bill.flatNumber}</p>
      <div className="min-w-0 flex-1">
        <p className="font-bold wrap-anywhere">{residentName}</p>
        <p className="text-sm text-muted">Due {formatDate(bill.dueDate)}</p>
      </div>
      <div className="text-right">
        <p className="text-lg font-bold tabular-nums">{formatMoney(bill.amount)}</p>
        {status !== 'Paid' && bill.paidAmount > 0 && (
          <p className="text-sm text-muted tabular-nums">{formatMoney(bill.paidAmount)} paid</p>
        )}
        <p className={`mt-1 inline-block rounded-full px-3 py-0.5 text-sm font-bold ${statusClass[status]}`}>
          {status}
        </p>
      </div>
      {onPay && (
        <button
          type="button"
          onClick={onPay}
          aria-label={`Record payment for flat ${bill.flatNumber}`}
          className={`max-sm:w-full ${buttonClass}`}
        >
          Record payment
        </button>
      )}
    </li>
  )
}

function Arrow({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 24 24" className="mx-auto size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  )
}

type Props = {
  bills: Bill[]
  flats: Flat[]
  residents: Resident[]
  formOpen: boolean
  onCloseForm: () => void
  onBillsCreated: () => Promise<void>
  onPaid: (billId: number, amount: number) => void
}

function BillsPage({ bills, flats, residents, formOpen, onCloseForm, onBillsCreated, onPaid }: Props) {
  const [chosenMonth, setChosenMonth] = useState('')
  const [message, setMessage] = useState('')

  // The "Create bills" form
  const [month, setMonth] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // The "Record payment" form
  const [payingBill, setPayingBill] = useState<Bill | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('upi')

  function closeForm() {
    onCloseForm()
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
      await onBillsCreated() // wait, because the new bills come from the backend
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
      setMessage(`${formatMoney(value)} recorded for flat ${payingBill.flatNumber}.`)
      closePayment()
      onPaid(payingBill.id, value) // last, so the panel is closed when the row moves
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
  const currentMonth = months.includes(chosenMonth) ? chosenMonth : months[0]
  const monthIndex = months.indexOf(currentMonth)
  const olderMonth = months[monthIndex + 1] // undefined when there is no older month
  const newerMonth = months[monthIndex - 1]

  function openMonth(value: string, motion: 'month-next' | 'month-previous') {
    animateChange(motion, () => {
      setChosenMonth(value)
      setMessage('') // the message was about the other month
    })
  }

  // A bill knows its flat, and the flat knows its resident.
  function residentName(bill: Bill) {
    const flat = flats.find((item) => item.id === bill.flatId)
    return residents.find((item) => item.id === flat?.residentId)?.name ?? 'No resident'
  }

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
    <>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-32">
        <h1 className="text-4xl font-extrabold tracking-tight">Bills</h1>
        <p role="status" className="mt-3 text-success empty:hidden">{message}</p>

        {bills.length === 0 && (
          <p className="mt-6 rounded-card bg-surface p-6">
            No bills yet. Use "Create bills" to bill every flat for a month.
          </p>
        )}

        {bills.length > 0 && (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-6">
              <div className="flex items-center gap-3 max-sm:w-full max-sm:justify-between">
                <button
                  type="button"
                  onClick={() => openMonth(olderMonth, 'month-previous')}
                  disabled={!olderMonth}
                  aria-label="Older month"
                  className={`w-11 px-0! ${secondaryButtonClass}`}
                >
                  <Arrow direction="left" />
                </button>
                {/* The fixed width keeps the right arrow in one place. */}
                <h2 aria-live="polite" className="month-name text-center text-2xl font-extrabold tracking-tight sm:w-72 sm:text-3xl">
                  {formatMonth(currentMonth)}
                </h2>
                <button
                  type="button"
                  onClick={() => openMonth(newerMonth, 'month-next')}
                  disabled={!newerMonth}
                  aria-label="Newer month"
                  className={`w-11 px-0! ${secondaryButtonClass}`}
                >
                  <Arrow direction="right" />
                </button>
              </div>

              <div className="w-full rounded-card bg-surface p-6 lg:w-120">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="text-4xl font-extrabold tracking-tight tabular-nums">{formatMoney(collected)}</span>
                  <span className="text-muted">of {formatMoney(total)} collected</span>
                </p>
                <div className="mt-4 h-4 overflow-hidden rounded-full bg-track">
                  <div className="bar h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
                </div>
              </div>
            </div>

            <div className="month-lists mt-10 grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
              <section>
                <h2 className="text-xl font-bold">Not paid ({unpaidBills.length})</h2>
                {unpaidBills.length === 0 ? (
                  <p className="mt-3 rounded-card bg-surface p-5">Every flat has paid for this month.</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {unpaidBills.map((bill) => (
                      <BillRow key={bill.id} bill={bill} residentName={residentName(bill)} onPay={() => openPayment(bill)} />
                    ))}
                  </ul>
                )}
              </section>

              <section>
                <h2 className="text-xl font-bold">Paid ({paidBills.length})</h2>
                {paidBills.length === 0 ? (
                  <p className="mt-3 rounded-card bg-surface p-5">No flat has paid for this month yet.</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {paidBills.map((bill) => (
                      <BillRow key={bill.id} bill={bill} residentName={residentName(bill)} />
                    ))}
                  </ul>
                )}
              </section>
            </div>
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

      {formOpen && (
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
    </>
  )
}

export default BillsPage
