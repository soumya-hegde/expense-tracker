import { useEffect, useMemo, useState } from 'react'
import api from '../api/client'

function normalizeDate(rawDate) {
  if (!rawDate) return ''

  const cleaned = rawDate
    .toLowerCase()
    .replace(/,/g, ' ')
    .replace(/\b(\d{1,2})(st|nd|rd|th)\b/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()

  const monthMap = {
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12,
  }

  function normalizeYear(yearText) {
    const yearNum = Number(yearText)
    if (!Number.isFinite(yearNum)) return null
    if (yearText.length === 2) {
      return yearNum <= 49 ? 2000 + yearNum : 1900 + yearNum
    }
    return yearNum
  }

  function toIso(year, month, day) {
    const y = Number(year)
    const m = Number(month)
    const d = Number(day)
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return ''
    if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return ''

    const dt = new Date(Date.UTC(y, m - 1, d))
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== m || dt.getUTCDate() !== d) {
      return ''
    }

    return `${String(y)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }

  const isoLike = cleaned.match(/^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/)
  if (isoLike) {
    const [, y, m, d] = isoLike
    return toIso(y, m, d)
  }

  const textualDmy = cleaned.match(/^(\d{1,2})\s+([a-z]{3,9})\s+(\d{2,4})$/i)
  if (textualDmy) {
    const [, d, monthText, yText] = textualDmy
    const m = monthMap[monthText.toLowerCase()]
    const y = normalizeYear(yText)
    return m && y ? toIso(y, m, d) : ''
  }

  const textualMdy = cleaned.match(/^([a-z]{3,9})\s+(\d{1,2})\s+(\d{2,4})$/i)
  if (textualMdy) {
    const [, monthText, d, yText] = textualMdy
    const m = monthMap[monthText.toLowerCase()]
    const y = normalizeYear(yText)
    return m && y ? toIso(y, m, d) : ''
  }

  const numeric = cleaned.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})$/)
  if (numeric) {
    const [, a, b, yText] = numeric
    const y = normalizeYear(yText)
    if (!y) return ''
    const asDmy = toIso(y, b, a)
    if (asDmy) return asDmy
    const asMdy = toIso(y, a, b)
    if (asMdy) return asMdy
  }

  return ''
}

function extractAmounts(inputText) {
  const matches = [
    ...inputText.matchAll(
      /(?:\$|rs\.?|inr)?\s*([0-9]{1,3}(?:[,\s][0-9]{3})*(?:\.[0-9]{1,2})|[0-9]+(?:\.[0-9]{1,2})?)/gi
    ),
  ]

  return matches
    .map((match) => Number(match[1].replace(/[,\s]/g, '')))
    .filter((value) => Number.isFinite(value) && value > 0 && value < 100000000)
}

function extractDateFromText(text, lines) {
  const dateHintLine = lines.find((line) =>
    /\b(date|invoice date|bill date|txn date|transaction date)\b/i.test(line)
  )

  if (dateHintLine) {
    const direct = normalizeDate(dateHintLine)
    if (direct) return direct
  }

  const candidates = [
    ...text.matchAll(/\b\d{4}[-/. ]\d{1,2}[-/. ]\d{1,2}\b/g),
    ...text.matchAll(/\b\d{1,2}[-/. ]\d{1,2}[-/. ]\d{2,4}\b/g),
    ...text.matchAll(/\b\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]{3,9}\s+\d{2,4}\b/gi),
    ...text.matchAll(/\b[A-Za-z]{3,9}\s+\d{1,2}(?:st|nd|rd|th)?[,]?\s+\d{2,4}\b/gi),
  ]

  for (const match of candidates) {
    const parsed = normalizeDate(match[0])
    if (parsed) return parsed
  }

  return ''
}

function parseReceiptText(text) {
  if (!text) return null

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const titleLine = lines.find(
    (line) =>
      line.length >= 3 &&
      line.length <= 40 &&
      !/invoice|receipt|tax|bill no|gst|total|amount/i.test(line)
  )

  const priorityLines = lines.filter((line) =>
    /\b(grand total|net total|total amount|amount due|invoice total|balance due)\b/i.test(line)
  )
  const totalLines = lines.filter(
    (line) => /\btotal\b/i.test(line) && !/\bsub[\s-]?total\b/i.test(line)
  )

  let amountValue = null

  for (const line of [...priorityLines, ...totalLines]) {
    const values = extractAmounts(line)
    if (values.length) {
      amountValue = Math.max(...values)
      break
    }
  }

  if (amountValue == null) {
    const fallbackLines = lines.filter((line) =>
      /\b(amount|paid|due|payable)\b/i.test(line)
    )
    for (const line of fallbackLines) {
      const values = extractAmounts(line)
      if (values.length) {
        amountValue = Math.max(...values)
        break
      }
    }
  }

  if (amountValue == null) {
    const allValues = extractAmounts(text)
    amountValue = allValues.length ? Math.max(...allValues) : null
  }

  return {
    title: titleLine || '',
    date: extractDateFromText(text, lines),
    amount: amountValue != null ? Number(amountValue).toFixed(2) : '',
    description: lines.slice(0, 5).join(' | ').slice(0, 220),
  }
}

export default function Expenses() {
  const [categories, setCategories] = useState([])
  const [expenses, setExpenses] = useState([])
  const [showSuccess, setShowSuccess] = useState(false)
  const [status, setStatus] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [isExtracting, setIsExtracting] = useState(false)
  const [ocrStatus, setOcrStatus] = useState('')

  const [form, setForm] = useState({
    date: '',
    title: '',
    amount: '',
    category: '',
    description: '',
    receipt: null,
  })

  const total = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  )

  const monthTotal = useMemo(() => {
    const now = new Date()
    return expenses.reduce((sum, item) => {
      const dt = new Date(item.date)
      if (dt.getMonth() === now.getMonth() && dt.getFullYear() === now.getFullYear()) {
        return sum + item.amount
      }
      return sum
    }, 0)
  }, [expenses])

  const averageExpense = useMemo(() => {
    if (!expenses.length) return 0
    return total / expenses.length
  }, [expenses, total])

  const topCategory = useMemo(() => {
    if (!expenses.length) return 'No data'

    const bucket = {}
    expenses.forEach((item) => {
      const key = item.category?.name || 'Uncategorized'
      bucket[key] = (bucket[key] || 0) + item.amount
    })

    return Object.entries(bucket).sort((a, b) => b[1] - a[1])[0]?.[0] || 'No data'
  }, [expenses])

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/expenses')])
      .then(([catRes, expRes]) => {
        const loadedCategories = catRes.data.categories || []
        setCategories(loadedCategories)
        setExpenses(expRes.data.expenses || [])

        if (loadedCategories.length) {
          setForm((prev) => ({ ...prev, category: loadedCategories[0]._id }))
        }
      })
      .catch(() => {
        setStatus('Failed to load data')
      })
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null
    setForm((prev) => ({ ...prev, receipt: file }))
  }

  async function handleCreateCategory(event) {
    event.preventDefault()
    const trimmedName = newCategoryName.trim()
    if (!trimmedName) return

    setStatus('Creating category...')
    try {
      const response = await api.post('/categories', { name: trimmedName })
      const created = response.data.category
      setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)))
      setForm((prev) => ({ ...prev, category: created._id }))
      setNewCategoryName('')
      setStatus('Category created and selected')
    } catch (err) {
      setStatus(err.response?.data?.message || 'Failed to create category')
    }
  }

  async function handleExtractReceipt() {
    if (!form.receipt) {
      setOcrStatus('Please choose a receipt image first.')
      return
    }

    if (!form.receipt.type.startsWith('image/')) {
      setOcrStatus('OCR prefill supports image files only (JPG/PNG/WebP).')
      return
    }

    setIsExtracting(true)
    setOcrStatus('Reading receipt using OCR...')

    let worker
    try {
      const { createWorker } = await import('tesseract.js')
      worker = await createWorker('eng')
      const { data } = await worker.recognize(form.receipt)
      const extracted = parseReceiptText(data?.text || '')

      if (!extracted) {
        setOcrStatus('No readable text found in receipt.')
        return
      }

      setForm((prev) => ({
        ...prev,
        title: extracted.title || prev.title,
        amount: extracted.amount || prev.amount,
        date: extracted.date || prev.date,
        description: extracted.description || prev.description,
      }))
      setOcrStatus('Receipt data extracted. Review and edit before saving.')
    } catch (err) {
      setOcrStatus(err.message || 'Failed to extract receipt text')
    } finally {
      if (worker) {
        await worker.terminate()
      }
      setIsExtracting(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus('Saving...')

    const data = new FormData()
    data.append('date', form.date)
    data.append('title', form.title)
    data.append('amount', form.amount)
    if (form.category) data.append('category', form.category)
    if (form.description) data.append('description', form.description)
    if (form.receipt) data.append('receipt', form.receipt)

    try {
      const response = await api.post('/expenses', data)
      setExpenses((prev) => [response.data.expense, ...prev])
      setShowSuccess(true)
      setStatus('Expense saved')
      setTimeout(() => setShowSuccess(false), 2400)
    } catch (err) {
      setStatus(err.response?.data?.message || 'Failed to save expense')
    }
  }

  return (
    <div className="expense-dashboard grid gap-6">
      <section className="dashboard-hero overflow-hidden rounded-[28px] p-6 shadow-xl lg:p-8">
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-indigo-100/90">
              Personal Finance Board
            </p>
            <h1 className="max-w-2xl text-3xl font-black leading-tight text-white md:text-4xl">
              Track every rupee with a dashboard that actually feels alive.
            </h1>
            <p className="max-w-xl text-sm text-indigo-100/90 md:text-base">
              Add expenses, auto-read receipts, and monitor where money moves each month.
            </p>
            <div className="flex flex-wrap gap-3">
              <span className="dashboard-chip">{expenses.length} entries</span>
              <span className="dashboard-chip">Top category: {topCategory}</span>
              <span className="dashboard-chip">OCR enabled</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <article className="dashboard-stat-card">
              <p>Total Spend</p>
              <h2>{'\u20B9'}{total.toFixed(2)}</h2>
            </article>
            <article className="dashboard-stat-card">
              <p>This Month</p>
              <h2>{'\u20B9'}{monthTotal.toFixed(2)}</h2>
            </article>
            <article className="dashboard-stat-card">
              <p>Average Expense</p>
              <h2>{'\u20B9'}{averageExpense.toFixed(2)}</h2>
            </article>
          </div>
        </div>
        <div className="dashboard-hero-orb dashboard-hero-orb-a" />
        <div className="dashboard-hero-orb dashboard-hero-orb-b" />
      </section>

      {showSuccess && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          Expense saved successfully.
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <div className="dashboard-panel rounded-3xl p-5 lg:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Add New Expense</h2>
              <p className="mt-1 text-sm text-slate-500">
                Fast entry, instant OCR assist, and inline category management.
              </p>
            </div>
          </div>

          <form className="grid gap-5" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="dashboard-field">
                Date
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  required
                />
              </label>
              <label className="dashboard-field">
                Title
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Groceries"
                  required
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="dashboard-field">
                Amount
                <input
                  type="number"
                  name="amount"
                  value={form.amount}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  required
                />
              </label>

              <div className="grid gap-2">
                <label className="dashboard-field">
                  Category
                  <select name="category" value={form.category} onChange={handleChange}>
                    {categories.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(event) => setNewCategoryName(event.target.value)}
                    placeholder="Create category"
                    className="dashboard-inline-input"
                  />
                  <button type="button" onClick={handleCreateCategory} className="dashboard-btn dashboard-btn-ink">
                    Add
                  </button>
                </div>
              </div>
            </div>

            <label className="dashboard-field">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={4}
                placeholder="Note about this expense"
              />
            </label>

            <div className="dashboard-upload rounded-2xl p-4">
              <p className="text-sm font-bold text-slate-800">Receipt Upload + OCR</p>
              <p className="mt-1 text-xs text-slate-500">Use image files for OCR prefill.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  id="receipt-upload"
                  type="file"
                  name="receipt"
                  accept="image/*,.pdf,.xls,.xlsx"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label htmlFor="receipt-upload" className="dashboard-btn dashboard-btn-primary cursor-pointer">
                  Choose receipt file
                </label>
                <button
                  type="button"
                  onClick={handleExtractReceipt}
                  disabled={isExtracting}
                  className="dashboard-btn dashboard-btn-success disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isExtracting ? 'Extracting...' : 'Prefill from receipt'}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {form.receipt ? `Selected: ${form.receipt.name}` : 'No file selected'}
              </p>
              {ocrStatus && <p className="mt-1 text-xs text-slate-600">{ocrStatus}</p>}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">{status || 'Ready to record your next transaction.'}</p>
              <button type="submit" className="dashboard-btn dashboard-btn-primary px-6 py-3">
                Save expense
              </button>
            </div>
          </form>
        </div>

        <aside className="grid gap-6">
          <div className="dashboard-panel rounded-3xl p-5 lg:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Recent Transactions</h3>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                Latest {Math.min(expenses.length, 6)}
              </span>
            </div>

            <div className="grid gap-3">
              {expenses.slice(0, 6).map((item) => (
                <article key={item._id} className="dashboard-txn-card">
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">{item.category?.name || 'Uncategorized'}</p>
                  </div>
                  <p className="text-sm font-black text-indigo-700">{'\u20B9'}{item.amount.toFixed(2)}</p>
                </article>
              ))}
              {!expenses.length && (
                <p className="rounded-xl bg-slate-50 px-3 py-4 text-sm text-slate-500">
                  No expenses yet. Add one using the form.
                </p>
              )}
            </div>
          </div>

          <div className="dashboard-panel rounded-3xl p-5 lg:p-6">
            <h3 className="text-lg font-black text-slate-900">Momentum</h3>
            <p className="mt-2 text-sm text-slate-600">
              Keep entries consistent. High-quality data means better stats and cleaner category insights.
            </p>
            <div className="mt-4 grid gap-2">
              <div className="dashboard-mini-stat">
                <span>Categories</span>
                <strong>{categories.length}</strong>
              </div>
              <div className="dashboard-mini-stat">
                <span>Last entry</span>
                <strong>{expenses[0]?.title || 'No expenses yet'}</strong>
              </div>
            </div>
          </div>
        </aside>
      </section>
    </div>
  )
}
