import { Link } from 'react-router-dom';

function Logo({ className = "", linkTo = "/" }) {
  return (
    <Link to={linkTo} className={`inline-flex items-center space-x-3 ${className}`}>
      <div className="relative">
        {/* AI-inspired geometric logo */}
        <div className="w-10 h-10 relative">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl transform rotate-45"></div>
          <div className="absolute inset-0 bg-gradient-to-tr from-purple-500 to-cyan-500 rounded-xl transform rotate-45 scale-75 opacity-50"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <svg className="w-5 h-5 text-white transform -rotate-45" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>
      </div>
      <div className="flex flex-col">
        <span className="text-2xl font-bold tracking-tight">
          <span className="bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-600 bg-clip-text text-transparent">
            AnkaGo
          </span>
        </span>
        <span className="text-xs text-gray-500 font-medium tracking-wider uppercase -mt-1">
          Freight Intelligence
        </span>
      </div>
    </Link>
  );
}

export default Logo;