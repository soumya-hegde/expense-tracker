import { useEffect, useState } from 'react'
import api from '../api/client'

export default function Categories() {
  const [categories, setCategories] = useState([])
  const [name, setName] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  async function fetchCategories() {
    const response = await api.get('/categories')
    setCategories(response.data.categories || [])
  }

  useEffect(() => {
    fetchCategories().catch((err) => {
      setError(err.response?.data?.message || 'Failed to load categories')
    })
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setStatus('Saving...')

    try {
      const response = await api.post('/categories', { name })
      setCategories((prev) => [response.data.category, ...prev])
      setName('')
      setStatus('Category created')
    } catch (err) {
      setStatus('')
      setError(err.response?.data?.message || 'Failed to create category')
    }
  }

  return (
    <div className="grid gap-6">
      <div className="rounded-2xl bg-card p-6 shadow-md">
        <h1 className="text-2xl font-semibold text-text">Categories</h1>
        <p className="mt-2 text-sm text-gray-500">
          Create categories like travel, food, rent, and bills.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4 sm:flex-row">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New category name"
            className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-emerald-200"
            required
          />
          <button
            type="submit"
            className="rounded-2xl bg-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Add category
          </button>
        </form>

        {status && <p className="mt-3 text-sm text-emerald-600">{status}</p>}
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <div key={category._id} className="rounded-2xl bg-card p-4 shadow-sm">
            <p className="text-sm font-semibold text-text">{category.name}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
