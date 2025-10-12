import React, { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { formatCurrency } from '../../utils/currency';
import supabase from '../../lib/supabaseClient';
import { useToast } from '../../components/ui/ToastProvider';
import { useAuthStore } from '../../store/authStore';

const RetailerTransactions: React.FC = () => {
  useToast();
  const { user } = useAuthStore();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [query, setQuery] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const renderItems = (items: any) => {
    if (!items) return '';
    try {
      let parsed = items;
      if (typeof items === 'string') {
        parsed = JSON.parse(items);
      }
      if (Array.isArray(parsed)) {
        return parsed.map((it: any) => {
          if (typeof it === 'string') return it;
          const parts: string[] = [];
          if (it.name) parts.push(it.name);
          if (it.qty !== undefined) parts.push(String(it.qty) + (it.unit ? ` ${it.unit}` : ''));
          if (it.price !== undefined) parts.push(`@ ${formatCurrency(Number(it.price || 0))}`);
          return parts.join(' ');
        }).join(', ');
      }
      if (typeof parsed === 'object') {
        // show basic object info
        return Object.entries(parsed).map(([k, v]) => `${k}: ${String(v)}`).join(', ');
      }
      return String(parsed);
    } catch (e) {
      return String(items);
    }
  };

  useEffect(() => {
    const load = async () => {
      if (!supabase) {
        setTransactions([]);
        return;
      }

      // resolve retailer id from auth store
      const retailerId = user?.id || null;
      if (!retailerId) {
        setTransactions([]);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('distribution_transactions')
          .select('*')
          .eq('retailer_id', retailerId)
          .order('created_at', { ascending: false })
          .limit(200);

        if (error) {
          console.warn('distribution_transactions table may not exist or is inaccessible:', error);
          setTransactions([]);
          return;
        }

        const rows = Array.isArray(data) ? data : [];
        // batch fetch citizen names
        const citizenIds = Array.from(new Set(rows.map(r => r.citizen_id).filter(Boolean)));
        let nameMap: Record<string, string> = {};
        if (citizenIds.length > 0) {
          try {
            const { data: profiles } = await supabase.from('profiles').select('id,full_name').in('id', citizenIds);
            if (Array.isArray(profiles)) {
              for (const p of profiles) nameMap[p.id] = p.full_name || '';
            }
          } catch (e) {
            console.warn('Failed to resolve citizen names', e);
          }
        }

        const mapped = rows.map(r => ({ ...r, citizen_name: nameMap[r.citizen_id] || r.citizen_name || r.citizen_id }));
        setTransactions(mapped);
      } catch (e) {
        console.warn('Failed to fetch distribution transactions from Supabase', e);
        setTransactions([]);
      }
    };
    load();
  }, [user]);

  const filteredTransactions = React.useMemo(() => {
    if (!transactions || transactions.length === 0) return [];
    return transactions.filter((tx: any) => {
      // filter by query (citizen_name)
      if (query) {
        const name = (tx.citizen_name || tx.citizen || '').toLowerCase();
        if (!name.includes(query.toLowerCase())) return false;
      }

      // filter by date range if provided (created_at expected)
      if (startDate) {
        const start = new Date(startDate);
        const created = new Date(tx.created_at || tx.date || tx.createdAt || 0);
        if (created < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        // include the entire end day
        end.setHours(23,59,59,999);
        const created = new Date(tx.created_at || tx.date || tx.createdAt || 0);
        if (created > end) return false;
      }

      return true;
    });
  }, [transactions, query, startDate, endDate]);

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
        <p className="text-sm text-gray-600">Recent rashan distributions processed by this retailer</p>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flow-root">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by citizen name" className="px-3 py-2 border rounded w-64" />
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2 border rounded" />
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-2 border rounded" />
                <button onClick={() => { setQuery(''); setStartDate(''); setEndDate(''); }} className="px-3 py-2 border rounded text-sm">Clear</button>
              </div>
            </div>

            {transactions.length === 0 ? (
              <div className="text-center text-sm text-gray-500 py-8">No transactions available. Ensure the `transactions` table exists in Supabase or process distributions via the admin panel.</div>
            ) : (
                  <ul className="-my-5 divide-y divide-gray-200">
                    {filteredTransactions.map(tx => (
                  <li key={tx.id} className="py-5">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                          <CreditCard className="h-4 w-4 text-green-600" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-900 truncate">{tx.citizen || tx.citizen_name || tx.citizen_id}</p>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">{tx.status || 'success'}</span>
                        </div>

                        <p className="text-sm text-gray-500 mt-1">{renderItems(tx.items) || tx.description}</p>
                        <p className="text-sm text-gray-700 mt-2 font-semibold">Total: {formatCurrency(tx.amount || tx.total_amount)} to {tx.citizen || tx.citizen_name || tx.citizen_id}</p>
                      </div>

                      <div className="flex-shrink-0 text-right">
                        <p className="text-xs text-gray-500">{tx.date || tx.created_at}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RetailerTransactions;
