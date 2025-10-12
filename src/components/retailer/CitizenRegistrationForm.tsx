import React, { useState } from 'react';
import { X, Upload } from 'lucide-react';
import { Button, Input, Card, CardBody } from '../../components/ui';
import { useToast } from '../ui/ToastProvider';
import { useAuthStore } from '../../store/authStore';
import supabase, { uploadToDefaultBucket, DEFAULT_STORAGE_BUCKET, getPublicUrl } from '../../lib/supabaseClient';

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
  const [pictureFile, setPictureFile] = useState<File | null>(null);
  const [nicFile, setNicFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuthStore();
  const { show } = useToast();

  const isApprovedRetailer = (() => {
    if (!user) return false;
    // if logged in as application user, check applicationStatus
    if ((user as any).applicationStatus) return (user as any).applicationStatus === 'approved';
    // otherwise, check isVerified or isActive
    return (user as any).isVerified === true || (user as any).isActive === true;
  })();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target as any;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isApprovedRetailer) {
      show('Your account is not approved to register citizens.', 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      // simple validation
      if (!form.name || !form.cnic) {
        show('Name and CNIC required', 'error');
        return;
      }
      // If Supabase is available, upload files to storage and insert a pending profile row
      if (supabase) {
        const docs: any = { picture: null, nicPicture: null };

        const uploadAndGetUrl = async (file: File, path: string) => {
          try {
            const publicUrl = await uploadToDefaultBucket(path, file);
            if (publicUrl) return publicUrl;
            // try direct public url
            const direct = getPublicUrl(DEFAULT_STORAGE_BUCKET, path);
            if (direct) return direct;
            // fallback to signed url
            const { data: signedData, error: signedErr } = await supabase.storage.from(DEFAULT_STORAGE_BUCKET).createSignedUrl(path, 60 * 60);
            if (signedErr) return null;
            // @ts-ignore
            return signedData?.signedUrl || signedData?.signedURL || null;
          } catch (err: any) {
            console.error('upload error', err);
            const msg = String(err?.message || err);
            if (msg.toLowerCase().includes('row-level security') || msg.toLowerCase().includes('violates row-level security')) {
              // inline fallback for small files
              const MAX_INLINE_BYTES = 1024 * 1024; // 1 MB
              if (file.size <= MAX_INLINE_BYTES) {
                try {
                  const dataUrl = await fileToDataUrl(file);
                  if (dataUrl) {
                    show('Storage upload blocked by policy; attaching file inline in application (admin should enable storage uploads).', 'info');
                    return dataUrl;
                  }
                } catch (inner) {
                  console.warn('Inline fallback failed', inner);
                }
              } else {
                show('Storage upload blocked by policy and file is too large for inline fallback. Please contact admin.', 'error');
              }
            }
            return null;
          }
        };

        const fileToDataUrl = (file: File): Promise<string | null> => {
          return new Promise((resolve, reject) => {
            try {
              const reader = new FileReader();
              reader.onload = () => {
                const result = reader.result as string | ArrayBuffer | null;
                if (typeof result === 'string') resolve(result);
                else resolve(null);
              };
              reader.onerror = (err) => reject(err);
              reader.readAsDataURL(file);
            } catch (err) {
              reject(err);
            }
          });
        };

        try {
          if (pictureFile) {
            const path = `documents/${Date.now()}-${pictureFile.name}`;
            const url = await uploadAndGetUrl(pictureFile, path);
            if (url) docs.picture = url;
          }
          if (nicFile) {
            const path = `documents/${Date.now()}-${nicFile.name}`;
            const url = await uploadAndGetUrl(nicFile, path);
            if (url) docs.nicPicture = url;
          }

          const insertPayload: any = {
            email: `${form.cnic}@local`,
            role: 'citizen',
            full_name: form.name,
            cnic: form.cnic,
            phone: form.phone || null,
            application_status: 'pending',
            is_active: false,
            // store documents in both top-level `documents` (JSONB) and inside metadata for compatibility
            documents: docs,
            metadata: { documents: docs, registeredBy }
          };

          const { data, error } = await supabase.from('profiles').insert(insertPayload).select().single();
          if (error) {
            console.error('Supabase insert citizen application error', error);
            show('Failed to submit application', 'error');
          } else {
            show('Citizen application submitted. ID: ' + data.id, 'success');
            onClose();
          }
        } catch (err) {
          console.error('Citizen registration upload error', err);
          show('Failed to upload files or submit application', 'error');
        }
      } else {
        show('Unable to submit: Supabase not configured or reachable.', 'error');
      }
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
                  <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; setPictureFile(f || null); if (f) setForm(prev => ({ ...prev, picture: URL.createObjectURL(f) })); }} className="w-full" />
                  {form.picture && <img src={form.picture} alt="preview" className="mt-2 mx-auto w-24 h-24 object-cover rounded" />}
                </div>
              </label>

              <label className="block text-sm">
                <span className="text-gray-700">CNIC Picture</span>
                <div className="mt-1 border-dashed border p-3 rounded text-center">
                  <Upload className="mx-auto mb-2" />
                  <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; setNicFile(f || null); if (f) setForm(prev => ({ ...prev, nicPicture: URL.createObjectURL(f) })); }} className="w-full" />
                  {form.nicPicture && <img src={form.nicPicture} alt="nic-preview" className="mt-2 mx-auto w-24 h-24 object-cover rounded" />}
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" loading={isSubmitting} disabled={!isApprovedRetailer}>Submit Application</Button>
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
              <Button type="submit" loading={isSubmitting} disabled={!isApprovedRetailer}>Submit Application</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};

export default CitizenRegistrationForm;
