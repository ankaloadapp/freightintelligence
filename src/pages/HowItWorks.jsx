import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';
import maerskLogo from '../assets/maersk.png';
import mscLogo from '../assets/msc.png';
import cmacgmLogo from '../assets/cmacgm.svg';
import hapagLogo from '../assets/hapag_lloyd.webp';
import ooclLogo from '../assets/oocl.svg';

function HowItWorks() {
  const { currentUser } = useAuth();

  const processSteps = [
    {
      number: "01",
      title: "Input Your Requirements",
      subtitle: "Smart Form with AI Validation",
      description: "Enter your shipment details once. Our AI-powered form validates addresses, suggests optimal ports, and auto-detects cargo requirements.",
      features: [
        "Intelligent address validation",
        "Port recommendation engine",
        "Container type optimization",
        "Cargo classification"
      ],
      time: "60 seconds",
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    },
    {
      number: "02",
      title: "AI Orchestration Engine",
      subtitle: "Parallel Carrier Queries",
      description: "Our ML models simultaneously query 5+ carrier APIs, normalize responses, and calculate door-to-door costs including inland transport.",
      features: [
        "Real-time API orchestration",
        "Data normalization",
        "Cost calculation engine",
        "Route optimization"
      ],
      time: "< 30 seconds",
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
        </svg>
      )
    },
    {
      number: "03",
      title: "Intelligent Comparison",
      subtitle: "Unified Dashboard",
      description: "View all quotes in a single dashboard. Compare by price, transit time, reliability score, and carbon footprint. Filter and sort by your priorities.",
      features: [
        "Side-by-side comparison",
        "Advanced filtering",
        "Reliability scoring",
        "Carbon tracking"
      ],
      time: "Instant",
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      )
    },
    {
      number: "04",
      title: "One-Click Booking",
      subtitle: "Seamless Execution",
      description: "Book directly through our platform. We handle the carrier communication, generate documentation, and set up automated tracking.",
      features: [
        "Direct booking API",
        "Document generation",
        "Automatic tracking setup",
        "Confirmation management"
      ],
      time: "2 minutes",
      icon: (
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    }
  ];

  const technicalArchitecture = [
    {
      layer: "Frontend Layer",
      description: "React-based responsive web application",
      tech: ["React 18", "TypeScript", "Tailwind CSS", "Real-time WebSockets"]
    },
    {
      layer: "API Gateway",
      description: "Secure, scalable API management",
      tech: ["RESTful APIs", "GraphQL", "Rate Limiting", "Authentication"]
    },
    {
      layer: "AI/ML Engine",
      description: "Intelligent processing and optimization",
      tech: ["TensorFlow", "Route Optimization", "Price Prediction", "Demand Forecasting"]
    },
    {
      layer: "Integration Layer",
      description: "Carrier and partner connections",
      tech: ["Carrier APIs", "DCSA Standards", "EDI Support", "Webhook Management"]
    },
    {
      layer: "Data Layer",
      description: "Secure, compliant data management",
      tech: ["Cloud Firestore", "Redis Cache", "Data Encryption", "GDPR Compliant"]
    }
  ];

  const timeline = [
    { time: "0s", event: "Submit request", description: "Enter shipment details" },
    { time: "1s", event: "AI validation", description: "Validate and enrich data" },
    { time: "2s", event: "Query carriers", description: "Parallel API calls initiated" },
    { time: "15s", event: "Receive quotes", description: "Carriers respond with rates" },
    { time: "20s", event: "Process & normalize", description: "Standardize all responses" },
    { time: "25s", event: "Calculate totals", description: "Add inland costs" },
    { time: "30s", event: "Display results", description: "Show in dashboard" }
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
              <Link to="/features" className="text-gray-600 hover:text-gray-900 text-sm font-medium transition-colors">
                Features
              </Link>
              <Link to="/how-it-works" className="text-gray-900 text-sm font-semibold transition-colors">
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
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center px-6 py-2 mb-8 text-sm font-semibold text-blue-700 bg-blue-100 rounded-full border border-blue-200">
              <span className="mr-2">⚡</span>
              AI-Powered Workflow
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-gray-900 mb-6">
              From quote to delivery in
              <span className="block mt-2 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                4 simple steps
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 max-w-4xl mx-auto">
              Our intelligent platform orchestrates complex logistics operations, turning hours
              of manual work into minutes of automated efficiency.
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-3xl mx-auto">
            <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-100">
              <div className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">95%</div>
              <div className="text-sm text-gray-600 mt-2">Time Saved</div>
            </div>
            <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-100">
              <div className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">30s</div>
              <div className="text-sm text-gray-600 mt-2">Average Quote Time</div>
            </div>
            <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-100">
              <div className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">100%</div>
              <div className="text-sm text-gray-600 mt-2">Automated</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Process Flow */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              The AnkaGo Process
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Experience the future of freight management with our streamlined workflow
            </p>
          </div>

          <div className="space-y-24">
            {processSteps.map((step, index) => (
              <div key={index} className={`flex flex-col md:flex-row items-center gap-12 ${index % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
                <div className="flex-1">
                  <div className="flex items-center mb-6">
                    <div className="text-6xl font-bold text-gray-200 mr-4">{step.number}</div>
                    <div>
                      <h3 className="text-3xl font-bold text-gray-900">{step.title}</h3>
                      <p className="text-purple-600 font-semibold">{step.subtitle}</p>
                    </div>
                  </div>
                  <p className="text-lg text-gray-600 mb-6">{step.description}</p>
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    {step.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center">
                        <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-gray-700">{feature}</span>
                      </div>
                    ))}
                  </div>
                  <div className="inline-flex items-center px-4 py-2 bg-purple-50 rounded-lg">
                    <svg className="w-5 h-5 text-purple-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-purple-700 font-semibold">Time: {step.time}</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-blue-600 rounded-3xl blur-2xl opacity-20"></div>
                    <div className="relative bg-gradient-to-br from-purple-50 to-blue-50 rounded-3xl p-12 border border-purple-100">
                      <div className="w-20 h-20 mx-auto mb-8 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl">
                        {step.icon}
                      </div>
                      {/* Visual representation of the step */}
                      <div className="space-y-3">
                        {index === 0 && (
                          <>
                            <div className="h-3 bg-gray-200 rounded-full animate-pulse"></div>
                            <div className="h-3 bg-gray-200 rounded-full animate-pulse" style={{ animationDelay: '0.1s' }}></div>
                            <div className="h-3 bg-gray-200 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                          </>
                        )}
                        {index === 1 && (
                          <div className="grid grid-cols-5 gap-2">
                            <img src={maerskLogo} alt="Maersk" className="h-8 opacity-50 animate-pulse" />
                            <img src={mscLogo} alt="MSC" className="h-8 opacity-50 animate-pulse" style={{ animationDelay: '0.1s' }} />
                            <img src={cmacgmLogo} alt="CMA CGM" className="h-8 opacity-50 animate-pulse" style={{ animationDelay: '0.2s' }} />
                            <img src={hapagLogo} alt="Hapag-Lloyd" className="h-8 opacity-50 animate-pulse" style={{ animationDelay: '0.3s' }} />
                            <img src={ooclLogo} alt="OOCL" className="h-8 opacity-50 animate-pulse" style={{ animationDelay: '0.4s' }} />
                          </div>
                        )}
                        {index === 2 && (
                          <div className="grid grid-cols-3 gap-2">
                            <div className="h-20 bg-gradient-to-t from-purple-200 to-purple-100 rounded"></div>
                            <div className="h-24 bg-gradient-to-t from-blue-200 to-blue-100 rounded"></div>
                            <div className="h-16 bg-gradient-to-t from-cyan-200 to-cyan-100 rounded"></div>
                          </div>
                        )}
                        {index === 3 && (
                          <div className="flex justify-center">
                            <div className="w-32 h-32 bg-green-100 rounded-full flex items-center justify-center">
                              <svg className="w-16 h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Timeline Section */}
      <div className="py-24 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              30-Second Quote Timeline
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Watch how our AI orchestrates multiple carriers in real-time
            </p>
          </div>

          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-1/2 transform -translate-x-1/2 h-full w-0.5 bg-gradient-to-b from-purple-600 to-blue-600"></div>

            {/* Timeline events */}
            <div className="space-y-12">
              {timeline.map((item, index) => (
                <div key={index} className={`flex items-center ${index % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                  <div className={`w-5/12 ${index % 2 === 0 ? 'text-right pr-8' : 'text-left pl-8 order-2'}`}>
                    <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 hover:border-purple-200 transition-all">
                      <div className="text-3xl font-bold text-purple-600 mb-2">{item.time}</div>
                      <div className="text-xl font-semibold text-gray-900 mb-1">{item.event}</div>
                      <div className="text-gray-600">{item.description}</div>
                    </div>
                  </div>
                  <div className="absolute left-1/2 transform -translate-x-1/2">
                    <div className="w-4 h-4 bg-white border-4 border-purple-600 rounded-full"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Security & Infrastructure */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 bg-gradient-to-r from-purple-50 via-blue-50 to-cyan-50 rounded-2xl border border-purple-100">
            <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Security & Infrastructure</h3>
            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-3 bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl flex items-center justify-center">
                  <svg className="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <div className="font-semibold text-gray-900">Bank-Level</div>
                <div className="text-sm text-gray-600">Security</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-3 bg-gradient-to-br from-blue-100 to-cyan-100 rounded-xl flex items-center justify-center">
                  <svg className="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                  </svg>
                </div>
                <div className="font-semibold text-gray-900">End-to-End</div>
                <div className="text-sm text-gray-600">Encryption</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-3 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-xl flex items-center justify-center">
                  <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
                  </svg>
                </div>
                <div className="font-semibold text-gray-900">Data Privacy</div>
                <div className="text-sm text-gray-600">Protected</div>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-3 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-xl flex items-center justify-center">
                  <svg className="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5.25 14.25h13.5m-13.5 0a3 3 0 01-3-3m3 3a3 3 0 100 6h13.5a3 3 0 100-6m-16.5-3a3 3 0 013-3h13.5a3 3 0 013 3m-19.5 0a4.5 4.5 0 01.9-2.7L5.737 5.1a3.375 3.375 0 012.7-1.35h7.126c1.062 0 2.062.5 2.7 1.35l2.587 3.45a4.5 4.5 0 01.9 2.7m0 0a3 3 0 01-3 3m0 3h.008v.008h-.008v-.008zm0-6h.008v.008h-.008v-.008zm-3 6h.008v.008h-.008v-.008zm0-6h.008v.008h-.008v-.008z" />
                  </svg>
                </div>
                <div className="font-semibold text-gray-900">Secure</div>
                <div className="text-sm text-gray-600">Infrastructure</div>
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* CTA Section */}
      <div className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            See AnkaGo in action
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Experience the future of freight management with a personalized demo
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/signup"
              className="px-8 py-4 rounded-full text-base font-semibold text-white transition-all hover:shadow-xl transform hover:scale-105"
              style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}
            >
              Start Free Trial
            </Link>
            <a
              href="#"
              className="px-8 py-4 rounded-full text-base font-semibold text-gray-700 bg-white border-2 border-gray-200 hover:border-purple-200 transition-all transform hover:scale-105"
            >
              Schedule Demo
            </a>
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

export default HowItWorks;