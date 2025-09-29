import React, { useEffect, useState } from 'react';
import { Shield, ArrowRight, CheckCircle, Upload, MapPin } from 'lucide-react';
import { Button, Input, Card, CardBody } from '../components/ui';
import type { RetailerApplication } from '../types';
import localDb from '../services/localDb';
import { useLocation } from 'react-router-dom';

const PublicRetailerRegistration: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const [formData, setFormData] = useState({
    applicantName: '',
    email: '',
    phone: '',
    cnic: '',
    storeName: '',
    storeAddress: '',
    licenseNumber: '',
    location: {
      latitude: 0,
      longitude: 0
    }
  });

  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    if (token) {
      try {
        const key = 'retailer_register_token_' + token;
        const raw = localStorage.getItem(key);
        if (raw) {
          // prefill a small message or mark the token presence
          setFormData(prev => ({ ...prev, storeName: prev.storeName || 'From QR Registration' }));
        }
      } catch (e) {
        // ignore
      }
    }
  }, [location.search]);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const steps = [
    { id: 1, name: 'Personal Info', description: 'Your personal details' },
    { id: 2, name: 'Store Info', description: 'Store information' },
    { id: 3, name: 'Documents', description: 'Upload documents' },
    { id: 4, name: 'Review', description: 'Review & submit' }
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateStep = (step: number) => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.applicantName.trim()) newErrors.applicantName = 'Name is required';
      if (!formData.email.trim()) newErrors.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
      if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
      if (!formData.cnic.trim()) newErrors.cnic = 'CNIC is required';
      else if (!/^\d{5}-\d{7}-\d{1}$/.test(formData.cnic)) newErrors.cnic = 'Invalid CNIC format';
    }

    if (step === 2) {
      if (!formData.storeName.trim()) newErrors.storeName = 'Store name is required';
      if (!formData.storeAddress.trim()) newErrors.storeAddress = 'Address is required';
      if (!formData.licenseNumber.trim()) newErrors.licenseNumber = 'License number is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length));
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const applicationData: Partial<RetailerApplication> = {
        ...formData,
        status: 'pending',
        appliedAt: new Date().toISOString(),
        documents: {
          cnicCopy: '',
          licenseCopy: '',
          storePictures: []
        }
      };
      
      console.log('Submitting application:', applicationData);
      // persist to local DB for admin to view
      localDb.addRetailerApplication(applicationData as any);
      setIsSubmitted(true);
    } catch (error) {
      console.error('Error submitting application:', error);
    } finally {
      setIsSubmitting(false);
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
        }
      );
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-12 px-4">
        <div className="max-w-md mx-auto">
          <Card className="text-center">
            <CardBody className="p-8 space-y-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  Application Submitted!
                </h1>
                <p className="text-gray-600">
                  Thank you for applying to become a Digital Rashan Card partner. We'll review your application and get back to you within 2-3 business days.
                </p>
              </div>

              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="font-medium text-blue-900 mb-2">What's Next?</h3>
                <ul className="text-sm text-blue-700 space-y-1 text-left">
                  <li>• Application review (1-2 days)</li>
                  <li>• Document verification</li>
                  <li>• Store visit (if required)</li>
                  <li>• Account activation</li>
                </ul>
              </div>

              <Button
                onClick={() => window.location.href = '/'}
                className="w-full"
              >
                Return to Home
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 bg-primary-600 rounded-xl flex items-center justify-center">
              <Shield className="h-6 w-6 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Become a Digital Rashan Card Partner
          </h1>
          <p className="text-lg text-gray-600">
            Join our network and help distribute subsidies in your community
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  currentStep >= step.id
                    ? 'bg-primary-600 border-primary-600 text-white'
                    : 'border-gray-300 text-gray-500'
                }`}>
                  {currentStep > step.id ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    <span>{step.id}</span>
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-1 mx-4 ${
                    currentStep > step.id ? 'bg-primary-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2">
            {steps.map((step) => (
              <div key={step.id} className="text-center">
                <p className="text-xs font-medium text-gray-600">{step.name}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Form */}
        <Card className="mb-8">
          <CardBody className="p-8">
            {/* Step 1: Personal Information */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">Personal Information</h2>
                  <p className="text-gray-600">Let's start with your personal details</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input
                    label="Full Name"
                    name="applicantName"
                    value={formData.applicantName}
                    onChange={handleInputChange}
                    error={errors.applicantName}
                    placeholder="Enter your full name"
                  />

                  <Input
                    label="CNIC Number"
                    name="cnic"
                    value={formData.cnic}
                    onChange={handleInputChange}
                    error={errors.cnic}
                    placeholder="12345-1234567-1"
                  />

                  <Input
                    label="Email Address"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    error={errors.email}
                    placeholder="your@email.com"
                  />

                  <Input
                    label="Phone Number"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    error={errors.phone}
                    placeholder="+92-300-1234567"
                  />
                </div>
              </div>
            )}

            {/* Step 2: Store Information */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">Store Information</h2>
                  <p className="text-gray-600">Tell us about your store</p>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Input
                      label="Store Name"
                      name="storeName"
                      value={formData.storeName}
                      onChange={handleInputChange}
                      error={errors.storeName}
                      placeholder="ABC General Store"
                    />

                    <Input
                      label="License Number"
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleInputChange}
                      error={errors.licenseNumber}
                      placeholder="LIC-2024-001"
                    />
                  </div>

                  <Input
                    label="Store Address"
                    name="storeAddress"
                    value={formData.storeAddress}
                    onChange={handleInputChange}
                    error={errors.storeAddress}
                    placeholder="Complete address including area and city"
                  />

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
                      >
                        <MapPin className="h-4 w-4 mr-2" />
                        Get Location
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Documents */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">Upload Documents</h2>
                  <p className="text-gray-600">Please upload the required documents</p>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">CNIC Copy</label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-400 transition-colors">
                        <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
                        <p className="text-xs text-gray-500">PNG, JPG up to 10MB</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-gray-700">Business License</label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-400 transition-colors">
                        <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
                        <p className="text-xs text-gray-500">PNG, JPG up to 10MB</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Store Photos</label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-400 transition-colors">
                      <Upload className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-600 mb-1">Upload photos of your store</p>
                      <p className="text-xs text-gray-500">Multiple files allowed. PNG, JPG up to 10MB each</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Review */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">Review Your Application</h2>
                  <p className="text-gray-600">Please review all information before submitting</p>
                </div>

                <div className="bg-gray-50 rounded-lg p-6 space-y-4">
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Personal Information</h3>
                    <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                      <div><dt className="font-medium">Name:</dt><dd>{formData.applicantName}</dd></div>
                      <div><dt className="font-medium">CNIC:</dt><dd>{formData.cnic}</dd></div>
                      <div><dt className="font-medium">Email:</dt><dd>{formData.email}</dd></div>
                      <div><dt className="font-medium">Phone:</dt><dd>{formData.phone}</dd></div>
                    </dl>
                  </div>

                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Store Information</h3>
                    <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                      <div><dt className="font-medium">Store Name:</dt><dd>{formData.storeName}</dd></div>
                      <div><dt className="font-medium">License:</dt><dd>{formData.licenseNumber}</dd></div>
                      <div className="md:col-span-2"><dt className="font-medium">Address:</dt><dd>{formData.storeAddress}</dd></div>
                    </dl>
                  </div>
                </div>

                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2">Application Process</h4>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>• Your application will be reviewed within 2-3 business days</li>
                    <li>• We may contact you for additional information</li>
                    <li>• Upon approval, you'll receive login credentials</li>
                    <li>• You can start registering citizens immediately after approval</li>
                  </ul>
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 1}
          >
            Previous
          </Button>

          {currentStep < steps.length ? (
            <Button onClick={handleNext}>
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              Submit Application
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PublicRetailerRegistration;