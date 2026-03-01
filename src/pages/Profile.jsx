import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { User, Save, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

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

export default function Profile() {
  const { user, isAuthenticated } = useAuth();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      setName(user.user_metadata?.name || '');
      setBio(user.user_metadata?.bio || '');
      setPreview(user.user_metadata?.picture || null);
    }
  }, [user]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="snow-bg" />
        <div className="content-wrapper min-h-screen flex items-center justify-center text-white">
          Please login to edit your profile
        </div>
      </div>
    );
  }

  const handleFile = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }
    
    if (file.size > 2 * 1024 * 1024) {
      alert('File size must be less than 2MB');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  }, []);

  const saveProfile = useCallback(async () => {
    setSaving(true);
    try {
      const update = { name, bio };
      if (preview && preview.startsWith('data:image')) {
        update.picture = preview;
      }
      
      const { data, error } = await supabase.auth.updateUser({ data: update });
      
      if (error) {
        console.error('updateUser error', error);
        alert('Failed to save profile');
        return;
      }
      
      alert('Profile saved');
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      alert('Unexpected error');
    } finally {
      setSaving(false);
    }
  }, [name, bio, preview, navigate]);

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="snow-bg" />
      <div className="content-wrapper min-h-screen p-6 pt-24">
        <div className="max-w-3xl mx-auto frost-card rounded-2xl p-8">
          <div className="flex items-center gap-2 mb-2">
            <RJLogo size="small" />
            <span className="text-xl font-bold bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent">
              Rejob
            </span>
          </div>
          
          <h2 className="text-2xl font-semibold mb-6 text-white flex items-center gap-2">
            Edit Profile
          </h2>

          <div className="flex flex-col md:flex-row gap-8">
            <div className="w-36 h-36 rounded-full frost-glass overflow-hidden flex items-center justify-center">
              {preview ? (
                <img src={preview} alt="preview" className="w-full h-full object-cover" />
              ) : (
                <User className="w-12 h-12 text-white/40" />
              )}
            </div>

            <div className="flex-1">
              <label className="block text-sm text-white/60 mb-2">Full name</label>
              <input 
                type="text"
                value={name} 
                onChange={e => setName(e.target.value)} 
                className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 focus:border-cyan-400 transition-all" 
              />

              <label className="block text-sm text-white/60 mb-2 mt-4">Short bio</label>
              <textarea 
                value={bio} 
                onChange={e => setBio(e.target.value)} 
                className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 focus:border-cyan-400 transition-all h-24" 
              />

              <label className="block text-sm text-white/60 mb-2 mt-4">Profile picture</label>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFile}
                className="text-white/60 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-cyan-500 file:text-white hover:file:bg-cyan-600" 
              />

              <div className="flex gap-3 mt-6">
                <button 
                  onClick={saveProfile} 
                  disabled={saving} 
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 px-6 py-2 rounded-xl font-medium transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  <Save size={18} />
                  {saving ? 'Saving...' : 'Save'}
                </button>
                <button 
                  onClick={() => navigate('/dashboard')} 
                  className="bg-white/10 px-6 py-2 rounded-xl hover:bg-white/20 transition-all flex items-center gap-2"
                >
                  <X size={18} />
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
