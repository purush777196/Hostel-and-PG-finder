import React, { useState, useEffect, useCallback } from 'react';
import { X, Calendar, BedDouble, CheckCircle2, AlertCircle, Loader2, MapPin } from 'lucide-react';
import { createBooking } from '../../services/bookingService';

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const BookingModal = ({ property, isOpen, onClose, onSuccess }) => {
  const [requestType, setRequestType] = useState('visit');
  const [preferredDate, setPreferredDate] = useState('');
  const [sharingType, setSharingType] = useState(2);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);

  const resetForm = useCallback(() => {
    setRequestType('visit');
    setPreferredDate('');
    setSharingType(2);
    setError('');
    setSuccessData(null);
    setIsSubmitting(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
      return;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose, resetForm]);

  if (!isOpen) return null;

  const propertyId = property?._id || property?.id;
  const propertyName = property?.name || property?.title || 'Selected Property';
  const propertyLocation = [property?.address, property?.city].filter(Boolean).join(', ');
  const todayStr = getTodayDateString();

  const validate = () => {
    if (!propertyId) {
      return 'Property information is missing.';
    }
    if (!['visit', 'booking'].includes(requestType)) {
      return 'Please select a valid request type.';
    }
    if (!preferredDate) {
      return requestType === 'visit'
        ? 'Please select a preferred visit date.'
        : 'Please select a preferred move-in date.';
    }
    const selected = new Date(`${preferredDate}T00:00:00`);
    const today = new Date(`${todayStr}T00:00:00`);
    if (Number.isNaN(selected.getTime()) || selected < today) {
      return 'Preferred date must be today or a future date.';
    }
    if (requestType === 'booking' && ![1, 2, 3].includes(Number(sharingType))) {
      return 'Please select a valid sharing type (1, 2, or 3).';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const payload = {
        propertyId,
        requestType,
        preferredDate: new Date(`${preferredDate}T00:00:00`).toISOString(),
        ...(requestType === 'booking' ? { sharingType: Number(sharingType) } : {}),
      };

      const result = await createBooking(payload);
      setSuccessData(result.data || result);
      onSuccess?.(result.data || result);
    } catch (err) {
      setError(err?.message || 'Failed to submit request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={() => !isSubmitting && onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h2 id="booking-modal-title" className="text-lg font-bold text-slate-900">
              {requestType === 'visit' ? 'Schedule a Visit' : 'Book a Bed'}
            </h2>
            <p className="text-sm font-medium text-indigo-600 mt-0.5">{propertyName}</p>
            {propertyLocation && (
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{propertyLocation}</span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => !isSubmitting && onClose?.()}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {successData ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Request Submitted!</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Your {requestType === 'visit' ? 'visit request' : 'bed reservation'} for{' '}
                  <span className="font-semibold">{propertyName}</span> is now{' '}
                  <span className="font-semibold text-amber-600">pending</span> owner confirmation.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Mode Selector */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Select Request Type
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setRequestType('visit');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-semibold transition-all ${
                      requestType === 'visit'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Schedule Visit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRequestType('booking');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-semibold transition-all ${
                      requestType === 'booking'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <BedDouble className="w-4 h-4" />
                    <span>Book a Bed</span>
                  </button>
                </div>
              </div>

              {/* Date Input */}
              <div>
                <label
                  htmlFor="booking-preferred-date"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  {requestType === 'visit' ? 'Preferred Visit Date' : 'Preferred Move-in Date'}
                </label>
                <input
                  id="booking-preferred-date"
                  type="date"
                  min={todayStr}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              {/* Sharing Type (only for Bed Booking) */}
              {requestType === 'booking' && (
                <div>
                  <label
                    htmlFor="booking-sharing-type"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Sharing Type
                  </label>
                  <select
                    id="booking-sharing-type"
                    value={sharingType}
                    onChange={(e) => setSharingType(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value={1}>1-Sharing (Single Room)</option>
                    <option value={2}>2-Sharing (Double Room)</option>
                    <option value={3}>3-Sharing (Triple Room)</option>
                  </select>
                </div>
              )}

              {/* Error Banner */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition-colors shadow-sm"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isSubmitting
                      ? 'Submitting...'
                      : requestType === 'visit'
                        ? 'Request Visit'
                        : 'Confirm Booking'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
