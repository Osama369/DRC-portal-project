import React from 'react';
import { Users, Store, CreditCard, Activity, DollarSign } from 'lucide-react';
import { formatCurrency, formatCurrencyCompact } from '../../utils/currency';

const AdminDashboard: React.FC = () => {
  // Mock data - replace with actual API calls
  const stats = {
    totalCitizens: 15420,
    totalRetailers: 847,
    totalTransactions: 125340,
    totalSubsidyDistributed: 12500000,
    monthlyGrowth: {
      citizens: 12.5,
      transactions: 18.2,
      subsidyAmount: 15.8,  
    }
  };

  const recentTransactions = [
    { id: '1', citizen: 'Ahmed Ali', retailer: 'Kareem Store', items: 'Wheat 10kg, Rice 5kg', amount: 2500, date: '2025-09-25', status: 'success' },
    { id: '2', citizen: 'Fatima Khan', retailer: 'Bismillah Mart', items: 'Oil 2L, Sugar 3kg', amount: 1800, date: '2025-09-25', status: 'success' },
    { id: '3', citizen: 'Muhammad Hassan', retailer: 'Al-Noor Shop', items: 'Pulses 5kg', amount: 3200, date: '2025-09-24', status: 'success' },
  ];

  const pendingApplications = [
    { id: '1', name: 'New Hope Store', applicant: 'Rashid Ahmed', location: 'Gulshan-e-Iqbal', date: '2025-09-24' },
    { id: '2', name: 'Family Mart', applicant: 'Sana Malik', location: 'Defence', date: '2025-09-23' },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="flex items-center gap-4">
          <img src="/src/assets/DRC.jpeg" alt="DRC" className="w-12 h-12 rounded-md object-cover shadow-sm" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard — Digital Rashan Card</h1>
            <p className="mt-1 text-sm text-gray-600">Overview of the government-funded rashan distribution system</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Citizens
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.totalCitizens.toLocaleString()}
                  </dd>
                  <dd className="text-sm text-green-600">
                    +{stats.monthlyGrowth.citizens}% from last month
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
                    Active Retailers
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.totalRetailers.toLocaleString()}
                  </dd>
                  <dd className="text-sm text-blue-600">
                    Verified partners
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
                <CreditCard className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Transactions
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.totalTransactions.toLocaleString()}
                  </dd>
                  <dd className="text-sm text-green-600">
                    +{stats.monthlyGrowth.transactions}% from last month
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
                <DollarSign className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Subsidy Distributed
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {formatCurrencyCompact(stats.totalSubsidyDistributed)}
                  </dd>
                  <dd className="text-sm text-green-600">
                    +{stats.monthlyGrowth.subsidyAmount}% from last month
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
                        <div className="h-8 w-8 bg-primary-100 rounded-full flex items-center justify-center">
                          <Activity className="h-4 w-4 text-primary-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-900 truncate">{transaction.citizen}</p>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Transfer successful</span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">{transaction.items}</p>
                        <p className="text-sm text-gray-700 mt-2 font-semibold">Total: {formatCurrency(transaction.amount)} to {transaction.citizen}</p>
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

        {/* Pending Applications */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              Pending Retailer Applications
            </h3>
            <div className="flow-root">
              <ul className="-my-5 divide-y divide-gray-200">
                {pendingApplications.map((application) => (
                  <li key={application.id} className="py-5">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
                          <Store className="h-4 w-4 text-yellow-600" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {application.name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          by {application.applicant} • {application.location}
                        </p>
                      </div>
                      <div className="flex flex-col items-end space-y-1">
                        <button className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 hover:bg-green-200">
                          Approve
                        </button>
                        <button className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 hover:bg-red-200">
                          Reject
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6">
              <button className="w-full flex justify-center items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                View all applications
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;