import { useState, useEffect, useCallback, useMemo } from "react";
import DOMPurify from "dompurify";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { Users, FileText, X, Mail, Phone, User } from "lucide-react";

// Constants
const PAGE_SIZE = 10;
const WELCOME_DURATION = 5000;

// Memoized job deduplication using Map for O(n) performance
const deduplicateJobs = (jobs) => {
  const seen = new Map();
  for (const job of jobs) {
    const key = job.id ? `id:${job.id}` : `title:${job.title}:${job.location}`;
    if (!seen.has(key)) {
      seen.set(key, job);
    }
  }
  return Array.from(seen.values());
};

export default function Dashboard() {
  const { user, isEmployer, isAuthenticated } = useAuth();
  
  // State management
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedJobApplications, setSelectedJobApplications] = useState(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newRequirements, setNewRequirements] = useState("");
  const [showWelcome, setShowWelcome] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formExpanded, setFormExpanded] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editRequirements, setEditRequirements] = useState("");

  // Fetch jobs with optimized deduplication
  const fetchJobs = useCallback(async (reset = false) => {
    if (!isAuthenticated) return;
    
    setLoading(true);
    try {
      const currentPage = reset ? 1 : page;
      const from = (currentPage - 1) * PAGE_SIZE;
      const to = currentPage * PAGE_SIZE - 1;

      const { data: sbData, error: sbError } = await supabase
        .from('jobs')
        .select('*')
        .order('id', { ascending: false })
        .range(from, to);

      let apiJobs = [];
      try {
        const apiRes = await fetch(`/api/jobs?location=Abuja&keyword=${encodeURIComponent(searchQuery)}&page=${currentPage}&limit=${PAGE_SIZE}`);
        if (apiRes.ok) {
          const apiJson = await apiRes.json();
          apiJobs = apiJson?.data || [];
        }
      } catch {
        console.warn('API fetch failed, using local data only');
      }

      const combined = deduplicateJobs([...(sbError || !sbData ? [] : sbData), ...apiJobs]);

      if (reset) {
        setJobs(combined);
      } else {
        setJobs(prev => deduplicateJobs([...prev, ...combined]));
      }
    } catch (err) {
      console.error('fetchJobs error:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, page, searchQuery]);

  // Fetch applications for employer's jobs
  const fetchApplications = useCallback(async () => {
    if (!isEmployer || !user) return;

    try {
      // First get all jobs posted by this employer
      const { data: employerJobs } = await supabase
        .from('jobs')
        .select('id')
        .eq('user_id', user.id);

      if (!employerJobs || employerJobs.length === 0) return;

      const jobIds = employerJobs.map(j => j.id);

      // Then get applications for those jobs
      const { data: apps, error } = await supabase
        .from('applications')
        .select('*')
        .in('job_id', jobIds)
        .order('created_at', { ascending: false });

      if (!error && apps) {
        setApplications(apps);
      }
    } catch (err) {
      console.error('fetchApplications error:', err);
    }
  }, [isEmployer, user]);

  // Welcome timer
  useEffect(() => {
    if (showWelcome) {
      const timer = setTimeout(() => setShowWelcome(false), WELCOME_DURATION);
      return () => clearTimeout(timer);
    }
  }, [showWelcome]);

  // Fetch jobs when conditions change
  useEffect(() => {
    if (!showWelcome && isAuthenticated) {
      fetchJobs(page === 1);
    }
  }, [showWelcome, isAuthenticated, page, fetchJobs]);

  // Fetch applications for employers
  useEffect(() => {
    if (isEmployer && !showWelcome) {
      fetchApplications();
    }
  }, [isEmployer, showWelcome, fetchApplications]);

  // Reset page on search change
  useEffect(() => {
    setPage(1);
    setJobs([]);
  }, [searchQuery]);

  // Filter jobs - memoized for performance
  const filteredJobs = useMemo(() => 
    jobs.filter(job => 
      (job?.title || '').toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [jobs, searchQuery]
  );

  // Get applications for a specific job
  const getJobApplications = useCallback((jobId) => {
    return applications.filter(app => app.job_id === jobId);
  }, [applications]);

  // Job owner check - memoized
  const isJobOwner = useCallback((job) => 
    isAuthenticated && job.user_id === user?.id,
    [isAuthenticated, user]
  );

  // View applicants for a job
  const viewApplicants = useCallback((job) => {
    const jobApps = getJobApplications(job.id);
    setSelectedJobApplications({ job, applications: jobApps });
  }, [getJobApplications]);

  // Add job handler
  const addJob = useCallback(async () => {
    if (!newTitle.trim() || !newDescription.trim()) {
      alert('Title and description are required.');
      return;
    }
    if (newTitle.length > 100 || newDescription.length > 1000 || newRequirements.length > 500) {
      alert('Character limit exceeded');
      return;
    }
    if (!isEmployer) {
      alert('Only employers can post jobs. Please register as an employer to post.');
      return;
    }

    const safeTitle = DOMPurify.sanitize(newTitle, { ALLOWED_TAGS: [] });
    const safeDescription = DOMPurify.sanitize(newDescription, { ALLOWED_TAGS: [] });
    const safeRequirements = DOMPurify.sanitize(newRequirements, { ALLOWED_TAGS: [] });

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

    setNewTitle("");
    setNewDescription("");
    setNewRequirements("");

    setTimeout(() => {
      setJobs(prev => prev.map(j => j.id === newEntry.id ? { ...j, isNew: false } : j));
    }, 3000);

    const { error } = await supabase
      .from("jobs")
      .insert([{
        title: newEntry.title,
        description: newEntry.description,
        requirements: newEntry.requirements,
        user_id: newEntry.user_id,
        company: newEntry.company,
      }]);

    if (error) {
      alert(`Failed to save: ${error.message}`);
    } else {
      alert('Job posted successfully!');
      fetchJobs(true);
    }
  }, [newTitle, newDescription, newRequirements, isEmployer, user, fetchJobs]);

  // Edit handlers
  const startEditJob = useCallback((job) => {
    setEditingJob(job);
    setEditTitle(job.title);
    setEditDescription(job.description || "");
    setEditRequirements(job.requirements || "");
  }, []);

  const cancelEditJob = useCallback(() => {
    setEditingJob(null);
    setEditTitle("");
    setEditDescription("");
    setEditRequirements("");
  }, []);

  const saveEditJob = useCallback(async () => {
    if (!editTitle.trim() || !editDescription.trim()) {
      alert('Title and description are required.');
      return;
    }

    const { error } = await supabase
      .from("jobs")
      .update({
        title: editTitle,
        description: editDescription,
        requirements: editRequirements || null,
      })
      .eq('id', editingJob.id);

    if (error) {
      alert(`Failed to update: ${error.message}`);
    } else {
      alert('Job updated successfully!');
      setJobs(prev => prev.map(j => j.id === editingJob.id ? { 
        ...j, 
        title: editTitle, 
        description: editDescription, 
        requirements: editRequirements 
      } : j));
      cancelEditJob();
      fetchJobs(true);
    }
  }, [editTitle, editDescription, editRequirements, editingJob, cancelEditJob, fetchJobs]);

  const deleteJob = useCallback(async (job) => {
    if (!confirm(`Are you sure you want to delete "${job.title}"?`)) return;

    const { error } = await supabase
      .from("jobs")
      .delete()
      .eq('id', job.id);

    if (error) {
      alert(`Failed to delete: ${error.message}`);
    } else {
      alert('Job deleted successfully!');
      setJobs(prev => prev.filter(j => j.id !== job.id));
      fetchApplications();
    }
  }, [fetchApplications]);

  const applyToJob = useCallback(async (job) => {
    if (!isAuthenticated) return alert('Please login to apply');
    if (isJobOwner(job)) return alert('You cannot apply to your own job!');
    if (isEmployer) return alert('Employers cannot apply to jobs');

    const payload = {
      job_id: job.id,
      user_id: user.id,
      applicant_email: user.email,
      applicant_name: user.user_metadata?.name || user.email?.split('@')[0],
      contact: user.user_metadata?.contact || null,
      message: null,
      cv: null,
      created_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('applications').insert([payload]);
    if (error) {
      return alert('Failed to apply. Try again later.');
    }
    alert('Application sent — good luck!');
  }, [isAuthenticated, isJobOwner, isEmployer, user]);

  // Loading state
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="snow-bg" />
        <div className="content-wrapper min-h-screen flex items-center justify-center">
          <div className="text-white text-center">Please login first...</div>
        </div>
      </div>
    );
  }

  // Welcome screen
  if (showWelcome) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="snow-bg" />
        <div className="content-wrapper min-h-screen flex items-center justify-center">
          <div className="frost-card rounded-3xl p-12 text-center max-w-lg">
            <h2 className="text-5xl font-bold bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent mb-4">
              Welcome, {user?.email?.split('@')[0]}!
            </h2>
            <p className="text-white/70 text-lg mb-4">Get ready to find your dream job</p>
            <div className="w-full h-1 bg-gradient-to-r from-cyan-400 to-purple-400 rounded-full overflow-hidden mb-4">
              <div 
                className="h-full bg-gradient-to-r from-cyan-400 to-blue-400" 
                style={{ animation: 'slideRight 5s ease-in-out forwards' }} 
              />
            </div>
            <p className="text-white/50 text-sm">Redirecting in 5 seconds...</p>
          </div>
        </div>
      </div>
    );
  }

  const userName = user?.user_metadata?.name || user?.email?.split('@')[0] || '';

  // Applicants modal
  if (selectedJobApplications) {
    const { job, applications: jobApps } = selectedJobApplications;
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="snow-bg" />
        <div className="content-wrapper min-h-screen p-4 md:p-8 pt-24 pb-24">
          <div className="max-w-4xl mx-auto">
            <button
              onClick={() => setSelectedJobApplications(null)}
              className="flex items-center gap-2 text-white/60 hover:text-white mb-6 transition"
            >
              ← Back to Dashboard
            </button>

            <div className="frost-card rounded-2xl p-6 mb-6">
              <h2 className="text-2xl font-bold text-white mb-2">{job.title}</h2>
              <p className="text-white/60">Applications for this position</p>
            </div>

            {jobApps.length === 0 ? (
              <div className="frost-card rounded-2xl p-8 text-center">
                <Users className="w-12 h-12 text-white/30 mx-auto mb-4" />
                <p className="text-white/60">No applications yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {jobApps.map((app) => (
                  <div key={app.id} className="frost-card rounded-2xl p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center">
                        <User className="text-cyan-300" size={24} />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-white">
                          {app.applicant_name || 'Anonymous Applicant'}
                        </h3>
                        <div className="flex flex-wrap gap-4 mt-2 text-white/60 text-sm">
                          <span className="flex items-center gap-1">
                            <Mail size={14} /> {app.applicant_email}
                          </span>
                          {app.contact && (
                            <span className="flex items-center gap-1">
                              <Phone size={14} /> {app.contact}
                            </span>
                          )}
                        </div>
                        {app.message && (
                          <div className="mt-3 p-3 bg-white/5 rounded-lg">
                            <p className="text-white/80 text-sm">{app.message}</p>
                          </div>
                        )}
                        {app.cv && (
                          <div className="mt-3">
                            <a
                              href={app.cv}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 text-cyan-300 hover:text-cyan-200 text-sm"
                            >
                              <FileText size={16} /> View Attached Document
                            </a>
                          </div>
                        )}
                        <p className="text-white/40 text-xs mt-3">
                          Applied: {new Date(app.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="snow-bg" />
      <div className="content-wrapper min-h-screen p-4 md:p-8 pt-24 pb-24">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
                Rejob
              </h1>
              <p className="text-white/60 text-sm md:text-base">Welcome back, {userName}! 👋</p>
            </div>
            <a href="/profile" className="text-sm text-white/80 underline">Edit Profile</a>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="frost-card rounded-2xl p-6">
              <p className="text-white/60 text-sm mb-2">Jobs Posted</p>
              <h3 className="text-3xl font-bold text-cyan-400">{jobs.length}</h3>
            </div>
            <div className="frost-card rounded-2xl p-6">
              <p className="text-white/60 text-sm mb-2">Applications</p>
              <h3 className="text-3xl font-bold text-purple-400">{applications.length}</h3>
            </div>
            <div className="frost-card rounded-2xl p-6">
              <p className="text-white/60 text-sm mb-2">Notifications</p>
              <h3 className="text-3xl font-bold text-pink-400">3</h3>
            </div>
          </div>

          {/* Post Job Form */}
          {isEmployer && (
            <div className="frost-card rounded-2xl p-6 mb-8">
              <button 
                onClick={() => setFormExpanded(!formExpanded)} 
                className="text-white font-semibold mb-4 flex items-center gap-2"
              >
                {formExpanded ? '▼' : '▶'} Post a New Job
              </button>
              {formExpanded && (
                <div className="space-y-4">
                  <input 
                    value={newTitle} 
                    onChange={e => setNewTitle(e.target.value)} 
                    placeholder="Job Title" 
                    maxLength={100}
                    className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20" 
                  />
                  <textarea 
                    value={newDescription} 
                    onChange={e => setNewDescription(e.target.value)} 
                    placeholder="Job Description" 
                    maxLength={1000}
                    className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 h-32" 
                  />
                  <textarea 
                    value={newRequirements} 
                    onChange={e => setNewRequirements(e.target.value)} 
                    placeholder="Requirements (optional)" 
                    maxLength={500}
                    className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 h-24" 
                  />
                  <button 
                    onClick={addJob} 
                    disabled={loading}
                    className="bg-gradient-to-r from-cyan-500 to-blue-500 px-6 py-2 rounded-xl text-white disabled:opacity-50"
                  >
                    {loading ? 'Posting...' : 'Post Job'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Search */}
          <div className="frost-card rounded-2xl p-4 mb-8">
            <input 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)} 
              placeholder="Search jobs..." 
              className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20" 
            />
          </div>

          {/* Job List */}
          <div className="space-y-4">
            {filteredJobs.map(job => {
              const jobAppCount = getJobApplications(job.id).length;
              
              return (
                <div 
                  key={job.id} 
                  className={`frost-card rounded-2xl p-6 ${job.isNew ? 'animate-pulse' : ''}`}
                >
                  {editingJob?.id === job.id ? (
                    <div className="space-y-4">
                      <input 
                        value={editTitle} 
                        onChange={e => setEditTitle(e.target.value)} 
                        placeholder="Job Title" 
                        className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20" 
                      />
                      <textarea 
                        value={editDescription} 
                        onChange={e => setEditDescription(e.target.value)} 
                        placeholder="Job Description" 
                        className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 h-32" 
                      />
                      <textarea 
                        value={editRequirements} 
                        onChange={e => setEditRequirements(e.target.value)} 
                        placeholder="Requirements (optional)" 
                        className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 h-24" 
                      />
                      <div className="flex gap-2">
                        <button 
                          onClick={saveEditJob} 
                          className="bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-2 rounded-xl text-white text-sm"
                        >
                          Save
                        </button>
                        <button 
                          onClick={cancelEditJob} 
                          className="bg-white/10 px-4 py-2 rounded-xl text-white text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-white">{job.title}</h3>
                        <p className="text-white/60 text-sm">{job.company || 'Company'}</p>
                        <p className="text-white/80 mt-2">{job.description}</p>
                        {job.requirements && <p className="text-white/60 text-sm mt-1">Requirements: {job.requirements}</p>}
                      </div>
                      <div className="flex flex-col gap-2 ml-4">
                        {isJobOwner(job) ? (
                          <>
                            <button 
                              onClick={() => startEditJob(job)} 
                              className="bg-gradient-to-r from-yellow-500 to-orange-500 px-4 py-2 rounded-xl text-white text-sm"
                            >
                              Edit
                            </button>
                            <button 
                              onClick={() => viewApplicants(job)} 
                              className="bg-gradient-to-r from-blue-500 to-cyan-500 px-4 py-2 rounded-xl text-white text-sm flex items-center gap-1"
                            >
                              <Users size={14} /> Applicants ({jobAppCount})
                            </button>
                            <button 
                              onClick={() => deleteJob(job)} 
                              className="bg-gradient-to-r from-red-500 to-pink-500 px-4 py-2 rounded-xl text-white text-sm"
                            >
                              Delete
                            </button>
                          </>
                        ) : (
                          !isEmployer && (
                            <button 
                              onClick={() => applyToJob(job)} 
                              className="bg-gradient-to-r from-cyan-500 to-blue-500 px-4 py-2 rounded-xl text-white text-sm"
                            >
                              Apply
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
