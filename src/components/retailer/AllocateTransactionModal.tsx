import { useState } from 'react';
import supabase from '../../lib/supabaseClient';
import { useToast } from '../../components/ui/ToastProvider';
import { useAuthStore } from '../../store/authStore';

type Item = { name: string; qty: number; unit?: string; price?: number };

interface Props {
  open: boolean;
  citizen: any;
  onClose: () => void;
  onCreated?: () => void;
}

const MIGRATION_SQL = `-- Create distribution_transactions table
CREATE TABLE IF NOT EXISTS public.distribution_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  citizen_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  amount numeric(14,2) NOT NULL CHECK (amount >= 0),
  items jsonb DEFAULT '[]'::jsonb,
  allocation_breakdown jsonb DEFAULT '[]'::jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);`;

export default function AllocateTransactionModal({ open, citizen, onClose, onCreated }: Props) {
  const { show } = useToast();
  const [amount, setAmount] = useState<string>('');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const addItem = () => setItems(prev => [...prev, { name: '', qty: 1, unit: '', price: 0 }]);
  const updateItem = (idx: number, patch: Partial<Item>) => setItems(prev => prev.map((it, i) => i === idx ? { ...it, ...patch } : it));

  const handleSubmit = async () => {
    if (!citizen) return show('No citizen selected', 'error');
    const parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount < 0) return show('Enter a valid amount', 'error');
    setLoading(true);
    try {
      // Prefer the persisted auth store (populated on login) for retailer id/email
      const { user } = useAuthStore.getState();
      const retailerId = user?.id || null;
      if (!retailerId) {
        show('Retailer identity not available. Please re-login.', 'error');
        setLoading(false);
        return;
      }

      // 1) Load allocations with remaining funds (FIFO)
      const { data: allocRows, error: allocErr } = await supabase
        .from('retailer_allocations')
        .select('id,remaining_amount')
        .eq('retailer_id', retailerId)
        .gt('remaining_amount', 0)
        .order('created_at', { ascending: true })
        .limit(100);
      if (allocErr) throw allocErr;

      let amountToCover = parsedAmount;
      const breakdown: Array<{ allocation_id: string; amount: number }> = [];
      const updatesToApply: Array<{ id: string; prev: number; newVal: number }> = [];

      if (Array.isArray(allocRows) && allocRows.length > 0) {
        for (const a of allocRows) {
          if (amountToCover <= 0) break;
          const avail = Number(a.remaining_amount || 0);
          if (avail <= 0) continue;
          const take = Math.min(avail, amountToCover);
          const newRemaining = +(avail - take).toFixed(2);

          // Attempt an atomic update: only apply if remaining_amount is still >= take
          const { data: updData, error: updErr } = await supabase
            .from('retailer_allocations')
            .update({ remaining_amount: newRemaining })
            .eq('id', a.id)
            .gte('remaining_amount', take)
            .select('id,remaining_amount');

          if (updErr) {
            // rollback previous updates
            for (const u of updatesToApply) {
              try {
                await supabase.from('retailer_allocations').update({ remaining_amount: u.prev }).eq('id', u.id);
              } catch (e) { console.error('Rollback failed for allocation', u.id, e); }
            }
            throw updErr;
          }

          // If update returned no rows, the allocation was consumed by another process
          if (!updData || (Array.isArray(updData) && updData.length === 0)) {
            // rollback previous updates
            for (const u of updatesToApply) {
              try {
                await supabase.from('retailer_allocations').update({ remaining_amount: u.prev }).eq('id', u.id);
              } catch (e) { console.error('Rollback failed for allocation', u.id, e); }
            }
            throw new Error('Failed to reserve allocation (race condition). Try again.');
          }

          // record for potential rollback and for breakdown
          updatesToApply.push({ id: a.id, prev: Number(a.remaining_amount || 0), newVal: newRemaining });
          breakdown.push({ allocation_id: a.id, amount: take });
          amountToCover = +(amountToCover - take);
        }
      }

      // 2) Insert distribution transaction with allocation_breakdown and info about any uncovered remainder
      const payload = {
        retailer_id: retailerId,
        citizen_id: citizen.id,
        amount: parsedAmount,
        items: items || [],
        allocation_breakdown: breakdown,
        metadata: { created_by: user?.email || 'unknown', remainder_uncovered: amountToCover > 0 ? amountToCover : 0 }
      };

      const { error: insErr } = await supabase.from('distribution_transactions').insert([payload]);
      if (insErr) {
        console.error('Error inserting distribution transaction', insErr);
        // attempt rollback of allocation updates
        for (const u of updatesToApply) {
          try {
            await supabase.from('retailer_allocations').update({ remaining_amount: u.prev }).eq('id', u.id);
          } catch (e) { console.error('Rollback failed for allocation after insert failure', u.id, e); }
        }
        if ((insErr as any)?.code === '42P01' || (insErr as any)?.message?.toLowerCase().includes('does not exist')) {
          console.warn('distribution_transactions table missing. Migration SQL:\n', MIGRATION_SQL);
          show('distribution_transactions table appears missing. Check console for migration SQL.', 'error');
        } else {
          show('Failed to save transaction. See console for details.', 'error');
        }
        setLoading(false);
        return;
      }

      // success
      show('Transaction recorded and allocations updated', 'success');
      setAmount('');
      setItems([]);
      onCreated && onCreated();
      onClose();
    } catch (e) {
      console.error('Error creating distribution transaction', e);
      show('Error creating transaction. See console for details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black opacity-40" onClick={onClose} />
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl p-6 z-50">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium">Record Distribution</h3>
          <button className="text-gray-500" onClick={onClose}>Close</button>
        </div>

        <div className="mt-4">
          <div className="mb-3">
            <label className="block text-sm text-gray-600">Citizen</label>
            <div className="font-medium">{citizen?.full_name || citizen?.name || citizen?.id}</div>
          </div>

          <div className="mb-3">
            <label className="block text-sm text-gray-600">Amount</label>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 border rounded" placeholder="Enter total amount" />
          </div>

          <div className="mb-3">
            <div className="flex items-center justify-between">
              <label className="block text-sm text-gray-600">Items (what was distributed)</label>
              <button className="text-sm text-primary-600" onClick={(e) => { e.preventDefault(); addItem(); }}>Add item</button>
            </div>

            {items.length === 0 && <div className="text-xs text-gray-500 mt-2">No items added.</div>}

            <div className="space-y-2 mt-2">
              {items.map((it, idx) => (
                <div key={idx} className="flex gap-2">
                  <input value={it.name} onChange={(e) => updateItem(idx, { name: e.target.value })} placeholder="Name" className="px-2 py-1 border rounded w-2/5" />
                  <input value={String(it.qty)} onChange={(e) => updateItem(idx, { qty: Number(e.target.value || 0) })} placeholder="Qty" className="px-2 py-1 border rounded w-1/5" />
                  <input value={it.unit} onChange={(e) => updateItem(idx, { unit: e.target.value })} placeholder="Unit" className="px-2 py-1 border rounded w-1/5" />
                  <input value={String(it.price)} onChange={(e) => updateItem(idx, { price: Number(e.target.value || 0) })} placeholder="Price" className="px-2 py-1 border rounded w-1/5" />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button onClick={onClose} className="px-4 py-2 border rounded">Cancel</button>
            <button onClick={handleSubmit} disabled={loading} className="px-4 py-2 bg-primary-600 text-white rounded">{loading ? 'Saving...' : 'Save Transaction'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
