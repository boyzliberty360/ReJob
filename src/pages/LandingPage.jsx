import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Zap, Users, Briefcase } from "lucide-react";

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

export default function LandingPage() {
  const navigate = useNavigate();

  const handleNavigate = useCallback((path) => () => navigate(path), [navigate]);
  
  const handleSearch = useCallback((e) => {
    e.preventDefault();
  }, []);

  const features = [
    { icon: Zap, iconClass: "text-yellow-300", title: "Quick Apply", desc: "Apply to hundreds of jobs in one click." },
    { icon: Users, iconClass: "text-blue-300", title: "Direct Chat", desc: "Talk directly to hiring managers." },
    { icon: Briefcase, iconClass: "text-green-300", title: "Smart Matching", desc: "AI matches you with the right roles." },
  ];

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="snow-bg" />
      
      <div className="content-wrapper min-h-screen">
        {/* NAVIGATION */}
        <nav className="fixed top-0 left-0 right-0 z-50 frost-glass">
          <div className="flex items-center justify-between px-8 py-4 max-w-7xl mx-auto">
            <div className="flex items-center gap-2 cursor-pointer" onClick={handleNavigate('/')}>
              <RJLogo size="normal" />
              <span className="text-2xl font-bold bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                Rejob
              </span>
            </div>

            <div className="hidden md:flex gap-8 font-medium text-white/70">
              <button
                onClick={handleNavigate('/login')}
                className="hover:text-white transition-colors"
              >
                Find Jobs
              </button>
              <button
                onClick={handleNavigate('/about')}
                className="hover:text-white transition-colors"
              >
                About Us
              </button>
            </div>

            <div className="flex gap-4">
              <button 
                onClick={handleNavigate('/login')} 
                className="px-5 py-2 text-white/70 font-semibold hover:text-white hover:bg-white/10 rounded-xl transition-all"
              >
                Login
              </button>
              <button 
                onClick={handleNavigate('/signup')} 
                className="px-5 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold hover:shadow-lg hover:shadow-purple-500/25 transition-all"
              >
                Sign Up
              </button>
            </div>
          </div>
        </nav>

        {/* HERO */}
        <header className="px-8 py-32 max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-5xl lg:text-7xl font-extrabold mb-6 text-white">
              Your next <span className="text-cyan-300">big break</span> starts here.
            </h1>

            <p className="text-xl text-white/70 mb-8">
              Rejob connects innovative companies with top talent.
            </p>
          </div>

          <div>
            <img
              src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&q=80"
              alt="Team"
              className="rounded-2xl shadow-2xl frost-card"
              loading="lazy"
              width="600"
              height="400"
            />
          </div>
        </header>

        {/* FEATURES */}
        <section className="py-24 px-8">
          <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8">
            {features.map((item, i) => {
              const Icon = item.icon;
              return (
                <div
                  key={i}
                  className="p-8 rounded-2xl frost-glass hover:bg-white/10 border border-white/10"
                >
                  <div className="mb-4">
                    <Icon className={item.iconClass} />
                  </div>
                  <h3 className="text-xl font-bold mb-2 text-white">{item.title}</h3>
                  <p className="text-white/70">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* CTA */}
        <section className="px-8 pb-24">
          <div className="max-w-7xl mx-auto frost-card rounded-3xl p-12 text-center">
            <h2 className="text-4xl font-bold mb-6 text-white">
              Ready to change your career?
            </h2>
            <button 
              onClick={handleNavigate('/signup')} 
              className="bg-gradient-to-r from-green-500 to-emerald-500 text-white px-10 py-4 rounded-full font-bold hover:shadow-xl hover:shadow-green-500/25 transition-all"
            >
              Create Free Account
            </button>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="px-8 pb-10">
          <div className="max-w-7xl mx-auto frost-card rounded-2xl p-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
              <div>
                <h3 className="text-3xl font-semibold text-white mb-4">Company</h3>
                <button
                  onClick={handleNavigate('/about')}
                  className="text-3xl text-white/80 hover:text-cyan-300 transition-colors"
                >
                  About Us
                </button>
              </div>

              <div>
                <h3 className="text-3xl font-semibold text-white mb-4">Support</h3>
                <button
                  onClick={handleNavigate('/help-center')}
                  className="text-3xl text-white/80 hover:text-cyan-300 transition-colors"
                >
                  Help Center
                </button>
              </div>
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}
