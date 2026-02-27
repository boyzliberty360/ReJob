import { useState, useEffect } from "react";
import DOMPurify from "dompurify";
import { supabase } from "../lib/supabase";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [newJob, setNewJob] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newRequirements, setNewRequirements] = useState("");
  const [showWelcome, setShowWelcome] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [userStats, setUserStats] = useState({ posted: 0, applied: 0, notifications: 3 });
  const [applicantsMap, setApplicantsMap] = useState({});
  const [openApplicants, setOpenApplicants] = useState(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [cvFile, setCvFile] = useState(null);
  const [cvPreview, setCvPreview] = useState(null);
  const [applyMessage, setApplyMessage] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [totalJobs, setTotalJobs] = useState(0);

  // Get logged in user
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });
    return () => subscription?.unsubscribe();
  }, []);

  // Real-time updates for employers: forward applications instantly
  useEffect(() => {
    if (user?.user_metadata?.role === 'employer') {
      const channel = supabase
        .channel('applications-channel')
        .on('postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'applications' },
          (payload) => {
            const app = payload.new;
            const ownJob = jobs.find(j => j.id === app.job_id && j.user_id === user.id);
            if (ownJob) {
              setApplicantsMap(prev => ({
                ...prev,
                [app.job_id]: [...(prev[app.job_id] || []), app]
              }));
              alert(`New application from ${app.applicant_email} for "${ownJob.title}"`);
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user, jobs]);

  // Auto-transition from welcome to dashboard after 5 seconds
  useEffect(() => {
    if (showWelcome) {
      const timer = setTimeout(() => {
        setShowWelcome(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showWelcome]);

  // Fetch jobs from aggregator API + Supabase and handle pagination
  useEffect(() => {
    if (!showWelcome) {
      fetchJobs({ reset: page === 1 });
      // Update user stats
      if (user?.id) {
        setUserStats({ posted: jobs.length, applied: Math.floor(Math.random() * 5) + 1, notifications: 3 });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showWelcome, page]);

  // Reset page when search changes
  useEffect(() => {
    setPage(1);
    setJobs([]);
  }, [searchQuery]);

  const fetchJobs = async ({ reset = false } = {}) => {
    setLoadingJobs(true);
    try {
      // aggregator API
      const apiRes = await fetch(`/api/jobs?location=Abuja&keyword=${encodeURIComponent(searchQuery)}&page=${page}&limit=${limit}`);
      const apiJson = apiRes.ok ? await apiRes.json() : { data: [], total: 0 };
      const apiJobs = apiJson?.data || [];
      console.log('Aggregator jobs:', apiJobs);

      // Supabase jobs
      const from = (page - 1) * limit;
      const to = page * limit - 1;
      const { data: sbData, error: sbError } = await supabase.from('jobs').select('*').order('id', { ascending: false }).range(from, to);
      const sbJobs = sbError || !sbData ? [] : sbData;
      console.log('Supabase jobs:', sbJobs, 'error:', sbError);

      // Combine and dedupe
      const combined = [...sbJobs, ...apiJobs];
      const unique = combined.filter((v, i, a) => a.findIndex(t => (t.id && v.id && t.id === v.id) || (t.title === v.title && t.location === v.location)) === i);

      console.log('Combined unique jobs:', unique);

      if (reset) setJobs(unique);
      else setJobs(prev => (page === 1 ? unique : [...prev, ...unique]));

      setTotalJobs(apiJson?.total || unique.length);
    } catch (err) {
      console.error('fetchJobs error', err);
    } finally {
      setLoadingJobs(false);
    }
  };

  const addJob = async () => {
    console.log('addJob invoked', newTitle, newDescription, newRequirements);
    // basic validation of inputs
    if (!newTitle.trim() || !newDescription.trim()) {
      alert('Title and description are required.');
      return;
    }
    if (newTitle.length > 100) {
      alert('Title must be 100 characters or less');
      return;
    }
    if (newDescription.length > 1000) {
      alert('Description must be 1000 characters or less');
      return;
    }
    if (newRequirements.length > 500) {
      alert('Requirements must be 500 characters or less');
      return;
    }
    // Only employers may post jobs
    const role = user?.user_metadata?.role || 'user';
    if (role !== 'employer') {
      alert('Only employers can post jobs. Please register as an employer to post.');
      return;
    }

    // sanitize inputs
    const safeTitle = DOMPurify.sanitize(newTitle, { ALLOWED_TAGS: [] });
    const safeDescription = DOMPurify.sanitize(newDescription, { ALLOWED_TAGS: [] });
    const safeRequirements = DOMPurify.sanitize(newRequirements, { ALLOWED_TAGS: [] });

    // optimistic entry for UI
    const newEntry = {
      id: Date.now().toString(),
      title: safeTitle,
      description: safeDescription,
      requirements: safeRequirements || null,
      user_id: user.id,
      company: user.user_metadata?.company || null,
      isNew: true,
    };
    setJobs(prev => [newEntry, ...prev]);

    // clear form
    setNewTitle("");
    setNewDescription("");
    setNewRequirements("");

    // queue flag removal
    setTimeout(() => {
      setJobs(prev => prev.map(j => j.id === newEntry.id ? { ...j, isNew:false } : j));
    }, 3000);

    // attempt database insert
    // attempt insert with full payload first
    let { data: insertData, error } = await supabase
      .from("jobs")
      .insert([
        {
          title: newEntry.title,
          description: newEntry.description,
          requirements: newEntry.requirements,
          user_id: newEntry.user_id,
          company: newEntry.company,
        },
      ])
      .select();

    if (error) {
      console.error('Full insert failed:', error.message, error.code);
      // Retry with minimal fields only
      console.log('Retrying with minimal payload...');
      let { data: retryData, error: retryError } = await supabase
        .from("jobs")
        .insert([
          {
            title: newEntry.title,
            user_id: newEntry.user_id,
            company: newEntry.company,
          },
        ])
        .select();

      if (retryError) {
        console.error('Minimal insert also failed:', retryError.message, retryError.code);
        alert(`Failed to save: ${retryError.message}`);
      } else {
        console.log('Minimal insert succeeded:', retryData);
        alert('Job posted! (saved without description/requirements)');
        // Refresh jobs to get fresh data from DB
        await fetchJobs();
      }
    } else {
      console.log('Full insert succeeded:', insertData);
      alert('Job posted successfully!');
      // Refresh jobs to get fresh data from DB
      await fetchJobs();
    }
  };

  const applyToJob = async (job) => {
    if (!user) return alert('Please login to apply');
    const role = user?.user_metadata?.role || 'user';
    if (role === 'employer') return alert('Employers cannot apply to gigs');

    // If called without modal data, open modal instead
    if (!cvFile && !applyMessage && selectedJob?.id !== job.id) {
      setSelectedJob(job);
      setShowApplyModal(true);
      setCvFile(null);
      setCvPreview(null);
      setApplyMessage("");
      return;
    }

    try {
      const payload = {
        job_id: job.id,
        user_id: user.id,
        applicant_email: user.email,
        applicant_name: user.user_metadata?.name || user.email?.split('@')[0],
        contact: user.user_metadata?.contact || null,
        message: applyMessage || null,
        cv: cvPreview || null, // store as data URL
        created_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('applications').insert([payload]);
      if (error) {
        console.error('apply error', error);
        return alert('Failed to apply. Try again later.');
      }
      // update local applicants map
      setApplicantsMap(prev => ({
        ...prev,
        [job.id]: [...(prev[job.id] || []), payload]
      }));
      alert('Application sent — good luck!');
      // close modal
      setShowApplyModal(false);
      setSelectedJob(null);
      setCvFile(null);
      setCvPreview(null);
      setApplyMessage("");
    } catch (err) {
      console.error(err);
      alert('Error applying');
    }
  };

  const handleCvUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      alert('CV must be smaller than 5MB');
      return;
    }
    setCvFile(file);
    const reader = new FileReader();
    reader.onload = () => setCvPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const fetchApplicants = async (jobId) => {
    try {
      const { data, error } = await supabase.from('applications').select('*').eq('job_id', jobId).order('created_at', { ascending: false });
      if (error) {
        console.error('fetchApplicants error', error);
        return;
      }
      setApplicantsMap(prev => ({ ...prev, [jobId]: data || [] }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const filteredJobs = jobs.filter(job => 
    (job?.title || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!user) return <div className="text-white text-center mt-20">Please login first...</div>;

  // Welcome Page
  if (showWelcome) {
    return (
      <div className="h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center overflow-hidden relative">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-8 left-1/2 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
        </div>

        <div className="relative z-10 text-center">
          <div className="mb-8 animate-fade-in">
            <div className="inline-block">
              <div className="backdrop-blur-lg bg-white/10 rounded-full p-8 border border-white/20 shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-105">
                <h2 className="text-6xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Welcome, {user.email?.split('@')[0]}!
                </h2>
              </div>
            </div>
          </div>

          <div className="backdrop-blur-lg bg-white/10 rounded-3xl p-8 border border-white/20 shadow-2xl max-w-md animate-slide-up">
            <p className="text-white/80 text-lg mb-4">Get ready to hustle</p>
            <div className="w-full h-1 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-pink-400 to-blue-400 animate-pulse" style={{
                animation: 'slideRight 5s ease-in-out forwards'
              }}></div>
            </div>
            <p className="text-white/60 text-sm mt-4">Redirecting in 5 seconds...</p>
          </div>
        </div>

        <style>{`
          @keyframes blob {
            0%, 100% { transform: translate(0, 0) scale(1); }
            33% { transform: translate(30px, -50px) scale(1.1); }
            66% { transform: translate(-20px, 20px) scale(0.9); }
          }
          @keyframes slideRight {
            0% { width: 0; }
            100% { width: 100%; }
          }
          @keyframes fadeIn {
            0% { opacity: 0; }
            100% { opacity: 1; }
          }
          @keyframes slideUp {
            0% { opacity: 0; transform: translateY(20px); }
            100% { opacity: 1; transform: translateY(0); }
          }
          .animate-blob { animation: blob 7s infinite; }
          .animation-delay-2000 { animation-delay: 2s; }
          .animation-delay-4000 { animation-delay: 4s; }
          .animate-fade-in { animation: fadeIn 0.8s ease-in-out; }
          .animate-slide-up { animation: slideUp 0.8s ease-out 0.3s backwards; }
        `}</style>
      </div>
    );
  }

  // Dashboard Page
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-4 md:p-8">
      <style>{`
        @keyframes fadeInDown {
          0% { opacity: 0; transform: translateY(-20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInUp {
          0% { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-down { animation: fadeInDown 0.6s ease-out; }
        .animate-fade-in-up { animation: fadeInUp 0.6s ease-out; }
      `}</style>

      <div className="max-w-6xl mx-auto">
        {/* Header with User Profile */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 animate-fade-in-down">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
              HustleHub
            </h1>
            <p className="text-white/60 text-sm md:text-base">Welcome back, {user.user_metadata?.name || user.email?.split('@')[0]}! 👋</p>
          </div>
          <div className="mt-4 md:mt-0 md:ml-4">
            <a href="/profile" className="text-sm text-white/80 underline">Edit Profile</a>
          </div>
          <button
            onClick={handleLogout}
            className="backdrop-blur-lg bg-red-500/20 hover:bg-red-500/30 text-white px-6 py-2 rounded-full border border-red-400/30 hover:border-red-400/60 transition-all duration-300 transform hover:scale-105 shadow-lg w-full md:w-auto"
          >
            Logout
          </button>
        </div>

        {/* User Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 animate-fade-in-down" style={{ animationDelay: '0.1s' }}>
          <div className="backdrop-blur-lg bg-white/10 border border-white/20 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all hover:scale-105">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-white/60 text-sm mb-2">Gigs Posted</p>
                <h3 className="text-3xl font-bold text-blue-400">{jobs.length}</h3>
              </div>
              <span className="text-3xl">📤</span>
            </div>
          </div>

          <div className="backdrop-blur-lg bg-white/10 border border-white/20 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all hover:scale-105">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-white/60 text-sm mb-2">Applications</p>
                <h3 className="text-3xl font-bold text-purple-400">{userStats.applied}</h3>
              </div>
              <span className="text-3xl">📬</span>
            </div>
          </div>

          <div className="backdrop-blur-lg bg-white/10 border border-white/20 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all hover:scale-105">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-white/60 text-sm mb-2">Notifications</p>
                <h3 className="text-3xl font-bold text-pink-400">{userStats.notifications}</h3>
              </div>
              <span className="text-3xl">🔔</span>
            </div>
          </div>
        </div>

        {/* Post a Hustle - Employers only */}
        {user?.user_metadata?.role === 'employer' ? (
          <div className="backdrop-blur-lg bg-gradient-to-r from-blue-500/20 to-purple-500/20 border border-white/20 rounded-3xl p-6 md:p-8 shadow-2xl mb-8 hover:shadow-3xl transition-all duration-300 transform hover:scale-[1.01] animate-fade-in-down" style={{ animationDelay: '0.2s' }}>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-6 flex items-center gap-3">
              <span className="text-4xl">🚀</span>
              Post Your Next Hustle
            </h2>
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  placeholder="Job title (e.g. React Developer)"
                  maxLength={100}
                  className="w-full backdrop-blur-lg bg-white/10 border border-white/20 placeholder-white/50 text-white px-6 py-3 rounded-2xl focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/20 transition-all duration-300 text-sm md:text-base"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <p className="text-xs text-white/50 mt-1">{newTitle.length}/100 characters</p>
              </div>
              <div>
                <textarea
                  placeholder="Description of the gig..."
                  maxLength={1000}
                  className="w-full backdrop-blur-lg bg-white/10 border border-white/20 placeholder-white/50 text-white px-6 py-3 rounded-2xl focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/20 transition-all duration-300 text-sm md:text-base h-32 resize-none"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
                <p className="text-xs text-white/50 mt-1">{newDescription.length}/1000 characters</p>
              </div>
              <div>
                <textarea
                  placeholder="Requirements (optional)"
                  maxLength={500}
                  className="w-full backdrop-blur-lg bg-white/10 border border-white/20 placeholder-white/50 text-white px-6 py-3 rounded-2xl focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/20 transition-all duration-300 text-sm md:text-base h-24 resize-none"
                  value={newRequirements}
                  onChange={(e) => setNewRequirements(e.target.value)}
                />
                <p className="text-xs text-white/50 mt-1">{newRequirements.length}/500 characters</p>
              </div>
              <button
                onClick={addJob}
                disabled={!newTitle.trim() || !newDescription.trim()}
                className="backdrop-blur-lg bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-8 py-3 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg w-full md:w-auto disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Post
              </button>
            </div>
          </div>
        ) : (
          <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-2xl p-4 mb-8 text-white/70">
            Employers only: create an employer account to post gigs and view applicants.
          </div>
        )}

        {/* Search & Filter */}
        <div className="backdrop-blur-lg bg-white/10 border border-white/20 rounded-2xl p-4 md:p-6 shadow-lg mb-8 animate-fade-in-down" style={{ animationDelay: '0.3s' }}>
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="flex-1 w-full">
              <input
                type="text"
                placeholder="🔍 Search opportunities..."
                className="w-full backdrop-blur-lg bg-white/10 border border-white/20 placeholder-white/50 text-white px-6 py-2 rounded-xl focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/20 transition-all duration-300"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <span className="text-white/60 text-sm md:text-base">
              {filteredJobs.length} opportunities
            </span>
          </div>
        </div>

        {/* Opportunities Feed */}
        <div className="animate-fade-in-down" style={{ animationDelay: '0.4s' }}>
          <h2 className="text-xl md:text-2xl font-semibold text-white mb-6 flex items-center gap-2">
            <span className="text-3xl">💼</span>
            Latest Opportunities
          </h2>

          {filteredJobs.length === 0 ? (
            <div className="backdrop-blur-lg bg-white/10 border border-white/20 rounded-3xl p-12 text-center shadow-xl">
              <p className="text-white/60 text-lg mb-4">
                {searchQuery ? '❌ No opportunities match your search' : '🌟 No opportunities posted yet. Be the first!'}
              </p>
              <button
                onClick={() => setShowWelcome(false)}
                className="backdrop-blur-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 hover:text-blue-200 px-6 py-2 rounded-full border border-blue-400/30 transition-all"
              >
                Post the first gig
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredJobs.map((job, index) => (
                <div
                  key={job.id}
                  className={`backdrop-blur-lg bg-white/10 border border-white/20 rounded-2xl p-5 md:p-6 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-[1.02] hover:bg-white/15 group ${job.isNew ? 'animate-fade-in-up bg-white/20' : ''}`}
                  style={{ animationDelay: `${0.5 + index * 0.1}s` }}
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white group-hover:text-blue-300 transition-colors mb-2">
                        {job.title}
                      </h3>
                      <p className="text-white/50 text-xs md:text-sm mb-2">
                        By <span className="text-blue-300 font-medium">{(job.user_id ? job.user_id.slice(0, 8) : (job.company || 'anon'))}...</span>
                      </p>
                      {job.description && (
                        <p className="text-white/70 text-sm mb-2 line-clamp-3">{job.description}</p>
                      )}
                      {job.requirements && (
                        <p className="text-white/60 text-xs italic">Requirements: {job.requirements}</p>
                      )}
                    </div>
                    <div className="text-3xl">✨</div>
                  </div>
                  
                  <div className="flex gap-2 pt-4 border-t border-white/10">
                    {user?.id && user.user_metadata?.role !== 'employer' ? (
                      <button onClick={() => applyToJob(job)} className="flex-1 backdrop-blur-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 hover:text-blue-200 px-4 py-2 rounded-lg text-sm font-medium transition-all transform hover:scale-105">
                        Apply
                      </button>
                    ) : (
                      <button disabled className="flex-1 backdrop-blur-lg bg-white/5 text-white/40 px-4 py-2 rounded-lg text-sm font-medium">Apply</button>
                    )}

                    <button className="flex-1 backdrop-blur-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white px-4 py-2 rounded-lg text-sm font-medium transition-all">
                      Save
                    </button>

                    {/* If the current user is the owner and an employer, allow viewing applicants */}
                    {user?.user_metadata?.role === 'employer' && job.user_id === user.id && (
                      <button
                        onClick={async () => {
                          if (openApplicants === job.id) {
                            setOpenApplicants(null);
                            return;
                          }
                          await fetchApplicants(job.id);
                          setOpenApplicants(job.id);
                        }}
                        className="ml-2 backdrop-blur-lg bg-green-500/20 hover:bg-green-500/30 text-green-300 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                      >
                        {openApplicants === job.id ? 'Hide Applicants' : 'View Applicants'}
                      </button>
                    )}
                  </div>

                  {openApplicants === job.id && (
                    <div className="mt-4 p-4 bg-white/5 rounded-lg border border-white/10">
                      <h4 className="text-white font-semibold mb-3">Applicants ({(applicantsMap[job.id] || []).length})</h4>
                      {(applicantsMap[job.id] || []).length === 0 ? (
                        <p className="text-white/60 text-sm">No applicants yet.</p>
                      ) : (
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                          {(applicantsMap[job.id] || []).map((a) => (
                            <div key={(a.user_id || a.applicant_email) + (a.created_at || '')} className="backdrop-blur-lg bg-white/10 rounded-lg p-3 border border-white/10">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <div className="font-medium text-white">{a.applicant_name || a.applicant_email}</div>
                                  <div className="text-xs text-white/60">{a.applicant_email}</div>
                                </div>
                                <div className="text-xs text-white/50">{a.created_at ? new Date(a.created_at).toLocaleDateString() : '-'}</div>
                              </div>
                              {a.message && (
                                <div className="text-sm text-white/70 mb-2 italic">"{a.message}"</div>
                              )}
                              {a.cv && (
                                <a href={a.cv} download="cv.pdf" className="inline-block text-xs bg-blue-500/30 hover:bg-blue-500/40 text-blue-300 px-2 py-1 rounded transition-all">
                                  📄 Download CV
                                </a>
                              )}
                              {a.contact && (
                                <div className="text-xs text-white/60 mt-2">📞 {a.contact}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Apply Modal */}
      {showApplyModal && selectedJob && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="backdrop-blur-lg bg-white/10 rounded-2xl p-6 max-w-md w-full border border-white/20 shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-4">Apply for: {selectedJob.title}</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-white/70 mb-2">Upload CV (PDF, DOC, or image)</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={handleCvUpload}
                  className="w-full text-white text-sm"
                />
                {cvPreview && <p className="text-xs text-green-400 mt-1">✓ CV uploaded</p>}
              </div>

              <div>
                <label className="block text-sm text-white/70 mb-2">Message to employer (optional)</label>
                <textarea
                  placeholder="Tell them why you're a great fit..."
                  maxLength={500}
                  value={applyMessage}
                  onChange={(e) => setApplyMessage(e.target.value)}
                  className="w-full backdrop-blur-lg bg-white/10 border border-white/20 text-white placeholder-white/50 rounded-lg p-3 focus:outline-none focus:border-blue-400/60 focus:ring-2 focus:ring-blue-400/20 h-24 resize-none"
                />
                <p className="text-xs text-white/50 mt-1">{applyMessage.length}/500</p>
              </div>

              <div className="flex gap-3 pt-4 border-t border-white/10">
                <button
                  onClick={() => applyToJob(selectedJob)}
                  className="flex-1 backdrop-blur-lg bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-4 py-2 rounded-lg font-semibold transition-all transform hover:scale-105"
                >
                  Submit Application
                </button>
                <button
                  onClick={() => {
                    setShowApplyModal(false);
                    setSelectedJob(null);
                    setCvFile(null);
                    setCvPreview(null);
                    setApplyMessage("");
                  }}
                  className="flex-1 backdrop-blur-lg bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-lg font-medium transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}