import React from 'react';
import localDb from '../../services/localDb';
import { CreditCard } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';

const RetailerTransactions: React.FC = () => {
  const transactions = localDb.getTransactions();

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
        <p className="text-sm text-gray-600">Recent rashan distributions processed by this retailer</p>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flow-root">
            <ul className="-my-5 divide-y divide-gray-200">
              {transactions.map(tx => (
                <li key={tx.id} className="py-5">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                        <CreditCard className="h-4 w-4 text-green-600" />
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-gray-900 truncate">{tx.citizen}</p>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Transfer successful</span>
                      </div>

                      <p className="text-sm text-gray-500 mt-1">{tx.items}</p>
                      <p className="text-sm text-gray-700 mt-2 font-semibold">Total: {formatCurrency(tx.amount)} to {tx.citizen}</p>
                    </div>

                    <div className="flex-shrink-0 text-right">
                      <p className="text-xs text-gray-500">{tx.date}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RetailerTransactions;
