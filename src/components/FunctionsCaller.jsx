import React, { useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../config/firebase';
import toast from 'react-hot-toast';

function FunctionsCaller() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [inputData, setInputData] = useState('');

  // Call the getUserData function
  const callGetUserData = async () => {
    setLoading(true);
    try {
      const getUserData = httpsCallable(functions, 'getUserData');
      const result = await getUserData();
      setResult(result.data);
      toast.success('User data fetched successfully!');
    } catch (error) {
      console.error('Error calling function:', error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Call the processData function
  const callProcessData = async () => {
    if (!inputData.trim()) {
      toast.error('Please enter some data to process');
      return;
    }
    
    setLoading(true);
    try {
      const processData = httpsCallable(functions, 'processData');
      const result = await processData({ input: inputData });
      setResult(result.data);
      toast.success('Data processed successfully!');
      setInputData('');
    } catch (error) {
      console.error('Error calling function:', error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Call the helloWorld HTTP function
  const callHelloWorld = async () => {
    setLoading(true);
    try {
      // For HTTP functions (not callable), you need to use fetch
      // Replace YOUR_REGION and YOUR_PROJECT_ID with actual values
      const response = await fetch(
        'https://YOUR_REGION-YOUR_PROJECT_ID.cloudfunctions.net/helloWorld'
      );
      const data = await response.json();
      setResult(data);
      toast.success('Hello World function called!');
    } catch (error) {
      console.error('Error calling function:', error);
      toast.error('Failed to call Hello World function');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Firebase Functions Demo
      </h3>
      
      {/* Function Buttons */}
      <div className="space-y-4">
        <div>
          <button
            onClick={callGetUserData}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Get User Data'}
          </button>
          <p className="text-sm text-gray-500 mt-1">
            Fetches your user profile from Firestore
          </p>
        </div>

        <div>
          <div className="flex space-x-2">
            <input
              type="text"
              value={inputData}
              onChange={(e) => setInputData(e.target.value)}
              placeholder="Enter data to process..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={callProcessData}
              disabled={loading || !inputData.trim()}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Process Data'}
            </button>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Sends data to be processed by a Cloud Function
          </p>
        </div>

        <div>
          <button
            onClick={callHelloWorld}
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Call Hello World'}
          </button>
          <p className="text-sm text-gray-500 mt-1">
            Simple HTTP function (requires deployment)
          </p>
        </div>
      </div>

      {/* Result Display */}
      {result && (
        <div className="mt-6 p-4 bg-gray-50 rounded-md">
          <h4 className="text-sm font-medium text-gray-900 mb-2">
            Function Result:
          </h4>
          <pre className="text-xs text-gray-700 overflow-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export default FunctionsCaller;