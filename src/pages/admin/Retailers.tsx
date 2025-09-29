import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Check, 
  X, 
  Eye, 
  QrCode,
  MapPin,
  Phone,
  Mail,
  Store as StoreIcon,
  Calendar,
  Users
} from 'lucide-react';
import { Button, Card, CardBody, Badge, Input } from '../../components/ui';
import RetailerRegistrationForm from '../../components/admin/RetailerRegistrationForm';
import QRCodeGenerator from '../../components/admin/QRCodeGenerator';
import type { Retailer, RetailerApplication } from '../../types';
import localDb from '../../services/localDb';
import ApplicationReviewModal from '../../components/admin/ApplicationReviewModal';

const AdminRetailersPage: React.FC = () => {
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [showQRGenerator, setShowQRGenerator] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load from localDb
  const [retailers, setRetailers] = useState<Retailer[]>(() => {
    // map stored users to Retailer shape if role === 'retailer'
    try {
      const users = (localDb.getUsers() as any[]) || [];
      return users.filter(u => u.role === 'retailer').map(u => ({ ...u } as Retailer));
    } catch (e) { return []; }
  });
 

  const [pendingApplications, setPendingApplications] = useState<RetailerApplication[]>(() => {
    try { return localDb.getRetailerApplications(); } catch (e) { return []; }
  });
  const [activeApplication, setActiveApplication] = useState<RetailerApplication | null>(null);

  useEffect(() => {
    // refresh from localDb when component mounts
    setRetailers(() => {
      try { const users = (localDb.getUsers() as any[]) || []; return users.filter(u => u.role === 'retailer').map(u => ({ ...u } as Retailer)); } catch (e) { return []; }
    });
    setPendingApplications(localDb.getRetailerApplications());
  }, []);

  const handleRegisterRetailer = async (data: Partial<RetailerApplication>) => {
    setIsSubmitting(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      console.log('Registering retailer:', data);
      // Admin-created registration -> create retailer account
      const result = localDb.createRetailerByAdmin({
        email: data.email || 'unknown@local',
        name: data.applicantName,
        storeName: data.storeName,
        storeAddress: data.storeAddress,
        licenseNumber: data.licenseNumber,
        location: data.location as any
      } as any);
      // reload list
      setRetailers(prev => [...prev, result.user as any]);
      setShowRegistrationForm(false);
      // show credentials (in a simple alert for demo)
      alert(`Retailer created. Email: ${result.user.email}\nPassword: ${result.password}`);
    } catch (error) {
      console.error('Error registering retailer:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApproveApplication = async (applicationId: string) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      const res = localDb.approveApplication(applicationId as string);
      if (res) {
        // reload lists
        setPendingApplications(localDb.getRetailerApplications());
        setRetailers(() => {
          try { const users = (localDb.getUsers() as any[]) || []; return users.filter(u => u.role === 'retailer').map(u => ({ ...u } as Retailer)); } catch (e) { return []; }
        });
        // show credentials in a nicer way
        alert(`Application approved. Credentials:\nEmail: ${res.credentials.email}\nPassword: ${res.credentials.password}`);
      }
    } catch (error) {
      console.error('Error approving application:', error);
    }
  };

  const handleRejectApplication = async (applicationId: string, reason?: string) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 600));
      localDb.rejectApplication(applicationId, reason);
      setPendingApplications(localDb.getRetailerApplications());
    } catch (error) {
      console.error('Error rejecting application:', error);
    }
  };

  const filteredRetailers = retailers.filter(retailer =>
    retailer.storeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    retailer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    retailer.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredApplications = pendingApplications.filter(app =>
    app.storeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.applicantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Retailer Management</h1>
            <p className="mt-1 text-sm text-gray-600">
              Manage partner retailers and their applications
            </p>
          </div>
          
          <div className="mt-4 sm:mt-0 flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              onClick={() => setShowQRGenerator(true)}
            >
              <QrCode className="h-4 w-4 mr-2" />
              Generate QR Code
            </Button>
            <Button onClick={() => setShowRegistrationForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Register Retailer
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardBody className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <StoreIcon className="h-6 w-6 text-primary-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Retailers</p>
                <p className="text-2xl font-semibold text-gray-900">{retailers.length}</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Calendar className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Applications</p>
                <p className="text-2xl font-semibold text-gray-900">{pendingApplications.length}</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Verified Retailers</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {retailers.filter(r => r.isVerified).length}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <MapPin className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Coverage Areas</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {new Set(retailers.map(r => r.storeAddress.split(',').slice(-1)[0].trim())).size}
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Search and Filter */}
      <Card className="mb-6">
        <CardBody className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search retailers or applications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                icon={<Search className="h-4 w-4 text-gray-400" />}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Pending Applications Section */}
      {(filterStatus === 'all' || filterStatus === 'pending') && filteredApplications.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Pending Applications</h2>
          <div className="grid gap-6">
            {filteredApplications.map((application) => (
              <Card key={application.id} className="border-yellow-200 bg-yellow-50/30">
                <CardBody className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                            <StoreIcon className="h-6 w-6 text-yellow-600" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {application.storeName}
                          </h3>
                          <p className="text-sm text-gray-600">by {application.applicantName}</p>
                        </div>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Mail className="h-4 w-4 mr-2 text-gray-400" />
                          {application.email}
                        </div>
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2 text-gray-400" />
                          {application.phone}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                          {application.storeAddress}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 ml-4">
                      <Badge variant="warning">Pending</Badge>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setActiveApplication(application)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => handleApproveApplication(application.id)}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleRejectApplication(application.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Active Retailers Section */}
      {(filterStatus === 'all' || filterStatus === 'approved') && (
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Active Retailers</h2>
          <div className="grid gap-6">
            {filteredRetailers.map((retailer) => (
              <Card key={retailer.id}>
                <CardBody className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                            <StoreIcon className="h-6 w-6 text-green-600" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {retailer.storeName}
                          </h3>
                          <p className="text-sm text-gray-600">by {retailer.name}</p>
                        </div>
                      </div>
                      
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Mail className="h-4 w-4 mr-2 text-gray-400" />
                          {retailer.email}
                        </div>
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 mr-2 text-gray-400" />
                          {retailer.phone}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                          {retailer.storeAddress}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 ml-4">
                      <Badge variant={retailer.isVerified ? 'success' : 'warning'}>
                        {retailer.isVerified ? 'Verified' : 'Unverified'}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      {showRegistrationForm && (
        <RetailerRegistrationForm
          onClose={() => setShowRegistrationForm(false)}
          onSubmit={handleRegisterRetailer}
          isSubmitting={isSubmitting}
        />
      )}

      {showQRGenerator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowQRGenerator(false)}
              className="absolute -top-2 -right-2 z-10 h-8 w-8 p-0 bg-white shadow-lg rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
            <QRCodeGenerator />
          </div>
        </div>
      )}

      {/* Application Review Modal */}
      {activeApplication && (
        <ApplicationReviewModal
          application={activeApplication}
          onClose={() => setActiveApplication(null)}
          onApprove={async (id: string) => { await handleApproveApplication(id); }}
          onReject={async (id: string, reason?: string) => { await handleRejectApplication(id, reason); }}
        />
      )}
    </div>
  );
};

export default AdminRetailersPage;