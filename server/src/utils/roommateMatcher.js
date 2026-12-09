export const SLEEP_SCHEDULES = ['early_bird', 'flexible', 'night_owl'];
export const STUDY_HABITS = ['quiet', 'moderate', 'collaborative'];
export const SMOKING_HABITS = ['non_smoker', 'outside_only', 'smoker'];
export const DIET_PREFERENCES = ['veg', 'eggetarian', 'non_veg'];

function normalizePreference(value, allowedValues, defaultValue) {
  if (typeof value !== 'string') {
    return defaultValue;
  }
  const normalized = value.trim().toLowerCase();
  return allowedValues.includes(normalized) ? normalized : defaultValue;
}

function normalizeCleanlinessLevel(value) {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    typeof value === 'object' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    return 3;
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 3;
  }

  return Math.min(5, Math.max(1, Math.round(numeric)));
}

function computeBufferedPreferenceScore(valA, valB, flexibleValue, mismatchScore) {
  if (valA === valB) {
    return 20;
  }
  if (valA === flexibleValue || valB === flexibleValue) {
    return 14;
  }
  return mismatchScore;
}

function computeSmokingScore(habitA, habitB) {
  if (habitA === habitB) {
    return 20;
  }
  const pair = [habitA, habitB].sort().join(':');
  if (pair === 'non_smoker:outside_only') {
    return 10;
  }
  if (pair === 'outside_only:smoker') {
    return 12;
  }
  return 0;
}

function getMatchTier(score) {
  if (score >= 85) {
    return 'excellent';
  }
  if (score >= 70) {
    return 'good';
  }
  if (score >= 50) {
    return 'moderate';
  }
  return 'low';
}

function hasOppositePair(valA, valB, first, second) {
  return (valA === first && valB === second) || (valA === second && valB === first);
}

/**
 * Normalize a student's lifestyle preferences into canonical roommate profile fields.
 */
export function normalizeStudentProfile(profile = {}) {
  const safeProfile =
    profile && typeof profile === 'object' && !Array.isArray(profile) ? profile : {};

  return {
    sleepSchedule: normalizePreference(
      safeProfile.sleepSchedule,
      SLEEP_SCHEDULES,
      'flexible'
    ),
    studyHabits: normalizePreference(safeProfile.studyHabits, STUDY_HABITS, 'moderate'),
    cleanlinessLevel: normalizeCleanlinessLevel(safeProfile.cleanlinessLevel),
    smokingHabit: normalizePreference(
      safeProfile.smokingHabit,
      SMOKING_HABITS,
      'non_smoker'
    ),
    dietPreference: normalizePreference(
      safeProfile.dietPreference,
      DIET_PREFERENCES,
      'non_veg'
    ),
  };
}

/**
 * Calculate 0-100 roommate compatibility score, dimension breakdown, tier, and dealbreakers.
 */
export function calculateRoommateCompatibility(studentA = {}, studentB = {}) {
  const a = normalizeStudentProfile(studentA);
  const b = normalizeStudentProfile(studentB);

  const sleepScore = computeBufferedPreferenceScore(
    a.sleepSchedule,
    b.sleepSchedule,
    'flexible',
    4
  );
  const studyScore = computeBufferedPreferenceScore(
    a.studyHabits,
    b.studyHabits,
    'moderate',
    6
  );
  const cleanlinessGap = Math.abs(a.cleanlinessLevel - b.cleanlinessLevel);
  const cleanlinessScore = Math.max(0, 20 - cleanlinessGap * 5);
  const smokingScore = computeSmokingScore(a.smokingHabit, b.smokingHabit);
  const dietScore = computeBufferedPreferenceScore(
    a.dietPreference,
    b.dietPreference,
    'eggetarian',
    8
  );

  const score = sleepScore + studyScore + cleanlinessScore + smokingScore + dietScore;
  const matchTier = getMatchTier(score);

  const dealbreakers = [];
  if (hasOppositePair(a.smokingHabit, b.smokingHabit, 'non_smoker', 'smoker')) {
    dealbreakers.push('smoking_mismatch');
  }
  if (cleanlinessGap >= 3) {
    dealbreakers.push('cleanliness_gap');
  }
  if (hasOppositePair(a.sleepSchedule, b.sleepSchedule, 'early_bird', 'night_owl')) {
    dealbreakers.push('sleep_schedule_clash');
  }

  return {
    score,
    matchTier,
    breakdown: {
      sleepScore,
      studyScore,
      cleanlinessScore,
      smokingScore,
      dietScore,
    },
    dealbreakers,
  };
}
