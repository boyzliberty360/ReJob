import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Shield, Zap, Sparkles } from 'lucide-react';

export default function About() {
  const navigate = useNavigate();

  const features = [
    {
      icon: Users,
      title: 'Connect with Opportunities',
      description: 'Find jobs that match your skills or discover talented professionals for your team.'
    },
    {
      icon: Shield,
      title: 'Secure & Reliable',
      description: 'Your data is protected with enterprise-grade security and privacy controls.'
    },
    {
      icon: Zap,
      title: 'Fast & Efficient',
      description: 'Streamlined application process to help you land your dream job quickly.'
    }
  ];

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
              <Sparkles className="w-10 h-10 text-cyan-300 animate-pulse" />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 bg-clip-text text-transparent gradient-animate">
                About Rejob
              </h1>
            </div>
            
            <p className="text-white/70 text-lg mb-8">
              Rejob is a smarter way to connect employers and talent. We help job seekers 
              find the perfect opportunity and employers discover exceptional talent.
            </p>

            <div className="grid gap-6 mb-8">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <div 
                    key={index}
                    className="flex gap-4 p-4 frost-glass rounded-xl"
                  >
                    <div className="p-3 bg-cyan-500/20 rounded-xl">
                      <Icon className="text-cyan-300" size={24} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-1">{feature.title}</h3>
                      <p className="text-white/60">{feature.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center text-white/40 text-sm">
              <p>© 2026 Rejob. All rights reserved.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
