import React, { useState } from 'react';
import { X, MapPin } from 'lucide-react';
import { Button, Input, Card, CardHeader, CardBody } from '../ui';
import type { RetailerApplication } from '../../types';

interface RetailerRegistrationFormProps {
  onClose: () => void;
  onSubmit: (data: Partial<RetailerApplication>) => void;
  isSubmitting?: boolean;
}

const RetailerRegistrationForm: React.FC<RetailerRegistrationFormProps> = ({
  onClose,
  onSubmit,
  isSubmitting = false
}) => {
  const [formData, setFormData] = useState({
    applicantName: '',
    email: '',
    phone: '',
    cnic: '',
    storeName: '',
    storeAddress: '',
    licenseNumber: '',
    password: '',
    location: {
      latitude: 0,
      longitude: 0
    }
  });

  const [cnicCopyFile, setCnicCopyFile] = useState<File | null>(null);
  const [licenseCopyFile, setLicenseCopyFile] = useState<File | null>(null);
  const [storePictures, setStorePictures] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{ cnic?: string; license?: string; pictures: string[] }>({ pictures: [] });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.applicantName.trim()) {
      newErrors.applicantName = 'Applicant name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    }

    if (!formData.cnic.trim()) {
      newErrors.cnic = 'CNIC is required';
    } else if (!/^\d{5}-\d{7}-\d{1}$/.test(formData.cnic)) {
      newErrors.cnic = 'CNIC format should be 12345-1234567-1';
    }

    if (!formData.storeName.trim()) {
      newErrors.storeName = 'Store name is required';
    }

    if (!formData.storeAddress.trim()) {
      newErrors.storeAddress = 'Store address is required';
    }

    if (!formData.licenseNumber.trim()) {
      newErrors.licenseNumber = 'License number is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      const applicationData: Partial<RetailerApplication> = {
        ...formData,
        status: 'pending', // Admin added registration should be pending for consistency
        appliedAt: new Date().toISOString(),
        // documents may include File objects (will be handled by caller)
        documents: {
          cnicCopy: cnicCopyFile,
          licenseCopy: licenseCopyFile,
          storePictures: storePictures
        } as any
      };
      onSubmit(applicationData as any);
    }
  };

  const handleCnicFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (f) {
      setCnicCopyFile(f);
      setPreviews(prev => ({ ...prev, cnic: URL.createObjectURL(f) }));
    }
  };

  const handleLicenseFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (f) {
      setLicenseCopyFile(f);
      setPreviews(prev => ({ ...prev, license: URL.createObjectURL(f) }));
    }
  };

  const handleStorePictures = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length) {
      setStorePictures(prev => [...prev, ...files]);
      setPreviews(prev => ({ ...prev, pictures: [...prev.pictures, ...files.map(f => URL.createObjectURL(f))] }));
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            location: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            }
          }));
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Register New Retailer</h2>
            <p className="text-sm text-gray-600">Add a new partner store to the network</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 border-b pb-2">
                Personal Information
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  name="applicantName"
                  value={formData.applicantName}
                  onChange={handleInputChange}
                  error={errors.applicantName}
                  placeholder="Enter full name"
                  required
                />

                <Input
                  label="CNIC Number"
                  name="cnic"
                  value={formData.cnic}
                  onChange={handleInputChange}
                  error={errors.cnic}
                  placeholder="12345-1234567-1"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  error={errors.email}
                  placeholder="retailer@email.com"
                  required
                />

                <Input
                  label="Choose a Password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Minimum 6 characters"
                />

                <Input
                  label="Phone Number"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  error={errors.phone}
                  placeholder="+92-300-1234567"
                  required
                />
              </div>
            </div>

            {/* Store Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-gray-900 border-b pb-2">
                Store Information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Store Name"
                  name="storeName"
                  value={formData.storeName}
                  onChange={handleInputChange}
                  error={errors.storeName}
                  placeholder="ABC General Store"
                  required
                />

                <Input
                  label="License Number"
                  name="licenseNumber"
                  value={formData.licenseNumber}
                  onChange={handleInputChange}
                  error={errors.licenseNumber}
                  placeholder="LIC-2024-001"
                  required
                />
              </div>

              <Input
                label="Store Address"
                name="storeAddress"
                value={formData.storeAddress}
                onChange={handleInputChange}
                error={errors.storeAddress}
                placeholder="Complete store address with area and city"
                required
              />

              {/* Document uploads */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Documents</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-gray-600">CNIC Copy</label>
                    <input type="file" accept="image/*,application/pdf" onChange={handleCnicFile} />
                    {previews.cnic && <img src={previews.cnic} alt="cnic" className="mt-2 h-20 object-contain" />}
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600">License Copy</label>
                    <input type="file" accept="image/*,application/pdf" onChange={handleLicenseFile} />
                    {previews.license && <img src={previews.license} alt="license" className="mt-2 h-20 object-contain" />}
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600">Store Pictures</label>
                    <input type="file" accept="image/*" multiple onChange={handleStorePictures} />
                    <div className="flex gap-2 mt-2">
                      {previews.pictures.map((src, idx) => (
                        <img key={idx} src={src} alt={`pic-${idx}`} className="h-16 object-cover rounded" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Store Location
                </label>
                <div className="flex items-center space-x-4">
                  <div className="grid grid-cols-2 gap-2 flex-1">
                    <Input
                      placeholder="Latitude"
                      value={formData.location.latitude || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        location: { ...prev.location, latitude: parseFloat(e.target.value) || 0 }
                      }))}
                    />
                    <Input
                      placeholder="Longitude"
                      value={formData.location.longitude || ''}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        location: { ...prev.location, longitude: parseFloat(e.target.value) || 0 }
                      }))}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={getCurrentLocation}
                    className="shrink-0"
                  >
                    <MapPin className="h-4 w-4 mr-2" />
                    Get Current
                  </Button>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end space-x-3 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                Register Retailer
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};

export default RetailerRegistrationForm;