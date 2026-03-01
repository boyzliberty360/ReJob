import { useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { useNavigate, Link } from "react-router-dom";
import { User, Mail, Lock, Building, Phone } from "lucide-react";

// Stylish RJ Logo Component - rounded and modern
function RJLogo({ size = 'normal' }) {
  const sizes = {
    small: 'w-9 h-9 text-sm',
    normal: 'w-11 h-11 text-lg',
    large: 'w-16 h-16 text-xl'
  };
  
  return (
    <div className={`${sizes[size]} relative`}>
      <div className="w-full h-full rounded-full bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/40">
        <span className="font-bold text-white italic">RJ</span>
      </div>
      <div className="absolute -inset-0.5 rounded-full bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 opacity-40 blur-sm" />
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/20 to-transparent" />
    </div>
  );
}

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [company, setCompany] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSignup = useCallback(async () => {
    setError("");
    if (!name || !email || !password) {
      setError("Please fill all fields");
      return;
    }

    // Password strength validation
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (!/[A-Z]/.test(password)) {
      setError("Password must contain at least one uppercase letter");
      return;
    }
    if (!/[a-z]/.test(password)) {
      setError("Password must contain at least one lowercase letter");
      return;
    }
    if (!/[0-9]/.test(password)) {
      setError("Password must contain at least one number");
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address");
      return;
    }

    setLoading(true);
    try {
      const metadata = { name, role };
      if (role === 'employer') {
        metadata.company = company;
        metadata.contact = contact;
      }

      const { error: signupError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: metadata }
      });

      if (signupError) {
        setError(signupError.message);
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }, [name, email, password, role, company, contact, navigate]);

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="snow-bg" />
      
      <div className="content-wrapper min-h-screen flex items-center justify-center p-6">
        <div className="frost-card rounded-3xl p-10 w-full max-w-md flex flex-col gap-4">
          {/* Logo */}
          <div className="flex justify-center mb-2">
            <div className="flex items-center gap-2">
              <RJLogo size="large" />
              <span className="text-3xl font-bold bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                Rejob
              </span>
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-white text-center">Create Account</h2>

          {error && (
            <p className="text-red-300 text-sm text-center bg-red-500/10 p-2 rounded-lg">{error}</p>
          )}

          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className="w-full p-4 pl-12 rounded-xl bg-white/10 text-white placeholder-white/50 outline-none border border-white/20 focus:border-purple-400 transition-all"
            />
          </div>

          <div className="flex items-center gap-4 mt-2">
            <label className="flex items-center gap-2 cursor-pointer text-white/80 text-sm">
              <input 
                type="radio" 
                name="role" 
                value="user" 
                checked={role === 'user'} 
                onChange={() => setRole('user')}
                className="accent-purple-400" 
              />
              Regular User
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-white/80 text-sm">
              <input 
                type="radio" 
                name="role" 
                value="employer" 
                checked={role === 'employer'} 
                onChange={() => setRole('employer')}
                className="accent-purple-400" 
              />
              Employer
            </label>
          </div>

          {role === 'employer' && (
            <>
              <div className="relative">
                <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                <input
                  type="text"
                  placeholder="Company Name"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  autoComplete="organization"
                  className="w-full p-4 pl-12 rounded-xl bg-white/10 text-white placeholder-white/50 outline-none border border-white/20 focus:border-purple-400 transition-all"
                />
              </div>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                <input
                  type="text"
                  placeholder="Contact (phone or email)"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  autoComplete="tel"
                  className="w-full p-4 pl-12 rounded-xl bg-white/10 text-white placeholder-white/50 outline-none border border-white/20 focus:border-purple-400 transition-all"
                />
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="w-full p-4 pl-12 rounded-xl bg-white/10 text-white placeholder-white/50 outline-none border border-white/20 focus:border-purple-400 transition-all"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              className="w-full p-4 pl-12 rounded-xl bg-white/10 text-white placeholder-white/50 outline-none border border-white/20 focus:border-purple-400 transition-all"
            />
          </div>

          <button
            onClick={handleSignup}
            disabled={loading}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-all mt-2"
          >
            {loading ? "Creating..." : "Sign Up"}
          </button>

          <div className="text-center text-white/70 text-sm mt-2">
            Already have an account?
            <Link to="/login" className="text-cyan-300 hover:text-cyan-200 ml-1 font-medium">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
