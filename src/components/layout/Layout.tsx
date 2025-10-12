import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Menu, 
  X, 
  Home, 
  Users, 
  Store, 
  BarChart3, 
  Settings, 
  LogOut,
  ShoppingCart,
  CreditCard,
  UserCheck,
  Bell,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { cn } from '../../utils/cn';
import type { UserRole } from '../../types';

interface LayoutProps {
  children: React.ReactNode;
  userRole: UserRole;
}

const Layout: React.FC<LayoutProps> = ({ children, userRole }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Navigation items based on user role
  const getNavigationItems = () => {
    switch (userRole) {
      case 'admin':
        return [
          { name: 'Dashboard', href: '/admin/dashboard', icon: Home, current: location.pathname === '/admin/dashboard' },
          { name: 'Retailers', href: '/admin/retailers', icon: Store, current: location.pathname === '/admin/retailers' },
          { name: 'Citizen Applications', href: '/admin/citizen-applications', icon: Users, current: location.pathname === '/admin/citizen-applications' },
          { name: 'Citizens', href: '/admin/citizens', icon: Users, current: location.pathname === '/admin/citizens' },
          { name: 'Transactions', href: '/admin/transactions', icon: CreditCard, current: location.pathname === '/admin/transactions' },
          { name: 'Analytics', href: '/admin/analytics', icon: BarChart3, current: location.pathname === '/admin/analytics' },
          { name: 'Settings', href: '/admin/settings', icon: Settings, current: location.pathname === '/admin/settings' },
        ];
      case 'retailer':
        // Determine if retailer is approved/active
        const isApproved = user ? (((user as any).applicationStatus ? (user as any).applicationStatus === 'approved' : ((user as any).isVerified === true || (user as any).isActive === true))) : false;
        return [
          { name: 'Dashboard', href: '/retailer/dashboard', icon: Home, current: location.pathname === '/retailer/dashboard' },
          // Only allow register/citizen/inventory actions for approved retailers
          { name: 'Register Citizen', href: isApproved ? '/retailer/register' : '/retailer/dashboard', icon: UserCheck, current: location.pathname === '/retailer/register' },
          { name: 'Citizens', href: isApproved ? '/retailer/citizens' : '/retailer/dashboard', icon: Users, current: location.pathname === '/retailer/citizens' },
          { name: 'Transactions', href: isApproved ? '/retailer/transactions' : '/retailer/dashboard', icon: CreditCard, current: location.pathname === '/retailer/transactions' },
          { name: 'Inventory', href: isApproved ? '/retailer/inventory' : '/retailer/dashboard', icon: ShoppingCart, current: location.pathname === '/retailer/inventory' },
          { name: 'Settings', href: '/retailer/settings', icon: Settings, current: location.pathname === '/retailer/settings' },
        ];
      case 'citizen':
        return [
          { name: 'Dashboard', href: '/citizen/dashboard', icon: Home, current: location.pathname === '/citizen/dashboard' },
          { name: 'Subsidy Quota', href: '/citizen/quota', icon: CreditCard, current: location.pathname === '/citizen/quota' },
          { name: 'Transaction History', href: '/citizen/transactions', icon: BarChart3, current: location.pathname === '/citizen/transactions' },
          { name: 'Nearby Stores', href: '/citizen/stores', icon: Store, current: location.pathname === '/citizen/stores' },
          { name: 'Profile', href: '/citizen/profile', icon: Settings, current: location.pathname === '/citizen/profile' },
        ];
      default:
        return [];
    }
  };

  const navigation = getNavigationItems();

  const getRoleTitle = () => {
    switch (userRole) {
      case 'admin': return 'Admin Panel';
      case 'retailer': return 'Retailer Portal';
      case 'citizen': return 'Citizen Portal';
      default: return 'Digital Rashan Card';
    }
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Sidebar */}
      <div className={cn(
        'fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transform transition-all duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Sidebar Header */}
        <div className="flex items-center justify-between h-16 px-4 bg-gradient-to-r from-primary-600 to-primary-700 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center overflow-hidden">
              <img src="/src/assets/DRC.jpeg" alt="DRC" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-xl font-bold text-white">Digital Rashan Card</h1>
          </div>
          <button
            type="button"
            className="lg:hidden text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* User Info Section */}
          <div className="px-4 py-4 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                <span className="text-primary-700 font-semibold text-sm">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 truncate">{getRoleTitle()}</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    'group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200',
                    item.current
                      ? 'bg-primary-50 text-primary-700 border-r-2 border-primary-700 shadow-sm'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 hover:shadow-sm'
                  )}
                >
                  <Icon className={cn(
                    'mr-3 h-5 w-5 flex-shrink-0 transition-colors',
                    item.current ? 'text-primary-700' : 'text-gray-400 group-hover:text-gray-600'
                  )} />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Logout Section */}
          <div className="flex-shrink-0 p-4 border-t border-gray-200">
            <button
              onClick={handleLogout}
              className="group flex w-full items-center px-3 py-2.5 text-sm font-medium text-gray-600 rounded-lg hover:bg-red-50 hover:text-red-700 transition-all duration-200"
            >
              <LogOut className="mr-3 h-5 w-5 flex-shrink-0 text-gray-400 group-hover:text-red-600 transition-colors" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden lg:ml-0">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-sm shadow-sm border-b border-gray-200 sticky top-0 z-40">
          <div className="flex items-center justify-between h-16 px-6">
            {/* Mobile menu button */}
            <div className="flex items-center space-x-4">
              <button
                type="button"
                className="lg:hidden text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg p-2 transition-colors"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </button>
              
              <div className="flex flex-col">
                <h2 className="text-lg font-semibold text-gray-900">
                  {navigation.find(item => item.current)?.name || 'Dashboard'}
                </h2>
                <p className="text-xs text-gray-500 hidden sm:block">
                  {getRoleTitle()}
                </p>
              </div>
            </div>

            {/* Header Actions */}
            <div className="flex items-center space-x-4">
              {/* Notifications */}
              <button className="text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg p-2 transition-colors relative">
                <Bell className="h-5 w-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>

              {/* User Profile */}
              <div className="flex items-center space-x-3 pl-4 border-l border-gray-200">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                </div>
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center shadow-sm">
                  <span className="text-sm font-semibold text-white">
                    {user?.name?.charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-gray-50 to-white">
          <div className="py-6 animate-fadeIn">
            {children}
          </div>
        </main>
      </div>

      {/* Sidebar overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden transition-opacity" 
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Layout;