import { useEffect, useMemo, useState } from 'react'
import { Pie, Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import api from '../api/client'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

export default function Stats() {
  const [expenses, setExpenses] = useState([])
  const [status, setStatus] = useState('')

  useEffect(() => {
    api
      .get('/expenses')
      .then((response) => setExpenses(response.data.expenses || []))
      .catch(() => setStatus('Failed to load stats'))
  }, [])

  const byCategory = useMemo(() => {
    const totals = {}
    expenses.forEach((item) => {
      const key = item.category?.name || 'Uncategorized'
      totals[key] = (totals[key] || 0) + item.amount
    })
    return totals
  }, [expenses])

  const byMonth = useMemo(() => {
    const totals = {}
    expenses.forEach((item) => {
      const date = new Date(item.date)
      const key = date.toLocaleString('default', { month: 'short', year: 'numeric' })
      totals[key] = (totals[key] || 0) + item.amount
    })
    return totals
  }, [expenses])

  const categoryData = {
    labels: Object.keys(byCategory),
    datasets: [
      {
        data: Object.values(byCategory),
        backgroundColor: ['#4f46e5', '#10b981', '#f43f5e', '#f59e0b', '#22d3ee'],
      },
    ],
  }

  const monthData = {
    labels: Object.keys(byMonth),
    datasets: [
      {
        label: 'Expenses',
        data: Object.values(byMonth),
        backgroundColor: '#4f46e5',
      },
    ],
  }

  return (
    <div className="grid gap-6">
      <div className="rounded-2xl bg-card p-6 shadow-md">
        <h1 className="text-2xl font-semibold text-text">Expense insights</h1>
        <p className="mt-2 text-sm text-gray-500">
          Track expense distribution by category and month.
        </p>
        {status && <p className="mt-3 text-sm text-danger">{status}</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-card p-6 shadow-md">
          <h2 className="text-lg font-semibold text-text">By category</h2>
          <div className="mt-6">
            <Pie data={categoryData} />
          </div>
        </div>
        <div className="rounded-2xl bg-card p-6 shadow-md">
          <h2 className="text-lg font-semibold text-text">By month</h2>
          <div className="mt-6">
            <Bar data={monthData} />
          </div>
        </div>
      </div>
    </div>
  )
}
