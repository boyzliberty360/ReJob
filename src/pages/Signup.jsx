import { useState } from "react"
import { supabase } from "../lib/supabase"
import { useNavigate, Link } from "react-router-dom"

export default function Signup() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState("user")
  const [company, setCompany] = useState("")
  const [contact, setContact] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const navigate = useNavigate()

  const handleSignup = async () => {
    setError("")
    if (!name || !email || !password) {
      setError("Please fill all fields")
      return
    }

    setLoading(true)
    const metadata = { name, role }
    if (role === 'employer') {
      metadata.company = company
      metadata.contact = contact
    }

    const { error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata }
    })

    if (signupError) {
      setError(signupError.message)
    } else {
      navigate("/dashboard")
    }
    setLoading(false)
  }

  return (
    <div className="h-screen flex items-center justify-center bg-gray-800 bg-[url('/background.jpg')] bg-cover bg-center">
      <div className="backdrop-blur-lg bg-white/20 rounded-3xl p-10 w-96 flex flex-col gap-4 shadow-lg border border-white/30">
        <h1 className="text-3xl font-bold text-white text-center mb-4">Create Account</h1>

        {error && <p className="text-red-300 text-sm text-center">{error}</p>}

        <input
          type="text"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="p-3 rounded-lg bg-white/30 text-white placeholder-white outline-none border border-white/40 focus:border-blue-400 transition"
        />

        <div className="flex items-center gap-4 mt-2 text-white text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="role" value="user" checked={role==='user'} onChange={() => setRole('user')} />
            Regular User
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="role" value="employer" checked={role==='employer'} onChange={() => setRole('employer')} />
            Employer
          </label>
        </div>

        {role === 'employer' && (
          <>
            <input
              type="text"
              placeholder="Company Name"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="p-3 rounded-lg bg-white/30 text-white placeholder-white outline-none border border-white/40 focus:border-blue-400 transition"
            />
            <input
              type="text"
              placeholder="Contact (phone or email)"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="p-3 rounded-lg bg-white/30 text-white placeholder-white outline-none border border-white/40 focus:border-blue-400 transition"
            />
          </>
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="p-3 rounded-lg bg-white/30 text-white placeholder-white outline-none border border-white/40 focus:border-blue-400 transition"
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="p-3 rounded-lg bg-white/30 text-white placeholder-white outline-none border border-white/40 focus:border-blue-400 transition"
        />

        <button
          onClick={handleSignup}
          disabled={loading}
          className="bg-blue-400/70 hover:bg-blue-400 disabled:opacity-50 text-white font-semibold py-2 rounded-lg shadow-lg transition mt-2"
        >
          {loading ? "Creating..." : "Sign Up"}
        </button>

        <div className="text-center text-white text-sm mt-2">
          Already have an account?
          <Link to="/login" className="text-blue-300 hover:text-blue-200 ml-1">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  )
}
