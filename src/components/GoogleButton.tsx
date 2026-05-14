import React from 'react';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';

interface GoogleButtonProps {
  label?: string;
  targetRole?: string;
  enforceRole?: boolean;
}

export default function GoogleButton({ label = 'Sign in with Google', targetRole = 'member', enforceRole = true }: GoogleButtonProps) {
  const handleGoogleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      // Store user in Firestore if they don't exist
      const userRef = doc(db, 'users', result.user.uid);
      const userDoc = await getDoc(userRef);
      if (!userDoc.exists()) {
        await setDoc(userRef, {
          email: result.user.email,
          name: result.user.displayName || 'Google User',
          role: targetRole,
          createdAt: new Date().toISOString()
        });
        toast.success('Signed in successfully');
      } else {
        const data = userDoc.data();
        if (enforceRole && data.role !== targetRole) {
          await signOut(auth);
          toast.error(`Access denied. You are not registered as an ${targetRole}.`);
          return;
        }
        if (!enforceRole && data.role !== targetRole) {
          await updateDoc(userRef, { role: targetRole });
        }
        toast.success('Signed in successfully');
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/popup-closed-by-user') {
        toast.error('Sign-in cancelled. Please leave the popup open until complete.');
      } else {
        toast.error(err.message || 'Failed to initialize Google Login', { duration: 10000 });
      }
    }
  };

  return (
    <Button 
      variant="outline" 
      type="button" 
      className="w-full flex items-center justify-center gap-2"
      onClick={handleGoogleLogin}
    >
      <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path
          fill="currentColor"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="currentColor"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="currentColor"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
        />
        <path
          fill="currentColor"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      {label}
    </Button>
  );
}
