import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  SLEEP_SCHEDULES,
  STUDY_HABITS,
  SMOKING_HABITS,
  DIET_PREFERENCES,
  normalizeStudentProfile,
  calculateRoommateCompatibility,
} from '../src/utils/roommateMatcher.js';

describe('roommateMatcher Utility', () => {
  test('exports expected roommate preference constant arrays', () => {
    assert.deepEqual(SLEEP_SCHEDULES, ['early_bird', 'flexible', 'night_owl']);
    assert.deepEqual(STUDY_HABITS, ['quiet', 'moderate', 'collaborative']);
    assert.deepEqual(SMOKING_HABITS, ['non_smoker', 'outside_only', 'smoker']);
    assert.deepEqual(DIET_PREFERENCES, ['veg', 'eggetarian', 'non_veg']);
  });

  test('normalizeStudentProfile returns safe defaults for null, undefined, empty object, and invalid values', () => {
    const expectedDefaults = {
      sleepSchedule: 'flexible',
      studyHabits: 'moderate',
      cleanlinessLevel: 3,
      smokingHabit: 'non_smoker',
      dietPreference: 'non_veg',
    };

    assert.deepEqual(normalizeStudentProfile(null), expectedDefaults);
    assert.deepEqual(normalizeStudentProfile(undefined), expectedDefaults);
    assert.deepEqual(normalizeStudentProfile({}), expectedDefaults);
    assert.deepEqual(
      normalizeStudentProfile({
        sleepSchedule: 'whenever',
        studyHabits: 'loud',
        cleanlinessLevel: 'very_clean',
        smokingHabit: 'vape',
        dietPreference: 'vegan',
      }),
      expectedDefaults
    );
    assert.deepEqual(
      normalizeStudentProfile({
        cleanlinessLevel: Number.NaN,
      }),
      expectedDefaults
    );
  });

  test('normalizeStudentProfile trims/lowercases valid strings and clamps rounded cleanlinessLevel to [1, 5]', () => {
    assert.deepEqual(
      normalizeStudentProfile({
        sleepSchedule: ' EARLY_BIRD ',
        studyHabits: 'Quiet',
        cleanlinessLevel: 4.4,
        smokingHabit: 'Outside_Only',
        dietPreference: ' VEG ',
      }),
      {
        sleepSchedule: 'early_bird',
        studyHabits: 'quiet',
        cleanlinessLevel: 4,
        smokingHabit: 'outside_only',
        dietPreference: 'veg',
      }
    );

    assert.equal(normalizeStudentProfile({ cleanlinessLevel: 0 }).cleanlinessLevel, 1);
    assert.equal(normalizeStudentProfile({ cleanlinessLevel: 7.4 }).cleanlinessLevel, 5);
  });

  test('calculateRoommateCompatibility returns 100, excellent tier, and no dealbreakers for matching profiles', () => {
    const profile = {
      sleepSchedule: ' EARLY_BIRD ',
      studyHabits: 'quiet',
      cleanlinessLevel: 4,
      smokingHabit: 'non_smoker',
      dietPreference: 'veg',
    };

    const result = calculateRoommateCompatibility(profile, { ...profile });

    assert.equal(result.score, 100);
    assert.equal(result.matchTier, 'excellent');
    assert.deepEqual(result.breakdown, {
      sleepScore: 20,
      studyScore: 20,
      cleanlinessScore: 20,
      smokingScore: 20,
      dietScore: 20,
    });
    assert.deepEqual(result.dealbreakers, []);
  });

  test('calculateRoommateCompatibility computes intermediate dimension scores and classifies good and moderate tiers', () => {
    const goodMatch = calculateRoommateCompatibility(
      {
        sleepSchedule: 'early_bird',
        studyHabits: 'quiet',
        cleanlinessLevel: 4,
        smokingHabit: 'non_smoker',
        dietPreference: 'veg',
      },
      {
        sleepSchedule: 'flexible',
        studyHabits: 'moderate',
        cleanlinessLevel: 3,
        smokingHabit: 'non_smoker',
        dietPreference: 'eggetarian',
      }
    );

    assert.deepEqual(goodMatch.breakdown, {
      sleepScore: 14,
      studyScore: 14,
      cleanlinessScore: 15,
      smokingScore: 20,
      dietScore: 14,
    });
    assert.equal(goodMatch.score, 77);
    assert.equal(goodMatch.matchTier, 'good');
    assert.deepEqual(goodMatch.dealbreakers, []);

    const moderateNonSmokerVsOutside = calculateRoommateCompatibility(
      {
        sleepSchedule: 'early_bird',
        studyHabits: 'quiet',
        cleanlinessLevel: 4,
        smokingHabit: 'non_smoker',
        dietPreference: 'veg',
      },
      {
        sleepSchedule: 'flexible',
        studyHabits: 'moderate',
        cleanlinessLevel: 3,
        smokingHabit: 'outside_only',
        dietPreference: 'eggetarian',
      }
    );

    assert.equal(moderateNonSmokerVsOutside.breakdown.smokingScore, 10);
    assert.equal(moderateNonSmokerVsOutside.score, 67);
    assert.equal(moderateNonSmokerVsOutside.matchTier, 'moderate');
    assert.deepEqual(moderateNonSmokerVsOutside.dealbreakers, []);

    const moderateOutsideVsSmoker = calculateRoommateCompatibility(
      {
        sleepSchedule: 'early_bird',
        studyHabits: 'quiet',
        cleanlinessLevel: 5,
        smokingHabit: 'outside_only',
        dietPreference: 'veg',
      },
      {
        sleepSchedule: 'flexible',
        studyHabits: 'moderate',
        cleanlinessLevel: 3,
        smokingHabit: 'smoker',
        dietPreference: 'eggetarian',
      }
    );

    assert.deepEqual(moderateOutsideVsSmoker.breakdown, {
      sleepScore: 14,
      studyScore: 14,
      cleanlinessScore: 10,
      smokingScore: 12,
      dietScore: 14,
    });
    assert.equal(moderateOutsideVsSmoker.score, 64);
    assert.equal(moderateOutsideVsSmoker.matchTier, 'moderate');
    assert.deepEqual(moderateOutsideVsSmoker.dealbreakers, []);
  });

  test('calculateRoommateCompatibility flags all dealbreakers and classifies low tier for incompatible habits', () => {
    const result = calculateRoommateCompatibility(
      {
        sleepSchedule: 'early_bird',
        studyHabits: 'quiet',
        cleanlinessLevel: 5,
        smokingHabit: 'non_smoker',
        dietPreference: 'veg',
      },
      {
        sleepSchedule: 'night_owl',
        studyHabits: 'collaborative',
        cleanlinessLevel: 1,
        smokingHabit: 'smoker',
        dietPreference: 'non_veg',
      }
    );

    assert.deepEqual(result.breakdown, {
      sleepScore: 4,
      studyScore: 6,
      cleanlinessScore: 0,
      smokingScore: 0,
      dietScore: 8,
    });
    assert.equal(result.score, 18);
    assert.equal(result.matchTier, 'low');
    assert.deepEqual(result.dealbreakers, [
      'smoking_mismatch',
      'cleanliness_gap',
      'sleep_schedule_clash',
    ]);
  });
});
