import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../config/firebase';
import { collection, query, where, orderBy, getDocs, limit, startAfter } from 'firebase/firestore';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import maerskLogo from '../assets/maersk.png';
import mscLogo from '../assets/msc.png';
import cmacgmLogo from '../assets/cmacgm.svg';
import hapagLogo from '../assets/hapag_lloyd.webp';
import ooclLogo from '../assets/oocl.svg';

const QUOTES_PER_PAGE = 10;

function QuoteHistory() {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [lastDoc, setLastDoc] = useState(null);
  const [totalQuotes, setTotalQuotes] = useState(0);
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const carrierLogos = {
    'Maersk': maerskLogo,
    'MSC': mscLogo,
    'CMA CGM': cmacgmLogo,
    'Hapag-Lloyd': hapagLogo,
    'OOCL': ooclLogo,
  };

  useEffect(() => {
    if (currentUser) {
      fetchQuotes();
    }
  }, []);

  async function fetchQuotes() {
    try {
      setLoading(true);

      // First, get the total count of quotes
      const countQuery = query(
        collection(db, 'quoteRequests'),
        where('userId', '==', currentUser.uid)
      );
      const countSnapshot = await getDocs(countQuery);
      setTotalQuotes(countSnapshot.size);

      // Then fetch the first page of quotes
      const q = query(
        collection(db, 'quoteRequests'),
        where('userId', '==', currentUser.uid),
        orderBy('createdAt', 'desc'),
        limit(QUOTES_PER_PAGE)
      );

      const querySnapshot = await getDocs(q);
      const quotesData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      }));

      setQuotes(quotesData);

      // Check if there are more quotes to load
      setHasMore(querySnapshot.docs.length === QUOTES_PER_PAGE);

      // Store last document for pagination
      if (querySnapshot.docs.length > 0) {
        setLastDoc(querySnapshot.docs[querySnapshot.docs.length - 1]);
      }
    } catch (error) {
      console.error('Error fetching quotes:', error);
      toast.error('Failed to load quote history');
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (!hasMore || loadingMore || !lastDoc) return;

    try {
      setLoadingMore(true);
      const q = query(
        collection(db, 'quoteRequests'),
        where('userId', '==', currentUser.uid),
        orderBy('createdAt', 'desc'),
        startAfter(lastDoc),
        limit(QUOTES_PER_PAGE)
      );

      const querySnapshot = await getDocs(q);
      const newQuotes = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
      }));

      // Append new quotes to existing ones
      setQuotes(prevQuotes => [...prevQuotes, ...newQuotes]);

      // Check if there are more quotes to load
      setHasMore(querySnapshot.docs.length === QUOTES_PER_PAGE);

      // Update last document for next pagination
      if (querySnapshot.docs.length > 0) {
        setLastDoc(querySnapshot.docs[querySnapshot.docs.length - 1]);
      }
    } catch (error) {
      console.error('Error loading more quotes:', error);
      toast.error('Failed to load more quotes');
    } finally {
      setLoadingMore(false);
    }
  }

  const getStatusBadge = (status = 'pending') => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      completed: 'bg-green-100 text-green-800 border-green-200',
      processing: 'bg-blue-100 text-blue-800 border-blue-200',
    };
    return styles[status] || styles.pending;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div>
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              My Quotes {!loading && totalQuotes > 0 && (
                <span className="text-3xl text-gray-600 font-normal">({totalQuotes})</span>
              )}
            </h1>
            <p className="text-lg text-gray-600">View and manage your freight quote requests</p>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderColor: '#563ACC' }}></div>
            </div>
          ) : (
            /* Quotes List */
            <div className="space-y-4">
              {quotes.map((quote, index) => (
                <div
                  key={quote.id}
                  className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg transition-shadow duration-300 hover:border-purple-200"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    {/* Left Section - Route Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadge(quote.status)}`}>
                          {quote.status || 'Pending'}
                        </span>
                        <span className="text-sm text-gray-500">{formatDate(quote.createdAt)}</span>
                      </div>

                      <div className="flex items-center gap-4 mb-3">
                        <div className="flex-1">
                          <p className="text-sm text-gray-500 mb-1">Origin</p>
                          <p className="font-semibold text-gray-900">
                            {quote.originCity}, {quote.originCountry}
                          </p>
                          <p className="text-sm text-gray-600">{quote.originAddress}</p>
                        </div>

                        <svg className="w-8 h-8 text-purple-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>

                        <div className="flex-1">
                          <p className="text-sm text-gray-500 mb-1">Destination</p>
                          <p className="font-semibold text-gray-900">
                            {quote.destinationCity}, {quote.destinationCountry}
                          </p>
                          <p className="text-sm text-gray-600">{quote.destinationAddress}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className="text-gray-600">{quote.pickupDate}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                          </svg>
                          <span className="text-gray-600">
                            {quote.containerType} • {quote.weightKg ? `${Number(quote.weightKg).toLocaleString()} kg` : 'Weight not specified'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right Section - Carrier Logos & Actions */}
                    <div className="flex flex-col items-end gap-4 lg:min-w-[200px]">
                      <div className="flex flex-wrap justify-end gap-3">
                        {Object.entries(carrierLogos).map(([name, logo]) => (
                          <img
                            key={name}
                            src={logo}
                            alt={name}
                            className="h-7 opacity-30 hover:opacity-100 transition-opacity"
                            title={name}
                          />
                        ))}
                      </div>

                      <Link
                        to={`/quotes/${quote.id}`}
                        className="inline-block px-6 py-2 rounded-full text-sm font-medium text-white transition-all hover:shadow-lg text-center"
                        style={{ background: 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}

              {/* Load More Button */}
              {!loading && hasMore && (
                <div className="flex justify-center mt-8">
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="px-8 py-3 rounded-full text-sm font-medium text-white transition-all hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ background: loadingMore ? '#ccc' : 'linear-gradient(135deg, #563ACC 0%, #866EE1 100%)' }}
                  >
                    {loadingMore ? (
                      <span className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Loading...
                      </span>
                    ) : (
                      'Load More'
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default QuoteHistory;
