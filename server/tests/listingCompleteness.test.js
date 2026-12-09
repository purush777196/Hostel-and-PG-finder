import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPLETENESS_WEIGHTS,
  calculateListingCompleteness,
} from '../src/utils/listingCompleteness.js';

describe('listingCompleteness Utility', () => {
  test('returns score 0, draft tier, and all missingSections for empty, null, or undefined inputs', () => {
    const expectedEmpty = {
      score: 0,
      tier: 'draft',
      breakdown: {
        basicInfo: 0,
        rooms: 0,
        photos: 0,
        amenities: 0,
        foodMenu: 0,
        landmarks: 0,
        verification: 0,
      },
      missingSections: Object.keys(COMPLETENESS_WEIGHTS),
    };

    assert.deepEqual(calculateListingCompleteness({}), expectedEmpty);
    assert.deepEqual(calculateListingCompleteness(null), expectedEmpty);
    assert.deepEqual(calculateListingCompleteness(undefined), expectedEmpty);
  });

  test('awards partial credit thresholds for photos, amenities, and verification', () => {
    const partial = calculateListingCompleteness({
      images: ['1.jpg', '2.jpg'],
      amenities: ['wifi', 'laundry'],
      verificationStatus: 'pending',
    });

    assert.equal(partial.breakdown.photos, 8);
    assert.equal(partial.breakdown.amenities, 5);
    assert.equal(partial.breakdown.verification, 5);
    assert.equal(partial.score, 18);
    assert.equal(partial.tier, 'draft');

    const docsOnlyPartial = calculateListingCompleteness({
      photos: ['one.jpg'],
      amenities: ['wifi', 'ac', 'cctv'],
      verificationDocs: [{ type: 'id_proof' }],
    });

    assert.equal(docsOnlyPartial.breakdown.photos, 8);
    assert.equal(docsOnlyPartial.breakdown.amenities, 10);
    assert.equal(docsOnlyPartial.breakdown.verification, 5);

    const fullCredit = calculateListingCompleteness({
      images: ['1.jpg', '2.jpg', '3.jpg'],
      amenities: ['wifi', 'ac', 'cctv'],
      verificationStatus: 'verified',
    });

    assert.equal(fullCredit.breakdown.photos, 15);
    assert.equal(fullCredit.breakdown.amenities, 10);
    assert.equal(fullCredit.breakdown.verification, 10);
  });

  test('enforces basicInfo, foodMenu, and landmarks validation boundaries', () => {
    const shortName = calculateListingCompleteness({
      name: 'PG',
      description: 'Quiet and clean hostel near university campus.',
      location: { city: 'Bengaluru' },
    });
    assert.equal(shortName.breakdown.basicInfo, 0);

    const shortDesc = calculateListingCompleteness({
      name: 'Sunrise PG',
      description: 'Too short desc',
      location: { city: 'Bengaluru' },
    });
    assert.equal(shortDesc.breakdown.basicInfo, 0);

    const missingCity = calculateListingCompleteness({
      name: 'Sunrise PG',
      description: 'Quiet and clean hostel near university campus.',
      location: { city: '   ' },
    });
    assert.equal(missingCity.breakdown.basicInfo, 0);

    const emptyMenu = calculateListingCompleteness({
      weeklyMenu: { monday: { breakfast: [], lunch: '   ' } },
    });
    assert.equal(emptyMenu.breakdown.foodMenu, 0);

    const configuredMenu = calculateListingCompleteness({
      foodMenu: { monday: { breakfast: ['Idli'], lunch: '' } },
      landmarks: [{ name: 'Metro Station' }],
    });
    assert.equal(configuredMenu.breakdown.foodMenu, 10);
    assert.equal(configuredMenu.breakdown.landmarks, 10);
  });

  test('computes complete (100), good (70-89), and basic (40-69) tiers accurately', () => {
    const baseBasicInfo = {
      name: 'Sunrise Scholar PG',
      description: 'Spacious rooms with Wi-Fi and home-style meals.',
      location: { city: 'Hyderabad' },
    };

    const basicRes = calculateListingCompleteness({
      ...baseBasicInfo,
      rooms: [{ sharingType: '2-sharing', monthlyRent: 9000, totalBeds: 6, availableBeds: 2 }],
    });
    assert.equal(basicRes.score, 45);
    assert.equal(basicRes.tier, 'basic');

    const goodRes = calculateListingCompleteness({
      ...baseBasicInfo,
      rooms: [{ sharingType: '2-sharing', monthlyRent: 9000, totalBeds: 6, availableBeds: 2 }],
      images: ['1.jpg', '2.jpg', '3.jpg'],
      amenities: ['wifi', 'ac', 'cctv'],
    });
    assert.equal(goodRes.score, 70);
    assert.equal(goodRes.tier, 'good');

    const completeRes = calculateListingCompleteness({
      ...baseBasicInfo,
      rooms: [{ sharingType: '2-sharing', monthlyRent: 9000, totalBeds: 6, availableBeds: 2 }],
      images: ['1.jpg', '2.jpg', '3.jpg'],
      amenities: ['wifi', 'ac', 'cctv'],
      weeklyMenu: { monday: { dinner: 'Chapati, Dal' } },
      nearbyLandmarks: [{ name: 'HITEC Metro', distanceKm: 0.6 }],
      verificationStatus: 'verified',
    });
    assert.equal(completeRes.score, 100);
    assert.equal(completeRes.tier, 'complete');
    assert.deepEqual(completeRes.missingSections, []);
  });
});
