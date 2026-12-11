import { Router } from 'express';
import Property from '../models/Property.js';
import Lease from '../models/Lease.js';
import MaintenanceTicket from '../models/MaintenanceTicket.js';
import SosAlert from '../models/SosAlert.js';
import { evaluateVerificationChecklist, normalizeVerificationStatus } from '../utils/verificationHelper.js';
import { calculateListingCompleteness } from '../utils/listingCompleteness.js';
import { summarizePropertyRatings } from '../utils/ratingHelper.js';

const router = Router();

// ==================== PROPERTY VERIFICATION ====================
router.get('/properties/pending', async (req, res) => {
  try {
    const { status = 'pending', page = 1, limit = 20 } = req.query;
    const query = { verificationStatus: status };
    if (status === 'all') delete query.verificationStatus;

    const skip = (Number(page) - 1) * Number(limit);
    const [properties, total] = await Promise.all([
      Property.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).populate('ownerId', 'name email'),
      Property.countDocuments(query),
    ]);

    res.json({ success: true, data: properties, pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/properties/:id/verify', async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid verification status' });
    }

    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ error: 'Property not found' });

    property.verificationStatus = status;
    if (status === 'rejected' && rejectionReason) {
      property.verificationNotes = rejectionReason;
    }
    property.isApproved = status === 'verified';
    await property.save();

    res.json({ success: true, data: property });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== LISTING COMPLETENESS AUDIT ====================
router.get('/listings/completeness', async (req, res) => {
  try {
    const { page = 1, limit = 50, minScore, maxScore } = req.query;
    const query = {};
    if (minScore !== undefined || maxScore !== undefined) {
      // We'll filter after calculating scores since score is computed
    }

    const properties = await Property.find(query).lean();
    const results = properties.map(prop => {
      const completeness = calculateListingCompleteness(prop);
      return {
        propertyId: prop._id,
        name: prop.name,
        city: prop.location?.city,
        ownerId: prop.ownerId,
        completenessScore: completeness.score,
        tier: completeness.tier,
        missingSections: completeness.missingSections,
        breakdown: completeness.breakdown,
      };
    });

    let filtered = results;
    if (minScore !== undefined) filtered = filtered.filter(r => r.completenessScore >= Number(minScore));
    if (maxScore !== undefined) filtered = filtered.filter(r => r.completenessScore <= Number(maxScore));
    filtered.sort((a, b) => a.completenessScore - b.completenessScore);

    const start = (Number(page) - 1) * Number(limit);
    const paginated = filtered.slice(start, start + Number(limit));

    res.json({
      success: true,
      data: paginated,
      pagination: { page: Number(page), limit: Number(limit), total: filtered.length, pages: Math.ceil(filtered.length / Number(limit)) },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== REVIEW & RATING MODERATION ====================
router.get('/reviews', async (req, res) => {
  try {
    const { propertyId, flagged, page = 1, limit = 20 } = req.query;
    const query = {};
    if (propertyId) query._id = propertyId;
    if (flagged === 'true') query['reviews.isFlagged'] = true;

    const properties = await Property.find(query).select('_id name reviews').lean();
    let allReviews = [];
    for (const prop of properties) {
      if (prop.reviews && prop.reviews.length > 0) {
        for (const review of prop.reviews) {
          allReviews.push({
            reviewId: review._id,
            propertyId: prop._id,
            propertyName: prop.name,
            tenantId: review.tenantId,
            rating: review.rating,
            ratings: review.ratings,
            comment: review.comment,
            isFlagged: review.isFlagged,
            flaggedReason: review.flaggedReason,
            createdAt: review.createdAt,
          });
        }
      }
    }

    if (flagged === 'true') {
      allReviews = allReviews.filter(r => r.isFlagged);
    }

    allReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const start = (Number(page) - 1) * Number(limit);
    const paginated = allReviews.slice(start, start + Number(limit));

    res.json({ success: true, data: paginated, pagination: { page: Number(page), limit: Number(limit), total: allReviews.length, pages: Math.ceil(allReviews.length / Number(limit)) } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/reviews/:id/moderate', async (req, res) => {
  try {
    const { action, resolutionNotes } = req.body;
    if (!['approve', 'hide', 'resolve_dispute'].includes(action)) {
      return res.status(400).json({ error: 'Invalid moderation action' });
    }

    const property = await Property.findOne({ 'reviews._id': req.params.id });
    if (!property) return res.status(404).json({ error: 'Review not found' });

    const review = property.reviews.id(req.params.id);
    if (!review) return res.status(404).json({ error: 'Review not found' });

    if (action === 'hide') {
      review.isHidden = true;
      review.moderationNotes = resolutionNotes;
    } else if (action === 'approve') {
      review.isFlagged = false;
      review.flaggedReason = '';
    } else if (action === 'resolve_dispute') {
      review.isFlagged = false;
      review.disputeResolved = true;
      review.moderationNotes = resolutionNotes;
    }

    await property.save();
    res.json({ success: true, data: review });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==================== VERIFICATION CHECKLIST ====================
router.get('/properties/:id/verification-checklist', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).lean();
    if (!property) return res.status(404).json({ error: 'Property not found' });

    const checklist = evaluateVerificationChecklist(property);
    res.json({ success: true, data: checklist });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== ADMIN STATS ====================
router.get('/stats', async (req, res) => {
  try {
    const [totalProperties, pendingProperties, verifiedProperties, rejectedProperties, totalLeases, activeLeases, totalMaintenanceTickets, openMaintenanceTickets, totalSosAlerts, openSosAlerts] = await Promise.all([
      Property.countDocuments(),
      Property.countDocuments({ verificationStatus: 'pending' }),
      Property.countDocuments({ verificationStatus: 'verified' }),
      Property.countDocuments({ verificationStatus: 'rejected' }),
      Lease.countDocuments(),
      Lease.countDocuments({ status: 'active' }),
      MaintenanceTicket.countDocuments(),
      MaintenanceTicket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      SosAlert.countDocuments(),
      SosAlert.countDocuments({ status: { $in: ['open', 'acknowledged'] } }),
    ]);

    res.json({
      success: true,
      data: {
        properties: {
          total: totalProperties,
          pending: pendingProperties,
          verified: verifiedProperties,
          rejected: rejectedProperties,
        },
        leases: {
          total: totalLeases,
          active: activeLeases,
        },
        maintenance: {
          total: totalMaintenanceTickets,
          open: openMaintenanceTickets,
        },
        sos: {
          total: totalSosAlerts,
          open: openSosAlerts,
        },
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;