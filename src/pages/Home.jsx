import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';
import maerskLogo from '../assets/maersk.png';
import mscLogo from '../assets/msc.png';
import cmacgmLogo from '../assets/cmacgm.svg';
import hapagLogo from '../assets/hapag_lloyd.webp';
import ooclLogo from '../assets/oocl.svg';

function Home() {
  const { currentUser } = useAuth();

  const keyMetrics = [
    {
      value: "5+",
      label: "Major Carriers",
      icon: (
        <div className="w-12 h-12 mx-auto bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </div>
      )
    },
    {
      value: "<30s",
      label: "Quote Response",
      icon: (
        <div className="w-12 h-12 mx-auto bg-gradient-to-br from-blue-100 to-cyan-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
      )
    },
    {
      value: "99.99%",
      label: "Platform Uptime",
      icon: (
        <div className="w-12 h-12 mx-auto bg-gradient-to-br from-emerald-100 to-teal-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
          </svg>
        </div>
      )
    },
    {
      value: "24/7",
      label: "Support Available",
      icon: (
        <div className="w-12 h-12 mx-auto bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
      )
    }
  ];

  const highlights = [
    {
      title: "AI-Powered Automation",
      description: "Machine learning algorithms optimize routes and pricing in real-time",
      icon: (
        <div className="w-14 h-14 bg-gradient-to-br from-purple-100 to-blue-100 rounded-2xl flex items-center justify-center">
          <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            <circle cx="12" cy="9" r="3" fill="currentColor" opacity="0.3"/>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v.01" />
          </svg>
        </div>
      )
    },
    {
      title: "One Platform, All Carriers",
      description: "Access quotes from multiple carriers through a single interface",
      icon: (
        <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl flex items-center justify-center">
          <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
          </svg>
        </div>
      )
    },
    {
      title: "Enterprise Ready",
      description: "Built for scale with 99.99% uptime SLA for mission-critical operations",
      icon: (
        <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-2xl flex items-center justify-center">
          <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
          </svg>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-purple-50/20 to-white overflow-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/90 backdrop-blur-xl border-b border-gray-100 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20">
            <div className="flex items-center">
              <Logo />
            </div>
            <div className="flex items-center space-x-8">
              <Link to="/" className="text-gray-900 text-sm font-medium transition-colors">
                Home
              </Link>
              <Link to="/features" className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors">
                Features
              </Link>
              <Link to="/how-it-works" className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors">
                How It Works
              </Link>
              {currentUser ? (
                <Link
                  to="/dashboard"
                  className="px-6 py-2.5 rounded-full text-sm font-semibold text-white transition-all hover:shadow-lg transform hover:scale-105"
                  style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="text-gray-700 hover:text-gray-900 px-4 py-2 text-sm font-medium transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    className="px-6 py-2.5 rounded-full text-sm font-semibold text-white transition-all hover:shadow-lg transform hover:scale-105"
                    style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Animated Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob"></div>
        <div className="absolute top-40 right-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-20 left-1/2 w-96 h-96 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-blob animation-delay-4000"></div>
      </div>

      {/* Hero Section */}
      <div className="relative pt-32 pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center space-y-8">
            {/* Badge */}
            <div className="inline-flex items-center px-6 py-2 bg-gradient-to-r from-purple-50 to-blue-50 rounded-full border border-purple-100 backdrop-blur-sm animate-fade-in">
              <span className="text-sm font-semibold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                ✨ Streamline Your Freight Operations with AI
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-bold text-gray-900 tracking-tight animate-fade-in-up">
              The AI platform for
              <span className="block mt-2 bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-600 bg-clip-text text-transparent animate-gradient">
                global freight
              </span>
            </h1>

            {/* Subheadline */}
            <p className="mt-6 text-xl md:text-2xl lg:text-3xl text-gray-600 max-w-4xl mx-auto leading-relaxed">
              Get instant quotes from all major ocean carriers.
              One platform, zero emails, complete automation.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mt-12">
              <Link
                to="/signup"
                className="px-10 py-4 rounded-full text-base font-semibold text-white transition-all hover:shadow-2xl transform hover:scale-105 min-w-[200px]"
                style={{
                  background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)',
                  boxShadow: '0 10px 40px rgba(86, 58, 204, 0.3)'
                }}
              >
                Start Free Trial
              </Link>
              <Link
                to="/how-it-works"
                className="px-10 py-4 rounded-full text-base font-semibold text-gray-700 bg-white border-2 border-gray-200 hover:border-purple-200 transition-all transform hover:scale-105 min-w-[200px]"
              >
                See How It Works
              </Link>
            </div>
          </div>

          {/* Carrier Logos */}
          <div className="mt-24">
            <p className="text-center text-sm font-semibold text-gray-500 mb-10 uppercase tracking-wider">
              Direct API Integrations with Industry Leaders
            </p>
            <div className="flex flex-wrap justify-center items-center gap-12 md:gap-20">
              <img src={maerskLogo} alt="Maersk" className="h-10 md:h-12 grayscale hover:grayscale-0 transition-all duration-300 hover:scale-110 cursor-pointer" />
              <img src={mscLogo} alt="MSC" className="h-10 md:h-12 grayscale hover:grayscale-0 transition-all duration-300 hover:scale-110 cursor-pointer" />
              <img src={cmacgmLogo} alt="CMA CGM" className="h-10 md:h-12 grayscale hover:grayscale-0 transition-all duration-300 hover:scale-110 cursor-pointer" />
              <img src={hapagLogo} alt="Hapag-Lloyd" className="h-10 md:h-12 grayscale hover:grayscale-0 transition-all duration-300 hover:scale-110 cursor-pointer" />
              <img src={ooclLogo} alt="OOCL" className="h-10 md:h-12 grayscale hover:grayscale-0 transition-all duration-300 hover:scale-110 cursor-pointer" />
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics Section */}
      <div className="py-24 bg-white relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {keyMetrics.map((metric, index) => (
              <div key={index} className="text-center group">
                <div className="mb-3 transform group-hover:scale-110 transition-transform">
                  {metric.icon}
                </div>
                <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-2">
                  {metric.value}
                </div>
                <div className="text-sm text-gray-600 font-medium">
                  {metric.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Highlights Section */}
      <div className="py-24 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Why companies choose AnkaGo
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Built by logistics experts and AI engineers to transform how global trade operates
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {highlights.map((item, index) => (
              <div key={index} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-xl hover:border-purple-200 transition-all duration-300 hover:-translate-y-1">
                <div className="mb-6">{item.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{item.title}</h3>
                <p className="text-gray-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>


      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <div className="col-span-1 md:col-span-2">
              <Logo className="mb-4" />
              <p className="text-gray-600 mb-4 max-w-md">
                The AI-powered platform transforming global freight operations with intelligent automation and real-time carrier integrations.
              </p>
              <div className="flex space-x-4">
                <span className="text-sm text-gray-500">Enterprise-Ready Platform</span>
                <span className="text-sm text-gray-500">•</span>
                <span className="text-sm text-gray-500">API-First Architecture</span>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Company</h4>
              <ul className="space-y-2">
                <li><a href="https://ankago.com/hakkimizda" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-purple-600 transition-colors">About</a></li>
                <li><a href="https://ankago.com/iletisim" target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-purple-600 transition-colors">Contact</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-200 pt-8 flex flex-col md:flex-row justify-between items-center">
            <div className="text-sm text-gray-600">
              © 2025 AnkaGo. All rights reserved.
            </div>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <a href="https://ankago.com/gizlilik-politikasi" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600 transition-colors">Privacy</a>
              <a href="https://ankago.com/kullanici-sozlesmesi" target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600 transition-colors">Terms</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Home;