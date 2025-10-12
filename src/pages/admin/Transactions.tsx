import React from 'react';
import supabase from '../../lib/supabaseClient';
import { useToast } from '../../components/ui/ToastProvider';

const MIGRATION_SQL = `-- Create retailer_allocations table
CREATE TABLE public.retailer_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL,
  allocated_amount numeric NOT NULL DEFAULT 0,
  remaining_amount numeric NOT NULL DEFAULT 0,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);
`;

export default function AdminTransactions() {
  const [allocations, setAllocations] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [retailerMap, setRetailerMap] = React.useState<Record<string, string>>({});
  const [transactions, setTransactions] = React.useState<any[]>([]);
  const [txLoading, setTxLoading] = React.useState(false);
  const [citizenMap, setCitizenMap] = React.useState<Record<string,string>>({});
  const [activeTab, setActiveTab] = React.useState<'allocations' | 'transactions'>('allocations');
  const { show } = useToast();

  React.useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      if (!supabase) {
        show('Supabase client not available. Cannot load allocations.', 'error');
        setAllocations([]);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase.from('retailer_allocations').select('id,retailer_id,allocated_amount,remaining_amount,metadata,created_at').order('created_at', { ascending: false }).limit(1000);
        if (error) {
          // If table is missing, surface migration SQL
          console.error('Error fetching retailer_allocations:', error);
          show('Could not load retailer_allocations. See console for migration SQL.', 'error');
          console.info('Migration SQL for retailer_allocations:\n', MIGRATION_SQL);
          if (mounted) setAllocations([]);
        } else {
          if (mounted) setAllocations(Array.isArray(data) ? data : []);
          // fetch retailer names for display/search
          try {
            const retailerIds = Array.from(new Set((data || []).map((r: any) => r.retailer_id).filter(Boolean)));
            if (retailerIds.length > 0) {
              const { data: profiles } = await supabase.from('profiles').select('id,full_name').in('id', retailerIds);
              const map: Record<string,string> = {};
              (profiles || []).forEach((p: any) => { map[p.id] = p.full_name || ''; });
              if (mounted) setRetailerMap(map);
            }
          } catch (e) {
            console.warn('Failed to fetch retailer profiles for allocations', e);
          }
          // fetch distribution transactions in parallel
          (async () => {
            if (!supabase) return;
            try {
              if (mounted) setTxLoading(true);
              const { data: txData, error: txErr } = await supabase.from('distribution_transactions').select('id,retailer_id,citizen_id,amount,items,allocation_breakdown,metadata,created_at').order('created_at', { ascending: false }).limit(1000);
              if (txErr) {
                console.error('Error fetching distribution_transactions:', txErr);
                // If missing, inform admin (but don't spam)
              } else {
                if (mounted) setTransactions(Array.isArray(txData) ? txData : []);

                // fetch citizen and retailer names for transactions
                try {
                  const citizenIds = Array.from(new Set((txData || []).map((t: any) => t.citizen_id).filter(Boolean)));
                  const txRetailerIds = Array.from(new Set((txData || []).map((t: any) => t.retailer_id).filter(Boolean)));
                  const neededRetailers = txRetailerIds.filter((id: string) => !retailerMap[id]);

                  if (citizenIds.length > 0) {
                    const { data: citProfiles } = await supabase.from('profiles').select('id,full_name').in('id', citizenIds);
                    const cmap: Record<string,string> = {};
                    (citProfiles || []).forEach((p: any) => { cmap[p.id] = p.full_name || ''; });
                    if (mounted) setCitizenMap(cmap);
                  }

                  if (neededRetailers.length > 0) {
                    const { data: rProfiles } = await supabase.from('profiles').select('id,full_name').in('id', neededRetailers);
                    const rmap: Record<string,string> = {};
                    (rProfiles || []).forEach((p: any) => { rmap[p.id] = p.full_name || ''; });
                    if (mounted) setRetailerMap(prev => ({ ...prev, ...rmap }));
                  }
                } catch (e) {
                  console.warn('Failed to fetch profiles for transactions', e);
                }
              }
            } catch (e) {
              console.error('Unexpected error loading distribution transactions', e);
            } finally {
              if (mounted) setTxLoading(false);
            }
          })();
        }
      } catch (e) {
        console.error('Unexpected error loading allocations', e);
        show('Unexpected error loading allocations. See console.', 'error');
        if (mounted) setAllocations([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => { mounted = false; };
  }, []);

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold mb-4">Transactions & Allocations</h2>

      <div className="mb-4">
        <nav className="flex gap-2">
          <button
            className={`px-3 py-2 rounded ${activeTab === 'allocations' ? 'bg-gray-200' : 'bg-white'}`}
            onClick={() => setActiveTab('allocations')}
          >
            Retailer Allocations
          </button>
          <button
            className={`px-3 py-2 rounded ${activeTab === 'transactions' ? 'bg-gray-200' : 'bg-white'}`}
            onClick={() => setActiveTab('transactions')}
          >
            Distribution Transactions ({transactions.length})
          </button>
        </nav>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={activeTab === 'allocations' ? 'Search by retailer ID or name' : 'Search by retailer name, retailer ID, citizen name, or citizen ID'}
          className="border px-3 py-2 rounded w-full max-w-md"
        />
        <button onClick={() => setQuery('')} className="text-sm text-gray-600">Clear</button>
      </div>

      {activeTab === 'allocations' && (
        <>
          {loading && <div className="text-sm text-gray-500">Loading...</div>}
          {!loading && allocations.length === 0 && (
            <div className="text-sm text-gray-500 py-8">No allocations found. Ensure the <code>retailer_allocations</code> table exists and has rows.</div>
          )}

          {(() => {
            const q = (query || '').toLowerCase().trim();
            const filtered = !q ? allocations : allocations.filter((a: any) => {
              const id = (a.retailer_id || '').toLowerCase();
              const name = ((retailerMap[a.retailer_id] || '')).toLowerCase();
              return id.includes(q) || name.includes(q);
            });
            if (filtered.length === 0) return <div className="text-sm text-gray-500 py-8">No matching allocations.</div>;
            return (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                  <thead>
                    <tr>
                      <th className="px-4 py-2 text-left">ID</th>
                      <th className="px-4 py-2 text-left">Retailer</th>
                      <th className="px-4 py-2 text-right">Allocated</th>
                      <th className="px-4 py-2 text-right">Remaining</th>
                      <th className="px-4 py-2 text-left">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((a: any) => (
                      <tr key={a.id} className="border-t">
                        <td className="px-4 py-2 text-sm text-gray-700">{a.id}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">
                          <div className="font-medium">{retailerMap[a.retailer_id] || a.retailer_id}</div>
                          <div className="text-xs text-gray-500 break-all">{a.retailer_id}</div>
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-700 text-right">{a.allocated_amount}</td>
                        <td className="px-4 py-2 text-sm text-gray-700 text-right">{a.remaining_amount}</td>
                        <td className="px-4 py-2 text-sm text-gray-500">{new Date(a.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </>
      )}

      {activeTab === 'transactions' && (
        <>
          {txLoading && <div className="text-sm text-gray-500">Loading transactions...</div>}
          {!txLoading && transactions.length === 0 && (
            <div className="text-sm text-gray-500 py-8">No distribution transactions found.</div>
          )}

          {(() => {
            const q = (query || '').toLowerCase().trim();
            const filtered = !q ? transactions : transactions.filter((t: any) => {
              const rId = (t.retailer_id || '').toLowerCase();
              const rName = (retailerMap[t.retailer_id] || '').toLowerCase();
              const cId = (t.citizen_id || '').toLowerCase();
              const cName = (citizenMap[t.citizen_id] || '').toLowerCase();
              return rId.includes(q) || rName.includes(q) || cId.includes(q) || cName.includes(q);
            });

            if (filtered.length === 0) return <div className="text-sm text-gray-500 py-8">No matching transactions.</div>;

            return (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                  <thead>
                    <tr>
                      <th className="px-4 py-2 text-left">ID</th>
                      <th className="px-4 py-2 text-left">Retailer</th>
                      <th className="px-4 py-2 text-left">Citizen</th>
                      <th className="px-4 py-2 text-right">Amount</th>
                      <th className="px-4 py-2 text-left">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((t: any) => (
                      <tr key={t.id} className="border-t">
                        <td className="px-4 py-2 text-sm text-gray-700">{t.id}</td>
                        <td className="px-4 py-2 text-sm text-gray-700">
                          <div className="font-medium">{retailerMap[t.retailer_id] || t.retailer_id}</div>
                          <div className="text-xs text-gray-500 break-all">{t.retailer_id}</div>
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-700">
                          <div className="font-medium">{citizenMap[t.citizen_id] || t.citizen_id}</div>
                          <div className="text-xs text-gray-500 break-all">{t.citizen_id}</div>
                        </td>
                        <td className="px-4 py-2 text-sm text-gray-700 text-right">{t.amount}</td>
                        <td className="px-4 py-2 text-sm text-gray-500">{new Date(t.created_at).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
