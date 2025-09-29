import React from 'react';
import { CreditCard, Store, History, MapPin, Calendar, Package } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';

const CitizenDashboard: React.FC = () => {
  // Mock data - replace with actual API calls
  const citizenData = {
    name: 'Ahmed Ali',
    cnic: '42101-1234567-8',
    familySize: 5,
    registeredAt: '2025-01-15',
    subsidyQuota: {
      monthly: 5000,
      used: 1800,
      remaining: 3200,
      resetDate: '2025-10-01'
    }
  };

  const recentTransactions = [
    { 
      id: '1', 
      store: 'Kareem General Store', 
      items: ['Wheat 10kg', 'Rice 5kg'], 
      amount: 2500, 
      subsidy: 800, 
      date: '2025-09-25',
      status: 'completed' 
    },
    { 
      id: '2', 
      store: 'Bismillah Mart', 
      items: ['Oil 2L', 'Sugar 3kg'], 
      amount: 1800, 
      subsidy: 540, 
      date: '2025-09-20',
      status: 'completed' 
    },
    { 
      id: '3', 
      store: 'Al-Noor Shop', 
      items: ['Pulses 2kg'], 
      amount: 600, 
      subsidy: 180, 
      date: '2025-09-18',
      status: 'completed' 
    },
  ];

  const nearbyStores = [
    { id: '1', name: 'Kareem General Store', distance: '0.5 km', address: 'Block A, Gulshan-e-Iqbal', rating: 4.5 },
    { id: '2', name: 'Bismillah Mart', distance: '0.8 km', address: 'Main Road, Buffer Zone', rating: 4.2 },
    { id: '3', name: 'Al-Noor Shop', distance: '1.2 km', address: 'Sector 15, Korangi', rating: 4.0 },
  ];

  const subsidyUsagePercentage = (citizenData.subsidyQuota.used / citizenData.subsidyQuota.monthly) * 100;

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Citizen Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Welcome back, {citizenData.name}! Manage your subsidy quota and transactions.
        </p>
      </div>

      {/* Subsidy Quota Card */}
      <div className="mb-8">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Monthly Subsidy Quota</h2>
            <CreditCard className="h-8 w-8" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <p className="text-primary-200 text-sm">Total Quota</p>
              <p className="text-2xl font-bold">{formatCurrency(citizenData.subsidyQuota.monthly)}</p>
            </div>
            <div>
              <p className="text-primary-200 text-sm">Used</p>
              <p className="text-2xl font-bold">{formatCurrency(citizenData.subsidyQuota.used)}</p>
            </div>
            <div>
              <p className="text-primary-200 text-sm">Remaining</p>
              <p className="text-2xl font-bold text-green-300">{formatCurrency(citizenData.subsidyQuota.remaining)}</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-sm text-primary-200 mb-1">
              <span>Usage Progress</span>
              <span>{subsidyUsagePercentage.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-primary-800 rounded-full h-2">
              <div 
                className="bg-white rounded-full h-2 transition-all duration-300" 
                style={{ width: `${subsidyUsagePercentage}%` }}
              ></div>
            </div>
          </div>

          <div className="flex items-center text-primary-200 text-sm">
            <Calendar className="h-4 w-4 mr-2" />
            <span>Resets on {new Date(citizenData.subsidyQuota.resetDate).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 mb-8">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Package className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Family Size
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {citizenData.familySize} members
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <History className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Transactions
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {recentTransactions.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Store className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Nearby Stores
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {nearbyStores.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Transactions */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Recent Transactions
            </h3>
            <div className="flow-root">
              <ul className="-my-5 divide-y divide-gray-200">
                {recentTransactions.map((transaction) => (
                  <li key={transaction.id} className="py-5">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                          <CreditCard className="h-4 w-4 text-green-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {transaction.store}
                        </p>
                        <p className="text-sm text-gray-500">
                          {transaction.items.join(', ')}
                        </p>
                        <div className="flex space-x-4 mt-1">
                          <p className="text-xs text-gray-500">
                            Total: {formatCurrency(transaction.amount)}
                          </p>
                          <p className="text-xs text-green-600">
                            Saved: {formatCurrency(transaction.subsidy)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {transaction.status}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          {transaction.date}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <button className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                View all transactions
              </button>
            </div>
          </div>
        </div>

        {/* Nearby Stores */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Nearby Partner Stores
            </h3>
            <div className="flow-root">
              <ul className="-my-5 divide-y divide-gray-200">
                {nearbyStores.map((store) => (
                  <li key={store.id} className="py-5">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <Store className="h-4 w-4 text-blue-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {store.name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {store.address}
                        </p>
                        <div className="flex items-center mt-1">
                          <MapPin className="h-3 w-3 text-gray-400 mr-1" />
                          <span className="text-xs text-gray-500">{store.distance}</span>
                          <span className="ml-2 text-xs text-yellow-600">★ {store.rating}</span>
                        </div>
                      </div>
                      <div className="flex-shrink-0">
                        <button className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-primary-700 bg-primary-100 hover:bg-primary-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                          Visit
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <button className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                Find more stores
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CitizenDashboard;