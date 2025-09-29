import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Eye, EyeOff, User, Lock } from 'lucide-react';
import DrcLogo from '../../assets/DRC.jpeg';
import { useAuthStore } from '../../store/authStore';
import { Button, Input, Card, CardBody } from '../../components/ui';
import { cn } from '../../utils/cn';
import localDb from '../../services/localDb';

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
      // Simulate API call for demo
      await new Promise(resolve => setTimeout(resolve, 800));

      // Try localDb authentication first
      const stored = localDb.getUserByEmailAndPassword(formData.email, formData.password);
      if (stored && stored.role === 'retailer') {
        const user = {
          id: stored.id,
          email: stored.email,
          name: stored.name,
          role: 'retailer' as const,
          isActive: stored.isActive,
          createdAt: stored.createdAt,
          updatedAt: stored.updatedAt,
          cnic: stored.cnic,
          phone: stored.phone,
          address: stored.address
        };
        login(user as any, 'local-token-' + Date.now());
        return;
      }

      setErrors(['Invalid retailer credentials.']);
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-primary-100 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="max-w-md w-full space-y-8 relative z-10">
        <div className="text-center space-y-4">
          <div>
            <img src={DrcLogo} alt="Digital Rashan Card" className="mx-auto w-24 h-24 md:w-28 md:h-28 rounded-2xl object-cover shadow-lg" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">Retailer Portal</h1>
            <h2 className="text-lg text-gray-600">Sign in to your retailer dashboard</h2>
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

        <div className="text-center text-sm text-gray-500">
          <p>© 2025 Digital Rashan Card. Empowering communities through digital subsidy.</p>
        </div>
      </div>
    </div>
  );
};

export default RetailerLoginPage;
