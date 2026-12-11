import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Filter,
  Shield,
  FileText,
  Star,
  Eye,
  Edit,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle as XCircleIcon,
  Loader2,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
  Mail,
  Phone,
  MapPin,
  Building2,
  Users,
  Award,
  Flag,
  Trash2,
  MoreVertical,
  ExternalLink,
} from 'lucide-react';
import {
  getPropertiesForAdmin,
  verifyProperty,
  getVerificationChecklist,
  getListingCompleteness,
  getPropertyReviews,
  moderateReview,
  getAdminStats,
} from '../../services/pgOperationsApi';

const VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'rejected'];
const REVIEW_STATUSES = ['published', 'hidden', 'flagged'];

export const AdminDashboard = ({ onNavigate, user }) => {
  const [activeTab, setActiveTab] = useState('verification');
  const [loading, setLoading] = useState({});
  const [error, setError] = useState('');

  // Data
  const [properties, setProperties] = useState([]);
  const [filteredProperties, setFilteredProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [verificationChecklist, setVerificationChecklist] = useState(null);
  const [completenessReport, setCompletenessReport] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);

  // Filters
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [completenessFilter, setCompletenessFilter] = useState('all');

  // Modals
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [showCompletenessModal, setShowCompletenessModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewToModerate, setReviewToModerate] = useState(null);

  const adminId = user?.id || 'admin-1';

  const fetchData = useCallback(async () => {
    setLoading({ ...loading, all: true });
    try {
      const [propertiesRes, statsRes] = await Promise.allSettled([
        getPropertiesForAdmin({ status: 'all', page: 1, limit: 100 }),
        getAdminStats(),
      ]);

      if (propertiesRes.status === 'fulfilled') {
        const props = propertiesRes.value.data?.properties || [];
        setProperties(props);
        applyFilters(props);
      }
      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load admin data');
    } finally {
      setLoading({ ...loading, all: false });
    }
  }, [loading]);

  const applyFilters = (props = properties) => {
    let result = props;
    if (verificationFilter !== 'all') {
      result = result.filter(p => p.verificationStatus === verificationFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        (p.ownerId?.name?.toLowerCase().includes(q))
      );
    }
    setFilteredProperties(result);
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    applyFilters();
  }, [verificationFilter, searchQuery, properties]);

  const handleVerifyProperty = async (propertyId, status, notes) => {
    setLoading({ ...loading, verify: true });
    try {
      await verifyProperty(propertyId, { status, adminId, notes });
      fetchData();
      setShowVerificationModal(false);
    } catch (err) {
      setError(err.message || 'Failed to update verification');
    } finally {
      setLoading({ ...loading, verify: false });
    }
  };

  const handleModerateReview = async (reviewId, action, notes) => {
    setLoading({ ...loading, moderate: true });
    try {
      await moderateReview(reviewId, { action, adminId, notes });
      fetchData();
      setShowReviewModal(false);
      setReviewToModerate(null);
    } catch (err) {
      setError(err.message || 'Failed to moderate review');
    } finally {
      setLoading({ ...loading, moderate: false });
    }
  };

  const loadVerificationDetails = async (property) => {
    setSelectedProperty(property);
    setLoading({ ...loading, checklist: true, completeness: true });
    try {
      const [checklistRes, completenessRes] = await Promise.allSettled([
        getVerificationChecklist(property._id),
        getListingCompleteness(property._id),
      ]);
      if (checklistRes.status === 'fulfilled') setVerificationChecklist(checklistRes.value.data);
      if (completenessRes.status === 'fulfilled') setCompletenessReport(completenessRes.value.data);
      setShowVerificationModal(true);
    } catch (err) {
      setError(err.message || 'Failed to load verification details');
    } finally {
      setLoading({ ...loading, checklist: false, completeness: false });
    }
  };

  const loadCompletenessDetails = async (property) => {
    setSelectedProperty(property);
    setLoading({ ...loading, completeness: true });
    try {
      const res = await getListingCompleteness(property._id);
      setCompletenessReport(res.data);
      setShowCompletenessModal(true);
    } catch (err) {
      setError(err.message || 'Failed to load completeness report');
    } finally {
      setLoading({ ...loading, completeness: false });
    }
  };

  const loadReviews = async (property) => {
    setSelectedProperty(property);
    setLoading({ ...loading, reviews: true });
    try {
      const res = await getPropertyReviews(property._id);
      setReviews(res.data?.reviews || []);
      setShowReviewModal(true);
    } catch (err) {
      setError(err.message || 'Failed to load reviews');
    } finally {
      setLoading({ ...loading, reviews: false });
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      unverified: 'bg-slate-50 text-slate-700',
      pending: 'bg-amber-50 text-amber-700',
      verified: 'bg-emerald-50 text-emerald-700',
      rejected: 'bg-rose-50 text-rose-700',
      published: 'bg-emerald-50 text-emerald-700',
      hidden: 'bg-slate-50 text-slate-700',
      flagged: 'bg-rose-50 text-rose-700',
      draft: 'bg-slate-50 text-slate-700',
      basic: 'bg-amber-50 text-amber-700',
      good: 'bg-sky-50 text-sky-700',
      complete: 'bg-emerald-50 text-emerald-700',
    };
    return colors[status] || 'bg-slate-50 text-slate-700';
  };

  const getTierColor = (tier) => {
    const colors = {
      draft: 'bg-slate-50 text-slate-700',
      basic: 'bg-amber-50 text-amber-700',
      good: 'bg-sky-50 text-sky-700',
      complete: 'bg-emerald-50 text-emerald-700',
    };
    return colors[tier] || 'bg-slate-50 text-slate-700';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Verification & Moderation</h1>
          <p className="text-sm text-slate-500 mt-1">Property verification queue, listing completeness audit, review moderation</p>
        </div>
        <button
          onClick={() => fetchData()}
          disabled={loading.all}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-50"
        >
          <Loader2 className={`w-4 h-4 ${loading.all ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats Overview */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Total Properties</p>
                <p className="text-3xl font-bold text-slate-900">{stats.totalProperties || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Verified</p>
                <p className="text-3xl font-bold text-emerald-600">{stats.verifiedProperties || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Shield className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Pending Verification</p>
                <p className="text-3xl font-bold text-amber-600">{stats.pendingVerification || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Flagged Reviews</p>
                <p className="text-3xl font-bold text-rose-600">{stats.flaggedReviews || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center">
                <Flag className="w-6 h-6 text-rose-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-xs font-semibold underline">Dismiss</button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
        {[
          { id: 'verification', label: 'Verification Queue', icon: Shield },
          { id: 'completeness', label: 'Completeness Audit', icon: FileText },
          { id: 'reviews', label: 'Review Moderation', icon: Star },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Verification Queue Tab */}
      {activeTab === 'verification' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search properties..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <select
              value={verificationFilter}
              onChange={(e) => setVerificationFilter(e.target.value)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-sm bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="unverified">Unverified</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Properties Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {filteredProperties.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No properties found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-slate-500 border-b border-slate-200">
                      <th className="p-4">Property</th>
                      <th className="p-4">Owner</th>
                      <th className="p-4">Location</th>
                      <th className="p-4">Verification</th>
                      <th className="p-4">Completeness</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProperties.map((property) => (
                      <tr key={property._id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-4">
                          <div>
                            <p className="font-semibold text-slate-900">{property.name}</p>
                            <p className="text-xs text-slate-500">{property.type?.toUpperCase()}</p>
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="text-slate-700">{property.ownerId?.name || 'Unknown'}</p>
                          <p className="text-xs text-slate-500">{property.ownerId?.email || ''}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-slate-700">{property.city}, {property.state}</p>
                          <p className="text-xs text-slate-500">{property.pincode}</p>
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${getStatusColor(property.verificationStatus)}`}>
                            {property.verificationStatus}
                          </span>
                          {property.verificationStatus === 'pending' && (
                            <p className="text-xs text-amber-600 mt-1">Awaiting review</p>
                          )}
                        </td>
                        <td className="p-4">
                          {completenessReport?.propertyId === property._id ? (
                            <>
                              <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${getTierColor(completenessReport.tier)}`}>
                                {completenessReport.tier} ({completenessReport.score}%)
                              </span>
                            </>
                          ) : (
                            <button
                              onClick={() => loadCompletenessDetails(property)}
                              disabled={loading.completeness}
                              className="text-xs text-indigo-600 hover:text-indigo-700 underline"
                            >
                              View Score
                            </button>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => loadVerificationDetails(property)}
                              disabled={loading.checklist}
                              className="px-3 py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 border border-indigo-200 rounded-lg"
                            >
                              Verify
                            </button>
                            <button
                              onClick={() => loadCompletenessDetails(property)}
                              disabled={loading.completeness}
                              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-700 border border-slate-200 rounded-lg"
                            >
                              Audit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Completeness Audit Tab */}
      {activeTab === 'completeness' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search properties..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <select
              value={completenessFilter}
              onChange={(e) => setCompletenessFilter(e.target.value)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-sm bg-white"
            >
              <option value="all">All Tiers</option>
              <option value="draft">Draft (0-39%)</option>
              <option value="basic">Basic (40-69%)</option>
              <option value="good">Good (70-89%)</option>
              <option value="complete">Complete (90-100%)</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {properties.length === 0 ? (
              <div className="p-12 text-center text-slate-500">No properties found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-slate-500 border-b border-slate-200">
                      <th className="p-4">Property</th>
                      <th className="p-4">Score</th>
                      <th className="p-4">Tier</th>
                      <th className="p-4">Missing Sections</th>
                      <th className="p-4">Breakdown</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {properties.map((property) => {
                      const report = completenessReport?.propertyId === property._id ? completenessReport : null;
                      const score = report?.score || 0;
                      const tier = report?.tier || 'draft';
                      const missing = report?.missingSections?.length || 'Unknown';
                      const shouldShow = completenessFilter === 'all' || tier === completenessFilter;
                      if (!shouldShow) return null;

                      return (
                        <tr key={property._id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-4">
                            <p className="font-semibold text-slate-900">{property.name}</p>
                            <p className="text-xs text-slate-500">{property.city}</p>
                          </td>
                          <td className="p-4">
                            <div className="w-24 h-4 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  score >= 90 ? 'bg-emerald-500' :
                                  score >= 70 ? 'bg-sky-500' :
                                  score >= 40 ? 'bg-amber-500' :
                                  'bg-slate-400'
                                }`}
                                style={{ width: `${score}%` }}
                              ></div>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">{score}%</p>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${getTierColor(tier)}`}>
                              {tier}
                            </span>
                          </td>
                          <td className="p-4">
                            {report?.missingSections?.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {report.missingSections.map((section) => (
                                  <span key={section} className="px-2 py-0.5 text-xs bg-rose-50 text-rose-700 rounded-full">
                                    {section}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-emerald-600">All complete</span>
                            )}
                          </td>
                          <td className="p-4">
                            {report?.breakdown && (
                              <div className="flex flex-wrap gap-1">
                                {Object.entries(report.breakdown).map(([section, points]) => (
                                  <span key={section} className={`px-2 py-0.5 text-xs rounded-full ${
                                    points > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                                  }`}>
                                    {section}: {points}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => loadCompletenessDetails(property)}
                              disabled={loading.completeness}
                              className="px-3 py-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 border border-indigo-200 rounded-lg"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Review Moderation Tab */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search reviews..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <select
              value={verificationFilter}
              onChange={(e) => setVerificationFilter(e.target.value)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-sm bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="hidden">Hidden</option>
              <option value="flagged">Flagged</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {reviews.length === 0 && !loading.reviews ? (
              <div className="p-12 text-center text-slate-500">
                Select a property to view reviews, or no reviews found for current filter.
              </div>
            ) : (
              <div className="space-y-0">
                {reviews.map((review) => (
                  <div key={review._id} className="p-4 border-b border-slate-100 hover:bg-slate-50">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{review.userId?.name || 'Anonymous'}</span>
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(review.moderationStatus)}`}>
                            {review.moderationStatus}
                          </span>
                          <span className="px-2 py-0.5 text-xs font-semibold bg-amber-50 text-amber-700 rounded-full">
                            {review.rating}/5
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">{review.comment}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          {new Date(review.createdAt).toLocaleDateString()} • Categories: {Object.entries(review.ratings || {}).map(([k, v]) => `${k}: ${v}`).join(', ')}
                        </p>
                        {review.flaggedReason && (
                          <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                            <Flag className="w-3 h-3" /> Flagged: {review.flaggedReason}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {review.moderationStatus !== 'hidden' && (
                          <button
                            onClick={() => {
                              setReviewToModerate(review);
                              setShowReviewModal(true);
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 border border-rose-200 rounded-lg"
                          >
                            Hide
                          </button>
                        )}
                        {review.moderationStatus === 'hidden' && (
                          <button
                            onClick={() => handleModerateReview(review._id, 'publish')}
                            className="px-3 py-1.5 text-xs font-medium text-emerald-600 hover:text-emerald-700 border border-emerald-200 rounded-lg"
                          >
                            Publish
                          </button>
                        )}
                        {review.moderationStatus === 'flagged' && (
                          <>
                            <button
                              onClick={() => handleModerateReview(review._id, 'publish')}
                              className="px-3 py-1.5 text-xs font-medium text-emerald-600 hover:text-emerald-700 border border-emerald-200 rounded-lg"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleModerateReview(review._id, 'hide')}
                              className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 border border-rose-200 rounded-lg"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Verification Modal */}
      {showVerificationModal && selectedProperty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold">Verify Property: {selectedProperty.name}</h3>
              <button onClick={() => { setShowVerificationModal(false); setSelectedProperty(null); setVerificationChecklist(null); }} className="text-slate-500 hover:text-slate-700">
                <XCircleIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Verification Checklist */}
            {verificationChecklist && (
              <div className="mb-6 p-4 bg-slate-50 rounded-xl">
                <h4 className="font-semibold text-slate-900 mb-3">Document Checklist</h4>
                <div className="space-y-2">
                  {verificationChecklist.submittedTypes.map((type) => (
                    <div key={type} className="flex items-center justify-between p-2 bg-white rounded-lg">
                      <span className="text-sm font-medium capitalize">{type.replace('_', ' ')}</span>
                      <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-full">Submitted</span>
                    </div>
                  ))}
                  {verificationChecklist.missingTypes.map((type) => (
                    <div key={type} className="flex items-center justify-between p-2 bg-white rounded-lg">
                      <span className="text-sm font-medium capitalize">{type.replace('_', ' ')}</span>
                      <span className="px-2 py-0.5 text-xs font-semibold bg-rose-50 text-rose-700 rounded-full">Missing</span>
                    </div>
                  ))}
                  {verificationChecklist.approvedTypes.map((type) => (
                    <div key={type} className="flex items-center justify-between p-2 bg-white rounded-lg">
                      <span className="text-sm font-medium capitalize">{type.replace('_', ' ')}</span>
                      <span className="px-2 py-0.5 text-xs font-semibold bg-sky-50 text-sky-700 rounded-full">Approved</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className={`p-2 rounded-lg ${verificationChecklist.isComplete ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    Complete: {verificationChecklist.isComplete ? 'Yes' : 'No'}
                  </div>
                  <div className={`p-2 rounded-lg ${verificationChecklist.isFullyVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    Fully Verified: {verificationChecklist.isFullyVerified ? 'Yes' : 'No'}
                  </div>
                </div>
              </div>
            )}

            {/* Completeness Summary */}
            {completenessReport && completenessReport.propertyId === selectedProperty._id && (
              <div className="mb-6 p-4 bg-slate-50 rounded-xl">
                <h4 className="font-semibold text-slate-900 mb-3">Listing Completeness</h4>
                <div className="flex items-center justify-between">
                  <div>
                    <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getTierColor(completenessReport.tier)}`}>
                      {completenessReport.tier} ({completenessReport.score}%)
                    </span>
                  </div>
                  <div className="w-32 h-4 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        completenessReport.score >= 90 ? 'bg-emerald-500' :
                        completenessReport.score >= 70 ? 'bg-sky-500' :
                        completenessReport.score >= 40 ? 'bg-amber-500' :
                        'bg-slate-400'
                      }`}
                      style={{ width: `${completenessReport.score}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            )}

            {/* Verification Action */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <h4 className="font-semibold text-slate-900 mb-3">Update Verification Status</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                {VERIFICATION_STATUSES.map((status) => (
                  <button
                    key={status}
                    onClick={() => handleVerifyProperty(selectedProperty._id, status, '')}
                    disabled={loading.verify}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                      selectedProperty.verificationStatus === status
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
              <textarea
                placeholder="Admin notes (optional)..."
                className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm"
                rows={2}
              />
            </div>
          </div>
        </div>
      )}

      {/* Completeness Modal */}
      {showCompletenessModal && selectedProperty && completenessReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold">Completeness Report: {selectedProperty.name}</h3>
              <button onClick={() => { setShowCompletenessModal(false); setSelectedProperty(null); setCompletenessReport(null); }} className="text-slate-500 hover:text-slate-700">
                <XCircleIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-6 p-4 bg-slate-50 rounded-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className={`px-3 py-1 text-sm font-semibold rounded-full ${getTierColor(completenessReport.tier)}`}>
                    {completenessReport.tier} ({completenessReport.score}%)
                  </span>
                </div>
                <div className="w-48 h-6 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      completenessReport.score >= 90 ? 'bg-emerald-500' :
                      completenessReport.score >= 70 ? 'bg-sky-500' :
                      completenessReport.score >= 40 ? 'bg-amber-500' :
                      'bg-slate-400'
                    }`}
                    style={{ width: `${completenessReport.score}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="font-semibold text-slate-900 mb-3">Section Breakdown</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {completenessReport.breakdown && Object.entries(completenessReport.breakdown).map(([section, points]) => (
                  <div key={section} className={`p-4 rounded-xl ${points > 0 ? 'bg-emerald-50 border border-emerald-200' : 'bg-rose-50 border border-rose-200'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-medium capitalize">{section.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="text-2xl font-bold">{points}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{points > 0 ? 'Complete' : 'Missing'}</p>
                  </div>
                ))}
              </div>
            </div>

            {completenessReport.missingSections?.length > 0 && (
              <div className="p-4 bg-rose-50 rounded-xl border border-rose-200">
                <h4 className="font-semibold text-rose-800 mb-2">Missing Sections</h4>
                <ul className="text-sm text-rose-700 space-y-1">
                  {completenessReport.missingSections.map((section) => (
                    <li key={section} className="flex items-center gap-2">
                      <XCircleIcon className="w-4 h-4" />
                      {section.replace(/([A-Z])/g, ' $1')}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Review Moderation Modal */}
      {showReviewModal && reviewToModerate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-lg font-bold mb-4">Moderate Review</h3>
            <div className="mb-4 p-4 bg-slate-50 rounded-xl">
              <p className="font-semibold text-slate-900">{reviewToModerate.userId?.name || 'Anonymous'}</p>
              <p className="text-sm text-slate-600 mt-1">{reviewToModerate.comment}</p>
              <p className="text-xs text-slate-500 mt-1">Rating: {reviewToModerate.rating}/5</p>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => handleModerateReview(reviewToModerate._id, 'publish')}
                disabled={loading.moderate}
                className="w-full px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-50"
              >
                Publish
              </button>
              <button
                onClick={() => handleModerateReview(reviewToModerate._id, 'hide')}
                disabled={loading.moderate}
                className="w-full px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg disabled:opacity-50"
              >
                Hide
              </button>
              <button
                onClick={() => handleModerateReview(reviewToModerate._id, 'flag')}
                disabled={loading.moderate}
                className="w-full px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg disabled:opacity-50"
              >
                Flag for Review
              </button>
            </div>
            <div className="mt-4">
              <label className="block text-sm text-slate-600 mb-1">Admin Notes</label>
              <textarea
                placeholder="Reason for action..."
                className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm"
                rows={2}
              />
            </div>
            <button
              onClick={() => { setShowReviewModal(false); setReviewToModerate(null); }}
              className="mt-4 w-full px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-700 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;