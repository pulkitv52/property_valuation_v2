import React, { useState } from 'react';
import { api } from '../services/api';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { AlertCircle, CheckCircle, Eye, EyeOff, Lock, User, Briefcase, BadgeCheck } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (token: string, username: string) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Field Validations
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password.');
      return;
    }

    if (isSignUp) {
      if (!fullName.trim() || !department.trim()) {
        setError('Please fill in your name and department.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isSignUp) {
        await api.register({
          username: username.trim(),
          password,
          full_name: fullName.trim(),
          department: department.trim()
        });
        setSuccess('Registration successful! You can now sign in.');
        setIsSignUp(false);
        setPassword('');
        setConfirmPassword('');
      } else {
        const response = await api.login({
          username: username.trim(),
          password
        });
        onLoginSuccess(response.token, response.username);
      }
    } catch (err: any) {
      const errMsg = err instanceof Error ? err.message : '';
      if (isSignUp && errMsg.includes('400')) {
        setError('Username is already taken. Please choose another.');
      } else if (!isSignUp && errMsg.includes('401')) {
        setError('Invalid username or password. Please try again.');
      } else {
        setError('An unexpected error occurred. Please try again later.');
      }
      console.error('Authentication error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleModeToggle = () => {
    setIsSignUp(!isSignUp);
    setError('');
    setSuccess('');
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4">
      <Card className="w-full max-w-md overflow-hidden bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/20 dark:border-slate-800/20 shadow-2xl relative transition-all duration-300">
        {/* Tri-color Accent Bar */}
        <div className="gov-tricolor-bar absolute top-0 left-0 right-0"></div>

        <CardContent className="p-8 pt-12 flex flex-col gap-6">
          {/* Header & Logo */}
          <div className="text-center flex flex-col items-center gap-3">
            <div className="rounded-full bg-white/60 dark:bg-slate-800/60 p-3 border border-white/20 shadow-sm">
              <img 
                src="/wb_logo.png" 
                alt="Government of West Bengal Seal" 
                className="h-16 w-auto object-contain"
              />
            </div>
            <div>
              <div className="text-base font-bold text-slate-800 dark:text-slate-200 tracking-tight">
                Ministry of Finance
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Government of West Bengal
              </div>
              <h2 className="text-xl font-extrabold text-primary mt-3 font-heading leading-tight tracking-tight">
                AI Property Valuation System
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 max-w-[280px] mx-auto">
                {isSignUp 
                  ? 'Register an account to request access to property data reviews and AI predictions.'
                  : 'Secure portal for municipal analytics, market zoning, and property pricing support.'
                }
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Common Fields: Username */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="username" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Username / Credentials
              </Label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500">
                  <User className="w-4 h-4" />
                </span>
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="pl-10 bg-white/50 dark:bg-slate-900/50 border-white/20 dark:border-slate-800/20 focus-visible:ring-primary focus-visible:ring-offset-0 rounded-xl"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Sign Up Fields: Full Name & Department */}
            {isSignUp && (
              <>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="fullName" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Full Name
                  </Label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500">
                      <BadgeCheck className="w-4 h-4" />
                    </span>
                    <Input
                      id="fullName"
                      type="text"
                      placeholder="Enter full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-10 bg-white/50 dark:bg-slate-900/50 border-white/20 dark:border-slate-800/20 focus-visible:ring-primary focus-visible:ring-offset-0 rounded-xl"
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="department" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Department / Division
                  </Label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500">
                      <Briefcase className="w-4 h-4" />
                    </span>
                    <Input
                      id="department"
                      type="text"
                      placeholder="e.g. Finance, Urban Development"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="pl-10 bg-white/50 dark:bg-slate-900/50 border-white/20 dark:border-slate-800/20 focus-visible:ring-primary focus-visible:ring-offset-0 rounded-xl"
                      disabled={loading}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Common Fields: Password */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Password
              </Label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500">
                  <Lock className="w-4 h-4" />
                </span>
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 bg-white/50 dark:bg-slate-900/50 border-white/20 dark:border-slate-800/20 focus-visible:ring-primary focus-visible:ring-offset-0 rounded-xl"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 dark:text-slate-500 hover:text-slate-600"
                  disabled={loading}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Sign Up Fields: Confirm Password */}
            {isSignUp && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="confirmPassword" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Confirm Password
                </Label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 dark:text-slate-500">
                    <Lock className="w-4 h-4" />
                  </span>
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Verify secure password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pl-10 pr-10 bg-white/50 dark:bg-slate-900/50 border-white/20 dark:border-slate-800/20 focus-visible:ring-primary focus-visible:ring-offset-0 rounded-xl"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 dark:text-slate-500 hover:text-slate-600"
                    disabled={loading}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <Button 
              type="submit" 
              className="mt-2 w-full py-6 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-semibold shadow-lg shadow-primary/20 transition-all duration-200"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>{isSignUp ? 'Creating Account...' : 'Authenticating...'}</span>
                </div>
              ) : (
                isSignUp ? 'Create Account' : 'Access Portal'
              )}
            </Button>
          </form>

          {/* Switch Mode Link */}
          <div className="text-center text-xs text-slate-600 dark:text-slate-400 mt-2">
            {isSignUp ? (
              <span>
                Already have an account?{' '}
                <button 
                  onClick={handleModeToggle} 
                  className="font-bold text-primary hover:underline focus:outline-none"
                  disabled={loading}
                >
                  Sign In
                </button>
              </span>
            ) : (
              <span>
                Don't have an account?{' '}
                <button 
                  onClick={handleModeToggle} 
                  className="font-bold text-primary hover:underline focus:outline-none"
                  disabled={loading}
                >
                  Sign Up
                </button>
              </span>
            )}
          </div>

          {/* Secure Footer Info */}
          <div className="border-t border-white/10 dark:border-slate-800/10 pt-4 text-center flex flex-col gap-2">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Secure SSL 256-bit Encrypted Session
            </div>
            <div className="text-[9px] text-slate-400 dark:text-slate-500">
              © Site developed and maintained by KPMG Advisory Services Pvt. Ltd.
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
