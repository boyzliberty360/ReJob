import { useState } from "react"
import { supabase } from "../lib/supabase"
import { useNavigate, Link } from "react-router-dom"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const navigate = useNavigate()

  const handleLogin = async () => {
    setError("")
    if (!email || !password) {
      setError("Please enter email and password")
      return
    }

    setLoading(true)
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (loginError) {
      setError(loginError.message)
    } else {
      navigate("/dashboard")
    }
    setLoading(false)
  }

  return (
    <div className="h-screen flex items-center justify-center bg-gray-800 bg-[url('/background.jpg')] bg-cover bg-center">
      <div className="backdrop-blur-lg bg-white/20 rounded-3xl p-10 w-96 flex flex-col gap-4 shadow-lg border border-white/30">
        <h1 className="text-3xl font-bold text-white text-center mb-4">Sign In</h1>

        {error && <p className="text-red-300 text-sm text-center">{error}</p>}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="p-3 rounded-lg bg-white/30 text-white placeholder-white outline-none border border-white/40 focus:border-green-400 transition"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="p-3 rounded-lg bg-white/30 text-white placeholder-white outline-none border border-white/40 focus:border-green-400 transition"
        />

        <button
          onClick={handleLogin}
          disabled={loading}
          className="bg-green-400/70 hover:bg-green-400 disabled:opacity-50 text-white font-semibold py-2 rounded-lg shadow-lg transition mt-2"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <div className="text-center text-white text-sm mt-2">
          Don't have an account?
          <Link to="/signup" className="text-blue-300 hover:text-blue-200 ml-1">
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  )
}