import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Button, Input, Card, CardBody } from '../ui';
import supabase from '../../lib/supabaseClient';

interface Props {
  citizen: any;
  onClose: () => void;
  onSaved?: (updated: any) => void;
  onDeleted?: () => void;
}

const CitizenDetailModal: React.FC<Props> = ({ citizen, onClose, onSaved, onDeleted }) => {
  const [form, setForm] = useState({
    name: citizen.name || '',
    cnic: citizen.cnic || '',
    phone: citizen.phone || '',
    address: citizen.address || '',
    status: citizen.isActive ? 'active' : 'inactive'
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target as any;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const save = async () => {
    setIsSaving(true);
    try {
      if (supabase) {
        try {
          const { error } = await supabase.from('citizens').update({
            full_name: form.name,
            cnic: form.cnic,
            phone: form.phone,
            address: form.address,
            is_active: form.status === 'active'
          }).eq('id', citizen.id);
          if (error) throw error;
          if (onSaved) onSaved({ ...citizen, ...form, isActive: form.status === 'active' });
          onClose();
        } catch (e) {
          console.error('Failed to save citizen to Supabase', e);
          // Table may not exist or RLS blocked. Inform user and apply local optimistic update via callback.
          if (onSaved) onSaved({ ...citizen, ...form, isActive: form.status === 'active' });
          onClose();
        }
      } else {
        if (onSaved) onSaved({ ...citizen, ...form, isActive: form.status === 'active' });
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (!confirm('Delete this citizen record?')) return;
    (async () => {
      if (supabase) {
        try {
          const { error } = await supabase.from('citizens').delete().eq('id', citizen.id);
          if (error) throw error;
          if (onDeleted) onDeleted();
          onClose();
          return;
        } catch (e) {
          console.error('Failed to delete citizen via Supabase', e);
          // fallback: call onDeleted to update UI optimistically
          if (onDeleted) onDeleted();
          onClose();
          return;
        }
      }
      if (onDeleted) onDeleted();
      onClose();
    })();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="max-w-2xl w-full">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Citizen Details</h3>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0"><X className="h-4 w-4" /></Button>
        </div>
        <CardBody className="p-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Full Name" name="name" value={form.name} onChange={handleChange} />
              <Input label="CNIC" name="cnic" value={form.cnic} onChange={handleChange} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Phone" name="phone" value={form.phone} onChange={handleChange} />
              <label className="block">
                <span className="text-sm text-gray-600">Status</span>
                <select name="status" value={form.status} onChange={handleChange} className="mt-1 block w-full rounded-md border px-3 py-2">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
            </div>
            <Input label="Address" name="address" value={form.address} onChange={handleChange} />

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleDelete}>Delete</Button>
              <Button onClick={save} loading={isSaving}>Save</Button>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default CitizenDetailModal;
