import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';
import maerskLogo from '../assets/maersk.png';
import mscLogo from '../assets/msc.png';
import cmacgmLogo from '../assets/cmacgm.svg';
import hapagLogo from '../assets/hapag_lloyd.webp';
import ooclLogo from '../assets/oocl.svg';

function Features() {
  const { currentUser } = useAuth();

  const coreFeatures = [
    {
      category: "AI-Powered Intelligence",
      icon: (
        <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      title: "Machine Learning Optimization",
      description: "Our proprietary ML models analyze millions of data points to predict optimal routes, pricing fluctuations, and vessel availability.",
      metrics: ["95% accuracy in ETA predictions", "40% reduction in manual processing", "Real-time market analysis"],
      gradient: "from-purple-600 to-indigo-600"
    },
    {
      category: "Enterprise Integration",
      icon: (
        <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      ),
      title: "API-First Architecture",
      description: "RESTful APIs, webhooks, and SDKs for seamless integration with your existing TMS, ERP, and supply chain systems.",
      metrics: ["99.99% API uptime", "< 200ms response time", "ISO 27001 compliant"],
      gradient: "from-blue-600 to-cyan-600"
    },
    {
      category: "Global Network",
      icon: (
        <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      title: "Unified Carrier Access",
      description: "Direct API connections to top ocean carriers, providing real-time access to rates, schedules, and availability across 600+ ports.",
      metrics: ["5+ major carriers", "140+ shipping services", "600+ global ports"],
      gradient: "from-emerald-600 to-teal-600"
    }
  ];

  const technicalFeatures = [
    {
      title: "Real-Time Quote Aggregation",
      description: "Query multiple carriers simultaneously and receive comprehensive quotes in under 30 seconds",
      icon: (
        <div className="w-12 h-12 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
      ),
      details: ["Parallel API calls", "Smart caching", "Rate optimization"]
    },
    {
      title: "Dynamic Pricing Engine",
      description: "AI-driven pricing that adapts to market conditions, demand fluctuations, and seasonal patterns",
      icon: (
        <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 13.5l6.785 6.785A48.1 48.1 0 0021 4.5M3 13.5h10.5m-10.5 0l6.785-6.785M14.25 13.5l6.785-6.785M21 4.5H10.5" />
          </svg>
        </div>
      ),
      details: ["Market analysis", "Predictive pricing", "Cost breakdown"]
    },
    {
      title: "DCSA Compliance",
      description: "Built on Digital Container Shipping Association standards for industry-wide compatibility",
      icon: (
        <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
          </svg>
        </div>
      ),
      details: ["Standard APIs", "Unified data model", "Industry compliance"]
    },
    {
      title: "Track & Trace Platform",
      description: "End-to-end visibility with real-time updates from pickup to delivery",
      icon: (
        <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6.115 5.19l.319 1.913A6 6 0 008.11 10.36L9.75 12l-.387.775c-.217.433-.132.956.21 1.298l1.348 1.348c.21.21.329.497.329.795v1.089c0 .426.24.815.622 1.006l.153.076c.433.217.956.132 1.298-.21l.723-.723a8.7 8.7 0 002.288-4.042 1.087 1.087 0 00-.358-1.099l-1.33-1.108c-.251-.21-.582-.299-.905-.245l-1.17.195a1.125 1.125 0 01-.98-.314l-.295-.295a1.125 1.125 0 010-1.591l.13-.132a1.125 1.125 0 011.3-.21l.603.302a.809.809 0 001.086-1.086L14.25 7.5l1.256-.837a4.5 4.5 0 001.528-1.732l.146-.292M6.115 5.19A9 9 0 1017.18 4.64M6.115 5.19A8.965 8.965 0 0112 3c1.929 0 3.716.607 5.18 1.64" />
          </svg>
        </div>
      ),
      details: ["Live tracking", "Push notifications", "Exception alerts"]
    },
    {
      title: "Digital Documentation",
      description: "Paperless workflow with electronic bills of lading, booking confirmations, and customs docs",
      icon: (
        <div className="w-12 h-12 bg-gradient-to-br from-cyan-100 to-teal-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
        </div>
      ),
      details: ["E-BL support", "Auto-generation", "Cloud storage"]
    },
    {
      title: "Advanced Analytics",
      description: "Comprehensive dashboards with insights on spend, performance, and optimization opportunities",
      icon: (
        <div className="w-12 h-12 bg-gradient-to-br from-rose-100 to-pink-100 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" />
          </svg>
        </div>
      ),
      details: ["Custom reports", "KPI tracking", "Trend analysis"]
    }
  ];

  const enterpriseFeatures = [
    {
      title: "Multi-Tenant Architecture",
      description: "Isolated environments for each organization with role-based access control",
      icon: (
        <div className="w-12 h-12 mx-auto bg-gradient-to-br from-slate-100 to-gray-200 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
          </svg>
        </div>
      )
    },
    {
      title: "Enterprise Security",
      description: "End-to-end encryption and comprehensive security measures",
      icon: (
        <div className="w-12 h-12 mx-auto bg-gradient-to-br from-violet-100 to-purple-200 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-violet-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
          </svg>
        </div>
      )
    },
    {
      title: "24/7 Support",
      description: "Dedicated account managers and round-the-clock technical support",
      icon: (
        <div className="w-12 h-12 mx-auto bg-gradient-to-br from-amber-100 to-yellow-200 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
      )
    },
    {
      title: "Custom Integrations",
      description: "Tailored solutions to connect with your specific systems and workflows",
      icon: (
        <div className="w-12 h-12 mx-auto bg-gradient-to-br from-lime-100 to-green-200 rounded-xl flex items-center justify-center">
          <svg className="w-7 h-7 text-green-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 3.096l-.102.104m-1.64 1.64l-.102-.104c-.832-.833-2.02-.995-3.097-.904a4.5 4.5 0 00-4.486-6.336L7.764 7.5a3.004 3.004 0 012.25-2.25L6.739 2a4.5 4.5 0 016.336 4.486c.164.55.188 1.163.14 1.743" />
          </svg>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-gray-50/50 to-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/90 backdrop-blur-xl border-b border-gray-100 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20">
            <div className="flex items-center">
              <Logo />
            </div>
            <div className="flex items-center space-x-8">
              <Link to="/" className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors">
                Home
              </Link>
              <Link to="/features" className="text-gray-900 text-sm font-semibold transition-colors">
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

      {/* Hero Section */}
      <div className="relative pt-32 pb-20 overflow-hidden">
        {/* Animated gradient orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center px-6 py-2 mb-8 text-sm font-semibold text-purple-700 bg-purple-100 rounded-full border border-purple-200">
              <span className="mr-2">🚀</span>
              Next-Generation Freight Platform
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 mb-6">
              Features that transform
              <span className="block mt-2 bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-600 bg-clip-text text-transparent">
                global freight operations
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 max-w-4xl mx-auto">
              Built by logistics experts and AI engineers, AnkaGo delivers enterprise-grade
              infrastructure that scales with your business.
            </p>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-4 gap-8 max-w-4xl mx-auto mb-16 p-8 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-100 shadow-sm">
            <div className="text-center">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">5+</div>
              <div className="text-sm text-gray-600 mt-1">Carrier Partners</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">&lt;30s</div>
              <div className="text-sm text-gray-600 mt-1">Quote Response</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">600+</div>
              <div className="text-sm text-gray-600 mt-1">Global Ports</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">24/7</div>
              <div className="text-sm text-gray-600 mt-1">Platform Access</div>
            </div>
          </div>
        </div>
      </div>

      {/* Core Features Section */}
      <div className="py-24 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Core Platform Capabilities
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Three pillars that power the most advanced freight management platform in the industry
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-16">
            {coreFeatures.map((feature, index) => (
              <div key={index} className="group relative">
                <div className="absolute inset-0 bg-gradient-to-r opacity-0 group-hover:opacity-5 rounded-2xl transition-opacity duration-300"
                     style={{ backgroundImage: `linear-gradient(135deg, ${feature.gradient.split(' ')[1]}, ${feature.gradient.split(' ')[3]})` }}></div>
                <div className="relative bg-white rounded-2xl p-8 border border-gray-100 hover:border-gray-200 transition-all duration-300 hover:shadow-xl">
                  <div className="flex items-center mb-6">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-r ${feature.gradient} flex items-center justify-center text-white shadow-lg`}>
                      {feature.icon}
                    </div>
                    <div className="ml-4">
                      <div className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">{feature.category}</div>
                      <h3 className="text-xl font-bold text-gray-900">{feature.title}</h3>
                    </div>
                  </div>
                  <p className="text-gray-600 mb-6 leading-relaxed">
                    {feature.description}
                  </p>
                  <div className="space-y-3">
                    {feature.metrics.map((metric, idx) => (
                      <div key={idx} className="flex items-center text-sm">
                        <svg className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-gray-700 font-medium">{metric}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Technical Features Grid */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Technical Excellence
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Industry-leading features engineered for performance, reliability, and scale
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {technicalFeatures.map((feature, index) => (
              <div key={index} className="group relative bg-gradient-to-b from-white to-gray-50/50 rounded-2xl p-8 border border-gray-200 hover:border-purple-200 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                <div className="mb-4">{feature.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 mb-4">{feature.description}</p>
                <div className="space-y-2">
                  {feature.details.map((detail, idx) => (
                    <div key={idx} className="flex items-center text-sm">
                      <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mr-3"></div>
                      <span className="text-gray-700">{detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Enterprise Features */}
      <div className="py-24 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Enterprise-Grade Infrastructure
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Security, compliance, and support designed for Fortune 500 requirements
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {enterpriseFeatures.map((feature, index) => (
              <div key={index} className="bg-white rounded-xl p-6 border border-gray-100 hover:border-purple-200 transition-all duration-300 hover:shadow-md">
                <div className="mb-4">{feature.icon}</div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Integration Partners */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Powered by Industry Leaders
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Direct integrations with top carriers and technology partners
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 items-center">
            <div className="flex justify-center">
              <img src={maerskLogo} alt="Maersk" className="h-12 grayscale hover:grayscale-0 transition-all duration-300" />
            </div>
            <div className="flex justify-center">
              <img src={mscLogo} alt="MSC" className="h-12 grayscale hover:grayscale-0 transition-all duration-300" />
            </div>
            <div className="flex justify-center">
              <img src={cmacgmLogo} alt="CMA CGM" className="h-12 grayscale hover:grayscale-0 transition-all duration-300" />
            </div>
            <div className="flex justify-center">
              <img src={hapagLogo} alt="Hapag-Lloyd" className="h-12 grayscale hover:grayscale-0 transition-all duration-300" />
            </div>
            <div className="flex justify-center">
              <img src={ooclLogo} alt="OOCL" className="h-12 grayscale hover:grayscale-0 transition-all duration-300" />
            </div>
          </div>

          <div className="mt-16 p-8 bg-gradient-to-r from-purple-50 via-blue-50 to-cyan-50 rounded-2xl border border-purple-100">
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-3xl font-bold text-purple-600 mb-2">API-First</div>
                <p className="text-gray-600">RESTful APIs with comprehensive documentation</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-blue-600 mb-2">Real-Time</div>
                <p className="text-gray-600">Webhooks for instant updates and notifications</p>
              </div>
              <div>
                <div className="text-3xl font-bold text-cyan-600 mb-2">Scalable</div>
                <p className="text-gray-600">Handle millions of requests with sub-second response</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-24 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Ready to transform your freight operations?
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Start optimizing your supply chain with intelligent automation
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/signup"
              className="px-8 py-4 rounded-full text-base font-semibold text-white transition-all hover:shadow-xl transform hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}
            >
              Start Free Trial
            </Link>
            <Link
              to="/how-it-works"
              className="px-8 py-4 rounded-full text-base font-semibold text-gray-700 bg-white border-2 border-gray-200 hover:border-purple-200 transition-all transform hover:scale-105"
            >
              See How It Works
            </Link>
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

export default Features;