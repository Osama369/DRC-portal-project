import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff, User, Lock } from 'lucide-react';
import DrcLogo from '../../assets/DRC.jpeg';
import { useAuthStore } from '../../store/authStore';
import { Button, Input, Card, CardBody } from '../../components/ui';
import { cn } from '../../utils/cn';
import type { UserRole } from '../../types';
import localDb from '../../services/localDb';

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

  // Redirect if already authenticated
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors([]);

    try {
      // TODO: Replace with actual API call
      // Simulate API call for demo
      await new Promise(resolve => setTimeout(resolve, 1000));
      // First try localDb credentials (if user exists)
      const stored = localDb.getUserByEmailAndPassword(formData.email, formData.password);
      if (stored) {
        const user = {
          id: stored.id,
          email: stored.email,
          name: stored.name,
          role: stored.role as UserRole,
          isActive: stored.isActive,
          createdAt: stored.createdAt,
          updatedAt: stored.updatedAt,
          cnic: stored.cnic,
          phone: stored.phone,
          address: stored.address
        };
        login(user as any, 'local-token-' + Date.now());
      } else {
        // Mock fallback for demo accounts
        const mockUser = {
          id: '1',
          email: formData.email,
          name: formData.email.split('@')[0],
          role: formData.role,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          cnic: formData.role !== 'admin' ? '12345-6789012-3' : undefined,
          phone: '+92-300-1234567',
          address: 'Karachi, Pakistan',
        };

        const mockToken = 'mock-jwt-token-' + Date.now();
        
        login(mockUser, mockToken);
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