import { describe, expect, it } from 'vitest';
import { initialMockVentureState } from '../../src/data/mockVentureData';
import { describeActivity, type ActivityEntry } from '../../src/services/activity';
import { answerLocally } from '../../src/services/nova';

const entry = (action: string, text = '', details: Record<string, unknown> = {}): ActivityEntry => ({ id: 1, action, at: 0, text, details });

describe('activity lines', () => {
  it("say who did what, and how Nova's proposed changes ended", () => {
    expect(describeActivity(entry('nova_action', 'Log a sale of ₹1,200 to Cash box', { type: 'log_sale', outcome: 'done' }))).toEqual({
      who: 'Nova',
      text: 'Log a sale of ₹1,200 to Cash box',
      outcome: 'Done'
    });
    // Logged before the text was kept.
    expect(describeActivity(entry('nova_action', '', { type: 'complete_goal', outcome: 'declined' }))).toEqual({
      who: 'Nova',
      text: 'Mark a goal as done',
      outcome: 'You said no'
    });
    expect(describeActivity(entry('nova_navigate', '', { page: 'documents' }))).toEqual({ who: 'Nova', text: 'Opened Documents' });
    expect(describeActivity(entry('nova_navigate', '', { page: 'toString' }))).toEqual({ who: 'Nova', text: 'Opened a page' });
    expect(describeActivity(entry('document_filed', 'Filed FSSAI licence'))).toEqual({ who: 'Nova', text: 'Filed FSSAI licence' });
    expect(describeActivity(entry('document_removed', 'Removed FSSAI licence'))).toEqual({ who: 'You', text: 'Removed FSSAI licence' });
    expect(describeActivity(entry('signin_otp_verified', '', { email: 'a@example.test' }))).toEqual({ who: 'You', text: 'Signed in' });
    expect(describeActivity(entry('some_new_event'))).toEqual({ who: 'Genesis', text: 'some new event' });
  });

  it('are a page Nova can open, like the document vault', () => {
    const ask = (text: string) => answerLocally(text, initialMockVentureState, [])?.action;
    expect(ask('Open my documents')).toEqual({ type: 'navigate', page: 'documents' });
    expect(ask('Take me to my FSSAI licence')).toEqual({ type: 'navigate', page: 'documents' });
    expect(ask('Show me the activity log')).toEqual({ type: 'navigate', page: 'activity' });
  });
});
