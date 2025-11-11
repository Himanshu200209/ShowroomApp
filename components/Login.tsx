import React, { useEffect, useRef } from 'react';
import { User } from '../types.ts';
import { GOOGLE_CLIENT_ID } from '../config.ts';
import { jwtDecode } from 'jwt-decode';

// Define the type for the decoded JWT payload from Google
interface GoogleJwtPayload {
  sub: string;
  name: string;
  email: string;
  picture: string;
}

export interface GoogleCredential {
  user: GoogleJwtPayload;
  token: string;
}

// Augment the window object to include the google accounts library
declare global {
  interface Window {
    google: any;
  }
}

interface LoginProps {
  onLoginSuccess: (credential: GoogleCredential) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const signInButtonRef = useRef<HTMLDivElement>(null);
  
  // For debugging: This will show 'undefined' in the browser console if the .env file is not loaded.
  console.log("Attempting to load Google Client ID:", GOOGLE_CLIENT_ID);

  useEffect(() => {
    const initializeGsi = () => {
      if (window.google && GOOGLE_CLIENT_ID && signInButtonRef.current) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response: any) => {
            const userObject = jwtDecode<GoogleJwtPayload>(response.credential);
            
            const credential = {
              user: userObject,
              token: response.credential
            };
            onLoginSuccess(credential);
          },
        });

        window.google.accounts.id.renderButton(
          signInButtonRef.current,
          { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular' } 
        );
        
        window.google.accounts.id.prompt();
      } else {
        setTimeout(initializeGsi, 100);
      }
    };
    
    initializeGsi();
  }, [onLoginSuccess]);


  return (
    <div className="flex items-center justify-center min-h-screen bg-cream-50 dark:bg-gray-900">
      <div className="w-full max-w-md p-8 space-y-8 bg-white dark:bg-gray-800 rounded-2xl shadow-xl text-center animate-scale-in">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
            Welcome to Showroom Billing
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Please sign in with Google to continue.
          </p>
        </div>
        
        <div ref={signInButtonRef} className="flex justify-center"></div>

        {!GOOGLE_CLIENT_ID && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 text-left text-sm" role="alert">
            <p className="font-bold">Configuration Error: Google Client ID is Missing</p>
             <p className="mt-2">
                The application can't find the Google Client ID. Please check the following:
            </p>
             <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Is there a <code className="bg-red-200 text-red-900 px-1 rounded">.env</code> file in the main project folder (next to <code className="bg-red-200 text-red-900 px-1 rounded">package.json</code>)?</li>
                <li>Does the <code className="bg-red-200 text-red-900 px-1 rounded">.env</code> file contain the line: <code className="bg-red-200 text-red-900 px-1 rounded">VITE_GOOGLE_CLIENT_ID='your-id-here'</code>?</li>
                <li>Have you **restarted** the frontend development server after creating/editing the <code className="bg-red-200 text-red-900 px-1 rounded">.env</code> file?</li>
            </ul>
          </div>
        )}

        <p className="text-xs text-gray-500 dark:text-gray-400 pt-4">
          &copy; {new Date().getFullYear()} Clothing Showroom. All rights reserved.
        </p>
      </div>
    </div>
  );
};