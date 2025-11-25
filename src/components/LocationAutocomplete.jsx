import { useState, useEffect, useRef } from 'react';

/**
 * LocationAutocomplete Component
 * Provides autocomplete suggestions for addresses using Geoapify API
 * Free tier: 3000 requests/day, no credit card required
 * Get your free API key at: https://www.geoapify.com/
 */
function LocationAutocomplete({
  value,
  onChange,
  onSelect,
  placeholder = "Enter address...",
  required = false,
  name = "location",
  apiKey = null // Pass API key from environment or config
}) {
  const [inputValue, setInputValue] = useState(value || '');
  const [suggestions, setSuggestions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const wrapperRef = useRef(null);
  const debounceTimer = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync with external value changes
  useEffect(() => {
    setInputValue(value || '');
  }, [value]);

  // Fetch location suggestions from Geoapify
  const fetchSuggestions = async (searchText) => {
    if (!searchText || searchText.length < 3) {
      setSuggestions([]);
      return;
    }

    // If no API key provided, use fallback mode (no autocomplete)
    if (!apiKey || apiKey === 'YOUR_GEOAPIFY_API_KEY') {
      setSuggestions([]);
      return;
    }

    setIsLoading(true);

    try {
      // Geoapify Autocomplete API
      // Prioritize cities and localities for freight shipping
      const response = await fetch(
        `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(searchText)}&limit=5&apiKey=${apiKey}`
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Geoapify API error:', response.status, errorData);
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const features = data.features || [];

      // Transform Geoapify response to our format
      const suggestions = features.map(feature => {
        const props = feature.properties;

        // Build formatted address
        const parts = [];
        if (props.street || props.address_line1) parts.push(props.street || props.address_line1);
        if (props.city) parts.push(props.city);
        if (props.country) parts.push(props.country);

        return {
          formatted: props.formatted || parts.join(', '),
          city: props.city || props.locality || '',
          country: props.country || '',
          countryCode: props.country_code || '',
          postcode: props.postcode || '',
          lat: props.lat,
          lon: props.lon,
          placeId: props.place_id,
        };
      });

      setSuggestions(suggestions);
      setIsOpen(suggestions.length > 0);
    } catch (error) {
      console.error('Error fetching location suggestions:', error);
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle input change with debouncing
  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    setSelectedIndex(-1);

    // Call parent onChange
    if (onChange) {
      onChange(e);
    }

    // Debounce API calls
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      fetchSuggestions(newValue);
    }, 300);
  };

  // Handle suggestion selection
  const handleSelect = (suggestion) => {
    const formatted = suggestion.formatted;
    setInputValue(formatted);
    setIsOpen(false);
    setSuggestions([]);

    // Call parent handlers
    if (onChange) {
      const event = { target: { name, value: formatted } };
      onChange(event);
    }

    if (onSelect) {
      onSelect(suggestion);
    }
  };

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (!isOpen || suggestions.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev < suggestions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev =>
          prev > 0 ? prev - 1 : suggestions.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          handleSelect(suggestions[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="relative">
        <input
          type="text"
          name={name}
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setIsOpen(true)}
          required={required}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent pr-10"
          placeholder={placeholder}
          autoComplete="off"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <svg className="animate-spin h-5 w-5 text-purple-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
        )}
      </div>

      {/* Suggestions Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion.placeId || index}
              type="button"
              onClick={() => handleSelect(suggestion)}
              className={`w-full text-left px-4 py-3 hover:bg-purple-50 border-b border-gray-100 last:border-b-0 transition-colors ${
                index === selectedIndex ? 'bg-purple-50' : ''
              }`}
            >
              <div className="flex items-start">
                <svg className="w-5 h-5 text-gray-400 mt-0.5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {suggestion.formatted}
                  </p>
                  {suggestion.city && (
                    <p className="text-xs text-gray-500 truncate">
                      {suggestion.city}{suggestion.country ? `, ${suggestion.country}` : ''}
                    </p>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No API key warning (only in development) */}
      {(!apiKey || apiKey === 'YOUR_GEOAPIFY_API_KEY') && inputValue.length >= 3 && (
        <p className="mt-1 text-xs text-amber-600">
          ⚠️ Autocomplete disabled: Add Geoapify API key to enable suggestions
        </p>
      )}
    </div>
  );
}

export default LocationAutocomplete;
