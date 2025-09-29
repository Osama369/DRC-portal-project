import React from 'react';
import { Users, CreditCard } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import localDb from '../../services/localDb';

const RetailerDashboard: React.FC = () => {
  // Mock data - replace with actual API calls
  const stats = {
    registeredCitizens: 245,
    monthlyTransactions: 1240,
    totalRevenue: 156000,
    subsidyProcessed: 89000,
    monthlyGrowth: {
      citizens: 8.5,
      transactions: 15.2,
      revenue: 12.8,
    }
  };

  const recentRegistrations = [
    { id: '1', name: 'Ali Raza', cnic: '42101-1234567-8', date: '2025-09-25', status: 'active' },
    { id: '2', name: 'Ayesha Malik', cnic: '42201-2345678-9', date: '2025-09-24', status: 'active' },
    { id: '3', name: 'Hassan Ahmed', cnic: '42301-3456789-0', date: '2025-09-24', status: 'pending' },
  ];


  const recentTransactions = [
    { id: '1', citizen: 'Ahmad Ali', items: 'Wheat 10kg, Rice 5kg', amount: 2500, date: '2025-09-25' },
    { id: '2', citizen: 'Fatima Khan', items: 'Oil 2L, Sugar 3kg', amount: 1800, date: '2025-09-25' },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex items-center gap-4">
          <img src="/src/assets/DRC.jpeg" alt="DRC" className="w-12 h-12 rounded-md object-cover shadow-sm" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Retailer Dashboard — Digital Rashan Card</h1>
            <p className="mt-1 text-sm text-gray-600">
              This retailer portal is part of a government-funded digital rashan card program. Citizens may register through partner retailers; applications are sent to admin for approval. Use this dashboard to manage cardholder registrations and process rashan distributions.
            </p>
          </div>
        </div>
      </div>
      {/* Quick Actions removed */}

      {/* Stats Grid: Registered Citizens, Distribution Value, Approved Citizens */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Registered Rashan Cardholders</dt>
                  <dd className="text-2xl font-semibold text-gray-900">{stats.registeredCitizens}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CreditCard className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Rashan Distributed (PKR)</dt>
                  <dd className="text-2xl font-semibold text-gray-900">{formatCurrency(stats.totalRevenue)}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
                <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Approved Cardholders</dt>
                  <dd className="text-2xl font-semibold text-gray-900">{localDb.getCitizens().length}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Registrations */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Recent Rashan Card Registrations
            </h3>
            <div className="flow-root">
              <ul className="-my-5 divide-y divide-gray-200">
                {recentRegistrations.map((registration) => (
                  <li key={registration.id} className="py-5">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-8 w-8 bg-primary-100 rounded-full flex items-center justify-center">
                          <Users className="h-4 w-4 text-primary-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {registration.name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          CNIC: {registration.cnic}
                        </p>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          registration.status === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {registration.status}
                        </span>
                        <p className="text-xs text-gray-500 mt-1">
                          {registration.date}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <button className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                View all cardholders
              </button>
            </div>
          </div>
        </div>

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
                        <p className="text-sm font-medium text-gray-900">{transaction.citizen}</p>

                        <p className="text-sm text-gray-500 mt-2">{transaction.items}</p>

                        <p className="text-sm text-gray-700 mt-3 font-semibold">Total: {formatCurrency(transaction.amount)}</p>
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <p className="text-xs text-gray-500">{transaction.date}</p>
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
      </div>
      {/* citizen form removed from dashboard - use Register page */}
    </div>
  );
};

export default RetailerDashboard;