import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: "AIzaSyDnYT5O0NtO22csjf6bz5oVj1knw_mgT0s",
  authDomain: "freight-matching.firebaseapp.com",
  projectId: "freight-matching",
  storageBucket: "freight-matching.firebasestorage.app",
  messagingSenderId: "842536981219",
  appId: "1:842536981219:web:9fdd0416c6b649cab56bd6",
  measurementId: "G-BK2H8600XX"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);
export const storage = getStorage(app);
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export default app;