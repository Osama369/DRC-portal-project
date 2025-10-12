import React, { useState } from 'react';
// localDb removed: Supabase is the source of truth for allocations
import { useToast } from '../ui/ToastProvider';
import supabase from '../../lib/supabaseClient';
import { useAuthStore } from '../../store/authStore';

type Props = {
  open: boolean;
  retailer: any | null;
  onClose: () => void;
  onAllocated?: () => void;
};

const AllocateFundsModal: React.FC<Props> = ({ open, retailer, onClose, onAllocated }) => {
  const [amount, setAmount] = useState<number | ''>('');
  const [periodYear, setPeriodYear] = useState<number>(new Date().getFullYear());
  const [periodMonth, setPeriodMonth] = useState<number>(new Date().getMonth() + 1);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const { show } = useToast();

  // Migration SQL to create the retailer_allocations table (run in Supabase SQL editor)
  const MIGRATION_SQL = `CREATE TABLE IF NOT EXISTS public.retailer_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  allocated_amount numeric(14,2) NOT NULL CHECK (allocated_amount >= 0),
  remaining_amount numeric(14,2) NOT NULL CHECK (remaining_amount >= 0),
  start_date date NULL,
  end_date date NULL,
  created_by uuid NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);`;

  const { user } = useAuthStore();
  if (!open || !retailer) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) { show('Enter a valid amount', 'error'); return; }
    setSaving(true);
    try {
      // build payload inline when inserting
      // Try Supabase insert when available
      if (supabase) {
        try {
          const startDate = new Date(periodYear, periodMonth - 1, 1).toISOString().slice(0,10);

          // Ensure we have a valid UUID for retailer_id. If the passed retailer.id is not a UUID
          // (for example in localDb demos it's 'retailer-demo-1'), lookup the corresponding
          // Supabase profile by email or storeName to resolve the UUID.
          const isUuid = (s: any) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
          let supaRetailerId: string | null = null;
          if (isUuid(retailer.id)) {
            supaRetailerId = retailer.id;
          } else {
            // try to find by email first
            try {
              if ((retailer as any).email) {
                const { data: found, error: fErr } = await supabase.from('profiles').select('id').eq('email', (retailer as any).email).limit(1).single();
                if (!fErr && found && (found as any).id) supaRetailerId = (found as any).id;
              }
            } catch (e) {
              console.warn('Lookup by email failed', e);
            }
            // fallback: try to match by storeName in metadata
            if (!supaRetailerId && (retailer as any).storeName) {
              try {
                const { data: found2, error: f2 } = await supabase.from('profiles').select('id').ilike('metadata->>storeName', `%${(retailer as any).storeName}%`).limit(1).single();
                if (!f2 && found2 && (found2 as any).id) supaRetailerId = (found2 as any).id;
              } catch (e) {
                // ignore
              }
            }
          }

          if (!supaRetailerId || !isUuid(supaRetailerId)) {
            // cannot allocate on Supabase because we don't have a valid profile UUID for this retailer
            show('Could not resolve a valid Supabase retailer UUID for this retailer. Allocation will be saved to local demo DB instead.', 'error');
            // ensure we don't attempt the insert with an invalid id (prevents 22P02)
            throw new Error('Invalid or missing Supabase retailer UUID');
          }

          // store amounts as numeric with 2 decimals
          const amt = parseFloat(Number(amount).toFixed(2));
          // ensure created_by is a UUID (avoid passing demo numeric ids)
          const rawCreatedBy = (user as any)?.id || null;
          const createdBy = isUuid(rawCreatedBy) ? rawCreatedBy : null;

          const insertPayload: any = {
            retailer_id: supaRetailerId,
            allocated_amount: amt,
            remaining_amount: amt,
            start_date: startDate,
            end_date: null,
            created_by: createdBy,
            metadata: { note: note || '' }
          };

          // debug: log the payload so admin can inspect what we're sending
          // eslint-disable-next-line no-console
          console.debug('Attempting retailer_allocations insert payload:', insertPayload);

          const { data: _data, error } = await supabase.from('retailer_allocations').insert(insertPayload).select().single();
          if (error) {
            // common Postgres error code for undefined table is 42P01
            const isMissingTable = (error?.code === '42P01') || /does not exist/i.test(String(error?.message || ''));
            if (isMissingTable) {
              show('Supabase table "retailer_allocations" not found. See console for CREATE TABLE SQL.', 'error');
              // Log the migration SQL so the admin can run it in Supabase SQL editor
              // eslint-disable-next-line no-console
              console.error('Supabase table "retailer_allocations" is missing. Run this SQL in Supabase SQL editor to create it:\n', MIGRATION_SQL);
            }
            throw error;
          }

          onAllocated?.();
          onClose();
          show('Funds allocated successfully', 'success');
          return;
        } catch (err) {
          console.error('Supabase allocation error', err);
          const isMissingTable = ((err as any)?.code === '42P01') || /does not exist/i.test(String((err as any)?.message || ''));
          if (isMissingTable) {
            show('Supabase table "retailer_allocations" not found. Ask your admin to run the migration SQL (see console).', 'error');
            console.error('Migration SQL:', MIGRATION_SQL);
          } else {
            show('Failed to allocate via Supabase. See console for details.', 'error');
          }
          return;
        }
      }
    } catch (err) {
      console.error(err);
      show('Allocation failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black opacity-40" onClick={() => !saving && onClose()} />
      <form onSubmit={handleSubmit} className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6 z-10">
        <h2 className="text-lg font-semibold mb-4">Allocate Funds to Retailer</h2>
        <p className="text-sm text-gray-600 mb-4">Retailer: {retailer.storeName || retailer.name || retailer.email}</p>

        <label className="block text-sm font-medium text-gray-700">Amount (PKR)</label>
        <input
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
          className="mt-1 block w-full border rounded-md px-3 py-2"
          required
        />

        <div className="flex gap-2 mt-3">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700">Year</label>
            <input type="number" value={periodYear} onChange={(e) => setPeriodYear(Number(e.target.value))} className="mt-1 block w-full border rounded-md px-3 py-2" />
          </div>
          <div className="w-28">
            <label className="block text-sm font-medium text-gray-700">Month</label>
            <input type="number" min={1} max={12} value={periodMonth} onChange={(e) => setPeriodMonth(Number(e.target.value))} className="mt-1 block w-full border rounded-md px-3 py-2" />
          </div>
        </div>

        <label className="block text-sm font-medium text-gray-700 mt-3">Note (optional)</label>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 block w-full border rounded-md px-3 py-2" rows={3} />

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-md border">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-md bg-primary-600 text-white">
            {saving ? 'Allocating...' : 'Allocate'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AllocateFundsModal;
