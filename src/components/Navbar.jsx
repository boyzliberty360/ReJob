import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, User, LogOut, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Stylish RJ Logo Component - rounded and modern
function RJLogo({ size = 'normal' }) {
  const sizes = {
    small: 'w-9 h-9 text-sm',
    normal: 'w-11 h-11 text-lg',
    large: 'w-14 h-14 text-xl'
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

const NavItem = function NavItem({ to, icon: Icon, label, isActive }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 ${
        isActive 
          ? 'bg-white/15 text-cyan-300' 
          : 'text-white/70 hover:text-white hover:bg-white/10'
      }`}
    >
      <Icon size={18} />
      <span className="text-sm font-medium">{label}</span>
    </Link>
  );
};

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut, isAuthenticated } = useAuth();

  const handleLogoClick = (e) => {
    if (isAuthenticated) {
      e.preventDefault();
      navigate('/dashboard');
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Home' },
    { path: '/profile', icon: User, label: 'Profile' },
    { path: '/about', icon: Info, label: 'About Us' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 frost-glass">
      <div className="flex justify-between items-center h-16 px-4 max-w-6xl mx-auto">
        <Link 
          to={isAuthenticated ? '/dashboard' : '/'} 
          onClick={handleLogoClick}
          className="flex items-center gap-2 group"
        >
          <RJLogo size="normal" />
          <span className="text-2xl font-bold bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent">
            Rejob
          </span>
        </Link>
        
        <div className="flex items-center gap-2">
          {navItems.map((item) => (
            <NavItem
              key={item.path}
              to={item.path}
              icon={item.icon}
              label={item.label}
              isActive={location.pathname === item.path}
            />
          ))}
          
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-white/70 hover:text-red-300 hover:bg-white/10 transition-all duration-300 ml-2"
          >
            <LogOut size={18} />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
