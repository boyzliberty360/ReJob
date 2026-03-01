import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LifeBuoy } from 'lucide-react';
import { useState } from 'react';

export default function HelpCenter() {
  const navigate = useNavigate();
  const [category, setCategory] = useState('complaint');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitted(true);
    setMessage('');
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="snow-bg" />
      <div className="content-wrapper min-h-screen p-6 pt-24">
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-white/60 hover:text-white mb-6 transition"
          >
            <ArrowLeft size={20} />
            Back
          </button>

          <div className="frost-card rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <LifeBuoy className="w-10 h-10 text-cyan-300" />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                Help Center
              </h1>
            </div>

            <div className="frost-glass rounded-xl p-6 mb-6">
              <h2 className="text-xl font-semibold text-white mb-2">Support Email</h2>
              <a
                href="mailto:orionclassified@gmail.com"
                className="text-cyan-300 hover:text-cyan-200 transition-colors"
              >
                orionclassified@gmail.com
              </a>
            </div>

            <div className="frost-glass rounded-xl p-6 mb-6">
              <h2 className="text-xl font-semibold text-white mb-3">Complaints & Suggestions</h2>
              <form onSubmit={handleSubmit} className="space-y-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 outline-none"
                >
                  <option value="complaint" className="text-black">Complaint</option>
                  <option value="suggestion" className="text-black">Suggestion</option>
                </select>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Write your ${category}...`}
                  className="w-full p-3 rounded-xl bg-white/10 text-white border border-white/20 outline-none h-28"
                />
                <button
                  type="submit"
                  className="bg-gradient-to-r from-cyan-500 to-blue-500 px-5 py-2 rounded-xl text-white font-medium"
                >
                  Submit
                </button>
              </form>
              {submitted && (
                <p className="text-emerald-300 text-sm mt-3">
                  Thanks. Your {category} has been received.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
