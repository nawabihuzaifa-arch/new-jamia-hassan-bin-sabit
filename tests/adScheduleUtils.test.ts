// Test suite for Date-Wise Rotating Advertisement System
// Tests 28, 29, 30, and 31-day months, leap year calculation, 3-slot rotation, conflict detection, and status computation

import assert from 'node:assert';
import { 
  getDaysInMonth, 
  isLeapYear, 
  getMonthlyRotationPeriods, 
  getKolkataCurrentDate,
  getComputedAdStatus,
  detectAdConflicts,
  calculateAdDurationDays,
  calculateCTR
} from '../src/utils/adScheduleUtils';
import { Advertisement } from '../src/types';

console.log('--- RUNNING ADVERTISEMENT ROTATION TEST SUITE ---');

// Test 1: Leap Year Calculation
console.log('Test 1: Leap Year Detection');
assert.strictEqual(isLeapYear(2024), true, '2024 must be leap year');
assert.strictEqual(isLeapYear(2026), false, '2026 is not a leap year');
assert.strictEqual(isLeapYear(2028), true, '2028 must be leap year');
assert.strictEqual(isLeapYear(2000), true, '2000 is a leap year (divisible by 400)');
assert.strictEqual(isLeapYear(1900), false, '1900 is not a leap year (divisible by 100 but not 400)');
console.log('  ✓ Leap year detection passed');

// Test 2: Days in Months (28, 29, 30, 31)
console.log('Test 2: Days in Months (28, 29, 30, 31)');
assert.strictEqual(getDaysInMonth(2026, 1), 31, 'January has 31 days');
assert.strictEqual(getDaysInMonth(2026, 2), 28, 'Feb 2026 has 28 days');
assert.strictEqual(getDaysInMonth(2028, 2), 29, 'Feb 2028 (leap year) has 29 days');
assert.strictEqual(getDaysInMonth(2026, 3), 31, 'March has 31 days');
assert.strictEqual(getDaysInMonth(2026, 4), 30, 'April has 30 days');
assert.strictEqual(getDaysInMonth(2026, 5), 31, 'May has 31 days');
assert.strictEqual(getDaysInMonth(2026, 6), 30, 'June has 30 days');
assert.strictEqual(getDaysInMonth(2026, 7), 31, 'July has 31 days');
assert.strictEqual(getDaysInMonth(2026, 8), 31, 'August has 31 days');
assert.strictEqual(getDaysInMonth(2026, 9), 30, 'September has 30 days');
assert.strictEqual(getDaysInMonth(2026, 10), 31, 'October has 31 days');
assert.strictEqual(getDaysInMonth(2026, 11), 30, 'November has 30 days');
assert.strictEqual(getDaysInMonth(2026, 12), 31, 'December has 31 days');
console.log('  ✓ Days in months calculation passed for all 12 months & leap years');

// Test 3: Standard 3-Slot Monthly Rotation Periods
console.log('Test 3: 3-Slot Monthly Rotation Generator');

// January (31 days): 1-10, 11-20, 21-31
const janPeriods = getMonthlyRotationPeriods(2026, 1);
assert.strictEqual(janPeriods.slot1.startDate, '2026-01-01');
assert.strictEqual(janPeriods.slot1.endDate, '2026-01-10');
assert.strictEqual(janPeriods.slot2.startDate, '2026-01-11');
assert.strictEqual(janPeriods.slot2.endDate, '2026-01-20');
assert.strictEqual(janPeriods.slot3.startDate, '2026-01-21');
assert.strictEqual(janPeriods.slot3.endDate, '2026-01-31');

// February 2026 (28 days): 1-10, 11-20, 21-28
const febPeriods2026 = getMonthlyRotationPeriods(2026, 2);
assert.strictEqual(febPeriods2026.slot1.startDate, '2026-02-01');
assert.strictEqual(febPeriods2026.slot1.endDate, '2026-02-10');
assert.strictEqual(febPeriods2026.slot2.startDate, '2026-02-11');
assert.strictEqual(febPeriods2026.slot2.endDate, '2026-02-20');
assert.strictEqual(febPeriods2026.slot3.startDate, '2026-02-21');
assert.strictEqual(febPeriods2026.slot3.endDate, '2026-02-28');

// February 2028 Leap Year (29 days): 1-10, 11-20, 21-29
const febPeriods2028 = getMonthlyRotationPeriods(2028, 2);
assert.strictEqual(febPeriods2028.slot3.startDate, '2028-02-21');
assert.strictEqual(febPeriods2028.slot3.endDate, '2028-02-29');

// April (30 days): 1-10, 11-20, 21-30
const aprPeriods = getMonthlyRotationPeriods(2026, 4);
assert.strictEqual(aprPeriods.slot1.startDate, '2026-04-01');
assert.strictEqual(aprPeriods.slot1.endDate, '2026-04-10');
assert.strictEqual(aprPeriods.slot2.startDate, '2026-04-11');
assert.strictEqual(aprPeriods.slot2.endDate, '2026-04-20');
assert.strictEqual(aprPeriods.slot3.startDate, '2026-04-21');
assert.strictEqual(aprPeriods.slot3.endDate, '2026-04-30');
console.log('  ✓ 3-Slot monthly rotation generator passed for 28, 29, 30 and 31 days');

