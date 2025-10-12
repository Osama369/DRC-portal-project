import React, { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { Eye, EyeOff, User, Lock } from 'lucide-react';
import DrcLogo from '../../assets/DRC.jpeg';
import { useAuthStore } from '../../store/authStore';
import { Button, Input, Card, CardBody } from '../../components/ui';
import { cn } from '../../utils/cn';
// localDb removed: rely on Supabase profiles/password_hash for retailer login
import supabase from '../../lib/supabaseClient';

const RetailerLoginPage: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const { login, isAuthenticated } = useAuthStore();

  // Redirect if already authenticated
  if (isAuthenticated) {
    return <Navigate to="/retailer" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors([]);

    try {
      // First try Supabase profiles (if configured) using the same SHA-256 password hashing used during registration
      let attemptedSupabase = false;
      try {
        attemptedSupabase = true;
        // hash password (client-side SHA-256) to compare with profiles.password_hash
        let passwordHash: string | null = null;
        if (formData.password) {
          try {
            const enc = new TextEncoder();
            const buf = enc.encode(formData.password);
            const hashBuffer = await crypto.subtle.digest('SHA-256', buf);
            passwordHash = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
          } catch (e) {
            console.warn('Password hashing failed', e);
          }
        }

        if (formData.email && passwordHash) {
          const { data: profile, error } = await supabase.from('profiles').select('*').eq('email', formData.email).limit(1).single();
          if (!error && profile) {
            // Ensure role is retailer
            if ((profile as any).role === 'retailer') {
              const storedHash = (profile as any).password_hash || null;
              if (storedHash && storedHash === passwordHash) {
                const user = {
                  id: (profile as any).id,
                  email: (profile as any).email,
                  name: (profile as any).full_name || (profile as any).name || '',
                  role: 'retailer' as const,
                  isActive: (profile as any).is_active,
                  createdAt: (profile as any).created_at,
                  updatedAt: (profile as any).updated_at,
                  cnic: (profile as any).cnic,
                  phone: (profile as any).phone,
                  address: (profile as any).store_address || (profile as any).address,
                  applicationStatus: (profile as any).application_status
                } as any;
                login(user, 'supabase-token-' + Date.now());
                return;
              }
              // If profile exists but no password_hash or mismatch, treat as invalid credentials
              setErrors(['Invalid retailer credentials.']);
              return;
            }
          }
        }
      } catch (err) {
        console.warn('Supabase login attempt failed', err);
        setErrors(['Login failed. Supabase unavailable.']);
      }
    } catch (error) {
      setErrors(['Login failed. Please try again.']);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        {/* Left marketing panel (hidden on small screens) */}
        <div className="hidden md:flex flex-col items-center justify-center p-8 bg-white/90 rounded-xl shadow-lg">
          <img src={DrcLogo} alt="Digital Rashan Card" className="w-36 h-36 rounded-2xl object-cover shadow-md mb-6" />
          <h1 className="text-3xl font-bold text-gray-900 text-center">Become a DRC Partner</h1>
          <p className="text-gray-600 mt-3 text-center">Join our network to distribute digital subsidies in your community. Manage beneficiaries, receive allocations, and grow your business with support from Digital Rashan Card.</p>
          <ul className="mt-6 text-sm text-gray-700 list-disc list-inside space-y-1">
            <li>Secure digital transactions</li>
            <li>Easy beneficiary management</li>
            <li>Timely allocations and reporting</li>
          </ul>
        </div>

        {/* Right: login card */}
        <div className="w-full flex items-center justify-center">
          <div className="max-w-md w-full space-y-8">
            <div className="text-center space-y-4 md:hidden">
              <div>
                <img src={DrcLogo} alt="Digital Rashan Card" className="mx-auto w-24 h-24 rounded-2xl object-cover shadow-lg" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-bold text-gray-900">Retailer Portal</h1>
                <h2 className="text-sm text-gray-600">Sign in to your retailer dashboard</h2>
              </div>
            </div>

            <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
              <CardBody className="space-y-6">
                <form onSubmit={handleSubmit} className="space-y-5">
                  <Input
                    label="Email Address"
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="retailer@email.com"
                    icon={<User className="h-5 w-5 text-gray-400" />}
                    className="py-3"
                  />

                  <div className="space-y-2">
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700">Password</label>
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

                  <Button type="submit" disabled={isLoading} loading={isLoading} className="w-full py-3 text-base font-medium" size="lg">
                    Sign In as Retailer
                  </Button>
                </form>
              </CardBody>
            </Card>

            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600 mb-2">Don't have an account?</p>
              <Link to="/register/retailer" className="inline-block px-4 py-2 bg-primary-600 text-white rounded-md text-sm hover:bg-primary-700">Register as a retailer</Link>
            </div>

            <div className="text-center text-sm text-gray-500 mt-4">
              <p>© 2025 Digital Rashan Card. Empowering communities through digital subsidy.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RetailerLoginPage;
