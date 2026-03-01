import { useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock } from "lucide-react";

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

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = useCallback(async () => {
    setError("");
    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address");
      return;
    }

    setLoading(true);
    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (loginError) {
        setError(loginError.message);
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }, [email, password, navigate]);

  const handleKeyPress = useCallback((e) => {
    if (e.key === 'Enter') handleLogin();
  }, [handleLogin]);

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
          
          <h2 className="text-2xl font-bold text-white text-center">Welcome Back</h2>

          {error && (
            <p className="text-red-300 text-sm text-center bg-red-500/10 p-2 rounded-lg">{error}</p>
          )}

          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={handleKeyPress}
              autoComplete="email"
              className="w-full p-4 pl-12 rounded-xl bg-white/10 text-white placeholder-white/50 outline-none border border-white/20 focus:border-cyan-400 transition-all"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyPress}
              autoComplete="current-password"
              className="w-full p-4 pl-12 rounded-xl bg-white/10 text-white placeholder-white/50 outline-none border border-white/20 focus:border-cyan-400 transition-all"
            />
          </div>

          <button
            onClick={handleLogin}
            disabled={loading}
            className="bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-all mt-2"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <div className="text-center text-white/70 text-sm mt-2">
            Don't have an account?
            <Link to="/signup" className="text-cyan-300 hover:text-cyan-200 ml-1 font-medium">
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
