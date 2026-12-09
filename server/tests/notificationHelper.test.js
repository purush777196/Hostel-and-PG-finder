import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_CHANNELS,
  buildNotificationPayload,
  summarizeUnreadNotifications,
  shouldTriggerRentReminder,
} from '../src/utils/notificationHelper.js';

describe('notificationHelper Utility', () => {
  test('exports expected notification type and delivery channel constants', () => {
    assert.deepEqual(NOTIFICATION_TYPES, [
      'rent_due',
      'rent_overdue',
      'visit_scheduled',
      'visit_confirmed',
      'maintenance_update',
      'price_drop',
      'verification_update',
    ]);
    assert.deepEqual(NOTIFICATION_CHANNELS, ['in_app', 'email', 'sms']);
  });

  test('buildNotificationPayload normalizes fields, defaults channels, and deduplicates valid channels', () => {
    const defaulted = buildNotificationPayload({
      type: ' RENT_DUE ',
      recipientId: ' user-123 ',
      title: '  Rent Reminder  ',
      message: '  Your rent is due in 3 days.  ',
      metadata: { invoiceId: 'inv-1' },
    });

    assert.deepEqual(defaulted, {
      valid: true,
      errors: [],
      payload: {
        recipientId: 'user-123',
        type: 'rent_due',
        title: 'Rent Reminder',
        message: 'Your rent is due in 3 days.',
        channels: ['in_app'],
        metadata: { invoiceId: 'inv-1' },
        read: false,
      },
    });

    const deduplicated = buildNotificationPayload({
      type: 'Price_Drop',
      recipientId: 'user-456',
      title: 'Price dropped',
      message: 'Rent dropped by 500 per month.',
      channels: [' EMAIL ', 'sms', 'email', 'push', 123],
    });

    assert.equal(deduplicated.valid, true);
    assert.deepEqual(deduplicated.payload.channels, ['email', 'sms']);
    assert.deepEqual(deduplicated.payload.metadata, {});
  });

  test('buildNotificationPayload falls back invalid metadata to {} and rejects invalid fields', () => {
    for (const badMetadata of [null, ['tag'], 'text', 42]) {
      const res = buildNotificationPayload({
        type: 'visit_confirmed',
        recipientId: 'user-1',
        title: 'Visit Confirmed',
        message: 'Your PG visit is confirmed.',
        metadata: badMetadata,
      });
      assert.equal(res.valid, true);
      assert.deepEqual(res.payload.metadata, {});
    }

    const invalidResult = buildNotificationPayload({
      type: 'unknown_type',
      recipientId: '   ',
      title: 'Hi',
      message: 'Hey',
      channels: ['push'],
    });

    assert.equal(invalidResult.valid, false);
    assert.equal(invalidResult.payload, null);
    assert.deepEqual(invalidResult.errors, [
      'Recipient ID is required',
      'Invalid notification type',
      'Notification title must be at least 3 characters',
      'Notification message must be at least 5 characters',
      'At least one valid delivery channel is required',
    ]);

    const emptyChannelsResult = buildNotificationPayload({
      type: 'rent_due',
      recipientId: 'user-1',
      title: 'Rent Due',
      message: 'Rent due tomorrow.',
      channels: [],
    });
    assert.equal(emptyChannelsResult.valid, false);
    assert.equal(emptyChannelsResult.payload, null);
    assert.deepEqual(emptyChannelsResult.errors, [
      'At least one valid delivery channel is required',
    ]);
  });

  test('summarizeUnreadNotifications handles empty or non-array inputs and aggregates unread counts', () => {
    const emptyExpected = {
      totalCount: 0,
      unreadCount: 0,
      unreadByType: {
        rent_due: 0,
        rent_overdue: 0,
        visit_scheduled: 0,
        visit_confirmed: 0,
        maintenance_update: 0,
        price_drop: 0,
        verification_update: 0,
      },
    };

    assert.deepEqual(summarizeUnreadNotifications([]), emptyExpected);
    assert.deepEqual(summarizeUnreadNotifications(null), emptyExpected);
    assert.deepEqual(summarizeUnreadNotifications(undefined), emptyExpected);
    assert.deepEqual(summarizeUnreadNotifications({}), emptyExpected);

    const summary = summarizeUnreadNotifications([
      { type: 'rent_due', read: false },
      { type: 'rent_due' },
      { type: 'rent_due', read: true },
      { type: 'price_drop', read: false },
      { type: 'unknown_event', read: false },
      null,
      'invalid-entry',
      ['nested'],
    ]);

    assert.deepEqual(summary, {
      totalCount: 5,
      unreadCount: 4,
      unreadByType: {
        rent_due: 2,
        rent_overdue: 0,
        visit_scheduled: 0,
        visit_confirmed: 0,
        maintenance_update: 0,
        price_drop: 1,
        verification_update: 0,
      },
    });
  });

  test('shouldTriggerRentReminder rejects invalid dates and skips paid or outside-lead-window dues', () => {
    assert.deepEqual(shouldTriggerRentReminder({}), {
      valid: false,
      error: 'Valid due date is required',
    });
    assert.deepEqual(shouldTriggerRentReminder({ dueDate: 'invalid-date' }), {
      valid: false,
      error: 'Valid due date is required',
    });
    assert.deepEqual(
      shouldTriggerRentReminder({ dueDate: '2026-12-10' }, 'invalid-now'),
      {
        valid: false,
        error: 'Valid due date is required',
      }
    );

    const now = new Date('2026-12-10T10:00:00Z');

    assert.deepEqual(
      shouldTriggerRentReminder(
        { dueDate: '2026-12-08', isPaid: true, remindDaysBefore: 3 },
        now
      ),
      {
        valid: true,
        shouldSend: false,
        reminderType: null,
        daysUntilDue: -2,
      }
    );

    assert.deepEqual(
      shouldTriggerRentReminder(
        { dueDate: '2026-12-15', isPaid: false, remindDaysBefore: 3 },
        now
      ),
      {
        valid: true,
        shouldSend: false,
        reminderType: null,
        daysUntilDue: 5,
      }
    );
  });

  test('shouldTriggerRentReminder triggers rent_due within lead window and rent_overdue past due', () => {
    const now = new Date('2026-12-10T10:00:00Z');

    assert.deepEqual(
      shouldTriggerRentReminder(
        { dueDate: '2026-12-13', isPaid: false, remindDaysBefore: 3 },
        now
      ),
      {
        valid: true,
        shouldSend: true,
        reminderType: 'rent_due',
        daysUntilDue: 3,
      }
    );

    assert.deepEqual(
      shouldTriggerRentReminder(
        { dueDate: '2026-12-10', isPaid: false, remindDaysBefore: 3 },
        now
      ),
      {
        valid: true,
        shouldSend: true,
        reminderType: 'rent_due',
        daysUntilDue: 0,
      }
    );

    assert.deepEqual(
      shouldTriggerRentReminder(
        { dueDate: '2026-12-07', isPaid: false, remindDaysBefore: 3 },
        now
      ),
      {
        valid: true,
        shouldSend: true,
        reminderType: 'rent_overdue',
        daysUntilDue: -3,
      }
    );
  });
});
