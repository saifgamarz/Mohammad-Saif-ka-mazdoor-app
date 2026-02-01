import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';
import { UserRole } from '../types';
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';

export const Auth: React.FC = () => {
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role') as UserRole || UserRole.WORKER;
  const { login, language } = useApp();
  const navigate = useNavigate();
  const t = TRANSLATIONS[language];

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
        await login(email, password, role);
        navigate(role === UserRole.WORKER ? '/worker-home' : '/employer-home');
    } catch (err: any) {
        if (err.code === "auth/invalid-credential" || err.message === "INCORRECT_PASSWORD") {
            setError(t.wrongPassword || "Incorrect Password or User not found");
        } else if (err.code === "auth/email-already-in-use") {
             // Should verify password for existing users
             setError("Email already in use. Please check password.");
        } else {
            setError(err.message || "Something went wrong");
        }
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col justify-center p-6 max-w-md mx-auto">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700">
        <h2 className="text-2xl font-bold mb-2 text-gray-800 dark:text-white">{t.login}</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
          Enter your details to continue as {role.toLowerCase()}. New users will be registered automatically.
        </p>

        {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm font-medium">
                {error}
            </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.emailPlaceholder}</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail size={18} className="text-gray-400" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 block w-full rounded-lg border-gray-300 dark:border-gray-600 border bg-gray-50 dark:bg-gray-700 p-3 text-gray-900 dark:text-white focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t.passwordPlaceholder}</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock size={18} className="text-gray-400" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 block w-full rounded-lg border-gray-300 dark:border-gray-600 border bg-gray-50 dark:bg-gray-700 p-3 text-gray-900 dark:text-white focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                  placeholder="******"
                  minLength={6}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition disabled:opacity-70"
            >
              {isLoading ? <Loader2 className="animate-spin" size={20} /> : <>{t.submit} <ArrowRight size={16} /></>}
            </button>
        </form>
      </div>
    </div>
  );
};