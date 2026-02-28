import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [form, setForm] = useState({
    email: location.state?.email || "",
    password: "",
    otp: "",
    channel: "email",
  });
  const [step, setStep] = useState("request");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (location.state?.justRegistered) {
      setStatus(
        "Account created. Choose where to receive OTP and continue login.",
      );
    }
  }, [location.state]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleRequestOtp(event) {
    event.preventDefault();
    setError("");
    setStatus("Sending OTP...");

    try {
      await api.post("/auth/login", {
        email: form.email,
        password: form.password,
        channel: form.channel,
      });
      const targetText = form.channel === "phone" ? "phone number" : "email";
      setStatus(`OTP sent to your ${targetText}.`);
      setStep("verify");
    } catch (err) {
      setStatus("");
      setError(
        err.response?.data?.message ||
          "Failed to send OTP. Invalid credentials.",
      );
    }
  }

  async function handleVerify(event) {
    event.preventDefault();
    setError("");
    setStatus("Verifying OTP...");

    try {
      const payload = {
        email: form.email,
        otp: form.otp,
      };

      const response = await api.post("/auth/verify-otp", payload);
      login(response.data.token);
      navigate("/expenses");
    } catch (err) {
      setStatus("");
      const message =
        err.response?.data?.message || err.message || "OTP verification failed";
      if (message === "Invalid OTP" || message === "OTP expired") {
        setError("OTP is expired or not correct. Please request a new OTP.");
        return;
      }
      setError(message);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 rounded-2xl bg-card p-6 shadow-lg">
      <div>
        <h1 className="text-2xl font-semibold text-text">Login</h1>
        <p className="mt-2 text-sm text-gray-500">
          Enter your email and password to securely login to Expense Tracker.
        </p>
      </div>

      <form className="grid gap-4" onSubmit={handleRequestOtp}>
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
            disabled={step === "verify"}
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
            disabled={step === "verify"}
          />
        </label>
        <fieldset className="rounded-xl border border-gray-200 p-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
            Get OTP via
          </legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700">
              <input
                type="radio"
                name="channel"
                value="email"
                checked={form.channel === "email"}
                onChange={handleChange}
                disabled={step === "verify"}
              />
              Email
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700">
              <input
                type="radio"
                name="channel"
                value="phone"
                checked={form.channel === "phone"}
                onChange={handleChange}
                disabled={step === "verify"}
              />
              Phone number
            </label>
          </div>
        </fieldset>
        {step === "request" && (
          <button
            type="submit"
            className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-black transition hover:bg-indigo-700"
          >
            Login
          </button>
        )}
      </form>

      {step === "verify" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-bold text-gray-900">Verify OTP</h2>
            <p className="mt-2 text-sm text-gray-600">
              Enter the OTP sent to your selected channel.
            </p>
            <form className="mt-4 grid gap-4" onSubmit={handleVerify}>
              <label className="text-sm font-medium text-gray-700">
                OTP
                <input
                  type="text"
                  name="otp"
                  value={form.otp}
                  onChange={handleChange}
                  className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  placeholder="6-digit code"
                  required
                />
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep("request")}
                  className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-600"
                >
                  Verify
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {status && <p className="text-sm text-emerald-600">{status}</p>}
      {error && <p className="text-sm text-danger">{error}</p>}

      <p className="text-sm text-gray-500">
        New here?{" "}
        <Link className="font-semibold text-primary" to="/register">
          Create an account
        </Link>
      </p>
    </div>
  );
}
