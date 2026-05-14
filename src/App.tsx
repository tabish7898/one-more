/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import ProjectDetails from './pages/ProjectDetails';
import Projects from './pages/Projects';
import Sidebar from './components/Sidebar';
import { Toaster } from './components/ui/sonner';
import { auth, db, hasFirebaseConfig } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasFirebaseConfig) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            setUser({ id: firebaseUser.uid, ...userDoc.data() });
          } else {
            setUser({ id: firebaseUser.uid, email: firebaseUser.email, name: firebaseUser.displayName });
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          setUser({ id: firebaseUser.uid, email: firebaseUser.email, name: firebaseUser.displayName });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <div className="h-screen w-screen flex items-center justify-center">Loading...</div>;

  if (!hasFirebaseConfig) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-neutral-50 p-6">
        <div className="max-w-md w-full bg-white p-8 rounded-xl border border-neutral-200 shadow-sm text-center">
          <h1 className="text-xl font-bold mb-4">Firebase Setup Required</h1>
          <p className="text-neutral-600 mb-6 text-sm">
            To use this application, you need to configure your own Firebase project.
            The automated setup failed because of permissions issues.
          </p>
          <div className="text-left bg-neutral-50 p-4 rounded-md text-xs font-mono mb-6 overflow-auto">
            <p>1. Go to console.firebase.google.com</p>
            <p>2. Create a project and enable Authentication & Firestore</p>
            <p>3. Generate a Web App configuration</p>
            <p>4. Add the keys to AI Studio Environment Variables:</p>
            <ul className="list-disc pl-4 mt-2 text-neutral-500">
              <li>VITE_FIREBASE_API_KEY</li>
              <li>VITE_FIREBASE_AUTH_DOMAIN</li>
              <li>VITE_FIREBASE_PROJECT_ID</li>
              <li>VITE_FIREBASE_STORAGE_BUCKET</li>
              <li>VITE_FIREBASE_MESSAGING_SENDER_ID</li>
              <li>VITE_FIREBASE_APP_ID</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="flex h-screen bg-neutral-50 font-sans text-neutral-900">
        {user && <Sidebar user={user} setUser={setUser} />}
        <main className="flex-1 overflow-auto p-8">
          <Routes>
            <Route path="/login" element={!user ? <Login setUser={setUser} /> : <Navigate to="/" />} />
            <Route path="/signup" element={!user ? <Signup setUser={setUser} /> : <Navigate to="/" />} />
            <Route path="/" element={user ? <Dashboard user={user} /> : <Navigate to="/login" />} />
            <Route path="/projects" element={user ? <Projects /> : <Navigate to="/login" />} />
            <Route path="/projects/:id" element={user ? <ProjectDetails /> : <Navigate to="/login" />} />
          </Routes>
        </main>
      </div>
      <Toaster />
    </Router>
  );
}
