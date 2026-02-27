import { useNavigate } from "react-router-dom"

export default function Landing() {
  const navigate = useNavigate()

  return (
    <div className="h-screen flex items-center justify-center bg-gray-800 bg-[url('/background.jpg')] bg-cover bg-center">
      <div className="backdrop-blur-lg bg-white/20 rounded-3xl p-10 w-96 flex flex-col gap-6 shadow-lg border border-white/30 text-white text-center">
        <h1 className="text-4xl font-bold mb-4">HustleHub</h1>
        <p className="text-lg mb-2">Welcome to your productivity hub</p>
        
        <div className="flex flex-col gap-4 mt-4">
          <button
            onClick={() => navigate("/signup")}
            className="w-full bg-blue-400/70 hover:bg-blue-400 text-white font-semibold py-3 rounded-lg shadow-lg transition"
          >
            Create Account
          </button>
          <button
            onClick={() => navigate("/login")}
            className="w-full bg-green-400/70 hover:bg-green-400 text-white font-semibold py-3 rounded-lg shadow-lg transition"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  )
}
