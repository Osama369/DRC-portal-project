import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, User, Lock } from 'lucide-react';
import DrcLogo from '../../assets/DRC.jpeg';
import { useAuthStore } from '../../store/authStore';
import supabase from '../../lib/supabaseClient';
import { useToast } from '../../components/ui/ToastProvider';
import { Button, Input, Card, CardBody } from '../../components/ui';
import { cn } from '../../utils/cn';
import type { UserRole } from '../../types';

const LoginPage: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'retailer' as UserRole,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const { login, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const { show } = useToast();

  // Redirect if already authenticated
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors([]);

    try {
      // If attempting admin login, use Supabase Auth
      if (formData.role === 'admin') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });

        if (error) {
          setErrors([error.message || 'Login failed']);
          show && show('Admin login failed: ' + (error.message || 'Unknown'), 'error');
          return;
        }

        const session = data.session;
        const supUser = data.user;

        // Try to upsert a profile row (requires anon key permission or RLS policy)
        try {
          const profileRes = await supabase.from('profiles').upsert({
            email: supUser?.email || formData.email,
            full_name: supUser?.user_metadata?.full_name || (supUser?.email?.split('@')[0]) || 'Admin',
            role: 'admin',
            is_active: true,
          }, { onConflict: 'email' }).select().single();

          if (profileRes.error) {
            // Non-fatal: still allow login but warn
            console.warn('Failed to upsert profile after admin login:', profileRes.error.message || profileRes.error);
          }

          const profile = profileRes.data || {
            id: supUser?.id || '0',
            email: supUser?.email,
            name: supUser?.email?.split('@')[0],
            role: 'admin',
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          const userObj = {
            id: profile.id || supUser?.id || '0',
            email: profile.email || supUser?.email,
            name: profile.full_name || profile.email?.split('@')[0],
            role: 'admin' as UserRole,
            isActive: profile.is_active ?? true,
            createdAt: (profile.created_at as string) || new Date().toISOString(),
            updatedAt: (profile.updated_at as string) || new Date().toISOString(),
          } as any;

            login(userObj, session?.access_token || 'supabase-token-' + Date.now());
            try { if ((userObj.role as string) === 'retailer') navigate('/retailer'); else navigate('/'); } catch (e) { /* ignore */ }
          show && show('Welcome back, admin', 'success');
        } catch (err: any) {
          console.error('Error during admin post-login:', err);
          setErrors([err?.message || String(err)]);
        }

        return;
      }

      // Non-admin flow: attempt Supabase Auth sign-in first
      try {
        const { data: signData, error: signError } = await supabase.auth.signInWithPassword({ email: formData.email, password: formData.password });
        if (signError) {
          setErrors([signError.message || 'Login failed']);
          show && show('Login failed: ' + (signError.message || 'Unknown'), 'error');
          return;
        }

        const session = signData.session;
        const supUser = signData.user;

        // Try to find the profile row in 'profiles'
        let profile: any = null;
        try {
          const { data: profileRow, error: profileErr } = await supabase.from('profiles').select('*').eq('email', formData.email).maybeSingle();
          if (!profileErr) profile = profileRow;
        } catch (e) {
          // ignore profile fetch error, we'll still allow login with auth info
          console.warn('Unable to read profile after sign-in', e);
        }

        const userObj = {
          id: profile?.id || supUser?.id || '0',
          email: profile?.email || supUser?.email,
          name: profile?.full_name || supUser?.user_metadata?.full_name || (supUser?.email?.split('@')[0]) || '',
          role: (profile?.role as UserRole) || formData.role,
          isActive: profile?.is_active ?? true,
          applicationStatus: profile?.application_status || null,
          storeName: profile?.metadata?.storeName || null,
          storeAddress: profile?.metadata?.storeAddress || null,
          applicationId: profile?.id || null,
          createdAt: profile?.created_at || new Date().toISOString(),
          updatedAt: profile?.updated_at || new Date().toISOString(),
        } as any;

          login(userObj, session?.access_token || 'supabase-token-' + Date.now());
          try { if ((userObj.role as string) === 'retailer') navigate('/retailer'); else navigate('/'); } catch (e) { /* ignore */ }
      } catch (e) {
        console.error('Non-admin login failed', e);
        setErrors(['Invalid credentials. Please try again.']);
      }
      
    } catch (error) {
      setErrors(['Invalid credentials. Please try again.']);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-primary-100 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -right-1/2 w-96 h-96 bg-primary-200/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-1/2 -left-1/2 w-96 h-96 bg-primary-300/20 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-md w-full space-y-8 relative z-10">
        {/* Header Section */}
        <div className="text-center space-y-4">
          <div>
            <img src={DrcLogo} alt="Digital Rashan Card" className="mx-auto w-24 h-24 md:w-28 md:h-28 rounded-2xl object-cover shadow-lg" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">
              Digital Rashan Card
            </h1>
            <h2 className="text-lg text-gray-600">
              Government-funded digital rashan card program
            </h2>
            <p className="text-sm text-gray-500">
              Sign in to access your dashboard
            </p>
          </div>
        </div>

        {/* Login Form */}
        <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
          <CardBody className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Role Selection */}
              <div className="space-y-2">
                <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                  Login As
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className={cn(
                    'w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900',
                    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
                    'transition-all duration-200'
                  )}
                >
                  <option value="retailer">🏪 Retailer</option>
                  <option value="admin">⚡ Admin</option>
                </select>
              </div>

              {/* Email Input */}
              <Input
                label="Email Address"
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email address"
                icon={<User className="h-5 w-5 text-gray-400" />}
                className="py-3"
              />

              {/* Password Input */}
              <div className="space-y-2">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={formData.password}
                    onChange={handleInputChange}
                    className={cn(
                      'w-full pl-10 pr-12 py-3 rounded-lg border border-gray-300 bg-white text-gray-900',
                      'placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
                      'transition-all duration-200',
                      errors.length > 0 && 'border-red-500 focus:ring-red-500 focus:border-red-500'
                    )}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Error Messages */}
              {errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  {errors.map((error, index) => (
                    <p key={index} className="text-sm text-red-600 flex items-center">
                      <span className="w-1.5 h-1.5 bg-red-500 rounded-full mr-2"></span>
                      {error}
                    </p>
                  ))}
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isLoading}
                loading={isLoading}
                className="w-full py-3 text-base font-medium"
                size="lg"
              >
                Sign In to Dashboard
              </Button>
            </form>

            {/* Demo Credentials */}
            <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
              <h3 className="text-sm font-semibold text-blue-900 mb-3 flex items-center">
                🔑 Demo Credentials
              </h3>
              <div className="grid grid-cols-1 gap-2 text-xs text-blue-700">
                <div className="flex justify-between py-1">
                  <span className="font-medium">Admin:</span>
                  <span className="font-mono">admin@umeed.com / password</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="font-medium">Retailer:</span>
                  <span className="font-mono">retailer@umeed.com / password</span>
                </div>
                {/* Citizen role removed - citizens register via retailers */}
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-gray-500">
          <p>© 2025 Digital Rashan Card. Empowering communities through digital subsidy.</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;