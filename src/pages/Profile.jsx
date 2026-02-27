import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'

export default function Profile(){
  const [user, setUser] = useState(null)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [picture, setPicture] = useState(null)
  const [preview, setPreview] = useState(null)
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user
      setUser(u || null)
      if (u) {
        setName(u.user_metadata?.name || '')
        setBio(u.user_metadata?.bio || '')
        setPreview(u.user_metadata?.picture || null)
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
    })
    return () => subscription?.unsubscribe()
  }, [])

  if (!user) return (
    <div className="h-screen flex items-center justify-center text-white">Please login to edit your profile</div>
  )

  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPicture(file)
    const reader = new FileReader()
    reader.onload = () => setPreview(reader.result)
    reader.readAsDataURL(file)
  }

  const saveProfile = async () => {
    setSaving(true)
    try {
      const update = { name, bio }
      if (preview) update.picture = preview
      const { data, error } = await supabase.auth.updateUser({ data: update })
      if (error) {
        console.error('updateUser error', error)
        alert('Failed to save profile')
        setSaving(false)
        return
      }
      alert('Profile saved')
      // refresh local user
      setUser(data.user)
      navigate('/dashboard')
    } catch (err) {
      console.error(err)
      alert('Unexpected error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black p-6 text-white">
      <div className="max-w-3xl mx-auto backdrop-blur-lg bg-white/5 rounded-2xl p-6">
        <h2 className="text-2xl font-semibold mb-4">Edit Profile</h2>

        <div className="flex gap-6">
          <div className="w-36 h-36 rounded-full bg-white/5 overflow-hidden flex items-center justify-center">
            {preview ? (
              <img src={preview} alt="preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-sm text-white/60">No picture</div>
            )}
          </div>

          <div className="flex-1">
            <label className="block text-sm text-white/60 mb-1">Full name</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full p-3 rounded-lg bg-white/10 text-white" />

            <label className="block text-sm text-white/60 mb-1 mt-4">Short bio</label>
            <textarea value={bio} onChange={e => setBio(e.target.value)} className="w-full p-3 rounded-lg bg-white/10 text-white h-24" />

            <label className="block text-sm text-white/60 mb-1 mt-4">Profile picture</label>
            <input type="file" accept="image/*" onChange={handleFile} />

            <div className="flex gap-3 mt-6">
              <button onClick={saveProfile} disabled={saving} className="bg-blue-500 px-4 py-2 rounded-lg">{saving ? 'Saving...' : 'Save'}</button>
              <button onClick={() => navigate('/dashboard')} className="bg-white/5 px-4 py-2 rounded-lg">Cancel</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