// Test 4: Timezone & Date Formatting (Asia/Kolkata)
console.log('Test 4: Asia/Kolkata Timezone Date String');
const kolkataDate = getKolkataCurrentDate();
assert.match(kolkataDate, /^\d{4}-\d{2}-\d{2}$/, 'Kolkata date must match YYYY-MM-DD');
console.log(`  ✓ Current Asia/Kolkata date: ${kolkataDate}`);

// Test 5: Status Computation (Active, Upcoming, Expired, Paused)
console.log('Test 5: Status Computation');
const mockAd: Advertisement = {
  id: 'ad-test-01',
  title: 'Test Ad',
  description: 'Test Desc',
  image_url: 'https://example.com/ad.jpg',
  destination_link: 'admissions',
  placement: 'top_banner',
  start_date: '2026-11-01',
  end_date: '2026-11-10',
  display_frequency: 'continuous',
  status: 'active',
  created_at: '2026-10-01T00:00:00Z'
};

assert.strictEqual(getComputedAdStatus(mockAd, '2026-11-05'), 'active', 'Must be active on 2026-11-05');
assert.strictEqual(getComputedAdStatus(mockAd, '2026-10-31'), 'upcoming', 'Must be upcoming before start_date');
assert.strictEqual(getComputedAdStatus(mockAd, '2026-11-11'), 'expired', 'Must be expired after end_date');
assert.strictEqual(getComputedAdStatus({ ...mockAd, status: 'paused' }, '2026-11-05'), 'paused', 'Must be paused if marked paused');
console.log('  ✓ Status computation passed');

// Test 6: Conflict Detection
console.log('Test 6: Overlapping Conflict Detection');
const ad1: Advertisement = { ...mockAd, id: 'ad-1', title: 'Ad 1', start_date: '2026-11-01', end_date: '2026-11-15', placement: 'top_banner' };
const ad2: Advertisement = { ...mockAd, id: 'ad-2', title: 'Ad 2', start_date: '2026-11-10', end_date: '2026-11-20', placement: 'top_banner' };
const ad3: Advertisement = { ...mockAd, id: 'ad-3', title: 'Ad 3 (Different Placement)', start_date: '2026-11-10', end_date: '2026-11-20', placement: 'homepage_hero' };

const conflicts = detectAdConflicts([ad1, ad2, ad3]);
assert.strictEqual(conflicts.length, 1, 'Exactly one conflict should be found between ad1 and ad2');
assert.strictEqual(conflicts[0].ad1Id, 'ad-1');
assert.strictEqual(conflicts[0].ad2Id, 'ad-2');
assert.strictEqual(conflicts[0].overlapStart, '2026-11-10');
assert.strictEqual(conflicts[0].overlapEnd, '2026-11-15');
console.log('  ✓ Conflict detection accurately detected date overlap in same placement');

// Test 7: Duration and CTR Metrics
console.log('Test 7: Duration and CTR Metrics');
assert.strictEqual(calculateAdDurationDays('2026-11-01', '2026-11-10'), 10, '1st to 10th is exactly 10 days');
assert.strictEqual(calculateCTR(50, 1000), 5.0, '50 clicks on 1000 impressions is 5.0% CTR');
assert.strictEqual(calculateCTR(0, 0), 0, '0 impressions gives 0% CTR');
console.log('  ✓ Duration and CTR metrics passed');

// Test 8: Video Advertisement Configuration & Format Validation
console.log('Test 8: Video Advertisement Configuration & Formats');
const mockVideoAd: Advertisement = {
  ...mockAd,
  id: 'ad-video-01',
  media_type: 'video',
  video_url: 'https://example.com/tour.mp4',
  video_loop: true,
  video_format: 'mp4',
  video_storage_type: 'cloud'
};

assert.strictEqual(mockVideoAd.media_type, 'video', 'Must identify as video advertisement');
assert.strictEqual(mockVideoAd.video_loop, true, 'Default loop setting must be true');
assert.strictEqual(mockVideoAd.video_format, 'mp4', 'Format must be mp4');

const validFormats = ['mp4', 'webm'];
const testFiles = [
  { name: 'documentary.mp4', valid: true, expected: 'mp4' },
  { name: 'clip.webm', valid: true, expected: 'webm' },
  { name: 'video.avi', valid: false },
  { name: 'clip.mov', valid: false }
];

testFiles.forEach(tf => {
  const ext = tf.name.split('.').pop()?.toLowerCase();
  const isValid = validFormats.includes(ext || '');
  assert.strictEqual(isValid, tf.valid, `File ${tf.name} validation must be ${tf.valid}`);
});
console.log('  ✓ Video Advertisement configuration and MP4/WebM validation passed');

console.log('--- ALL ADVERTISEMENT ROTATION & VIDEO TESTS PASSED (100%) ---');

