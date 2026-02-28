import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/client'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setStatus('Creating account...')

    try {
      await api.post('/auth/register', {
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
      })
      setStatus('Account created. Redirecting to login...')
      setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: { email: form.email, justRegistered: true },
        })
      }, 800)
    } catch (err) {
      setStatus('')
      const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:4000'
      setError(
        err.response?.data?.message ||
        err.message ||
        `Failed to register. Verify backend is running at ${apiBase}`
      )
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 rounded-2xl bg-card p-6 shadow-lg">
      <div>
        <h1 className="text-2xl font-semibold text-text">Create account</h1>
        <p className="mt-2 text-sm text-gray-500">
          Register to start tracking expenses securely.
        </p>
      </div>

      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="text-sm font-medium text-gray-700">
          Name
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-emerald-200"
            placeholder="John Doe"
            required
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-emerald-200"
            placeholder="you@email.com"
            required
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Password
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-emerald-200"
            placeholder="••••••••"
            required
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Phone Number
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-emerald-200"
            placeholder="+1 555 000 0000"
            required
          />
        </label>
        <button
          type="submit"
          className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Register
        </button>
      </form>

      {status && <p className="text-sm text-emerald-600">{status}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}

      <p className="text-sm text-gray-500">
        Already have an account?{' '}
        <Link className="font-semibold text-primary" to="/login">
          Login here
        </Link>
      </p>
    </div >
  )
}
