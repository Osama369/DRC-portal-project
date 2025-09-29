import React, { useState } from 'react';
import { X, Upload } from 'lucide-react';
import { Button, Input, Card, CardBody } from '../../components/ui';
import localDb from '../../services/localDb';

interface Props {
  onClose: () => void;
  registeredBy?: string;
  inline?: boolean;
}

const CitizenRegistrationForm: React.FC<Props> = ({ onClose, registeredBy, inline = false }) => {
  const [form, setForm] = useState({
    name: '',
    cnic: '',
    marriedStatus: 'single',
    phone: '',
    address: '',
    picture: '',
    nicPicture: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target as any;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // simple validation
      if (!form.name || !form.cnic) {
        alert('Name and CNIC required');
        return;
      }
      const app = localDb.addCitizenApplication({ ...form, registeredBy });
      alert('Citizen application submitted. ID: ' + app.id);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // If inline mode is requested, render the card inline (no modal overlay)
  if (inline) {
    return (
      <Card className="max-w-2xl w-full">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Register Citizen</h3>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0"><X className="h-4 w-4" /></Button>
        </div>
        <CardBody className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Full Name" name="name" value={form.name} onChange={handleChange} required />
              <Input label="CNIC" name="cnic" value={form.cnic} onChange={handleChange} placeholder="12345-1234567-1" required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-sm text-gray-600">Marital Status</span>
                <select name="marriedStatus" value={form.marriedStatus} onChange={handleChange} className="mt-1 block w-full rounded-md border px-3 py-2">
                  <option value="single">Single</option>
                  <option value="married">Married</option>
                </select>
              </label>
              <Input label="Phone" name="phone" value={form.phone} onChange={handleChange} />
            </div>

            <Input label="Address" name="address" value={form.address} onChange={handleChange} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block text-sm">
                <span className="text-gray-700">Picture</span>
                <div className="mt-1 border-dashed border p-3 rounded text-center">
                  <Upload className="mx-auto mb-2" />
                  <input type="text" name="picture" value={form.picture} onChange={handleChange} placeholder="Image URL (for demo)" className="w-full" />
                </div>
              </label>

              <label className="block text-sm">
                <span className="text-gray-700">CNIC Picture</span>
                <div className="mt-1 border-dashed border p-3 rounded text-center">
                  <Upload className="mx-auto mb-2" />
                  <input type="text" name="nicPicture" value={form.nicPicture} onChange={handleChange} placeholder="Image URL (for demo)" className="w-full" />
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" loading={isSubmitting}>Submit Application</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    );
  }

  // Default: modal overlay
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <Card className="max-w-2xl w-full">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Register Citizen</h3>
          <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0"><X className="h-4 w-4" /></Button>
        </div>
        <CardBody className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Full Name" name="name" value={form.name} onChange={handleChange} required />
              <Input label="CNIC" name="cnic" value={form.cnic} onChange={handleChange} placeholder="12345-1234567-1" required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-sm text-gray-600">Marital Status</span>
                <select name="marriedStatus" value={form.marriedStatus} onChange={handleChange} className="mt-1 block w-full rounded-md border px-3 py-2">
                  <option value="single">Single</option>
                  <option value="married">Married</option>
                </select>
              </label>
              <Input label="Phone" name="phone" value={form.phone} onChange={handleChange} />
            </div>

            <Input label="Address" name="address" value={form.address} onChange={handleChange} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block text-sm">
                <span className="text-gray-700">Picture</span>
                <div className="mt-1 border-dashed border p-3 rounded text-center">
                  <Upload className="mx-auto mb-2" />
                  <input type="text" name="picture" value={form.picture} onChange={handleChange} placeholder="Image URL (for demo)" className="w-full" />
                </div>
              </label>

              <label className="block text-sm">
                <span className="text-gray-700">CNIC Picture</span>
                <div className="mt-1 border-dashed border p-3 rounded text-center">
                  <Upload className="mx-auto mb-2" />
                  <input type="text" name="nicPicture" value={form.nicPicture} onChange={handleChange} placeholder="Image URL (for demo)" className="w-full" />
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" loading={isSubmitting}>Submit Application</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};

export default CitizenRegistrationForm;
