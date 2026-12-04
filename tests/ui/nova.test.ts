import { describe, expect, it } from 'vitest';
import { answerLocally, confirmationAnswer, parseNovaReply, NOVA_OFFLINE_REPLY } from '../../src/services/nova';
import { toSpeech } from '../../src/services/voice';
import { initialMockVentureState } from '../../src/data/mockVentureData';

const venture = initialMockVentureState;
const alerts = [
  { headline: 'Cold-storage tariff rises 8%', severity: 'critical', isRead: false },
  { headline: 'New SISFS grant window opens', severity: 'opportunity', isRead: false },
  { headline: 'Old news', severity: 'watch', isRead: true }
];

describe('Nova: going to a page', () => {
  it.each([
    ['Take me to my plan', 'roadmap'],
    ['Nova, open the risk survey', 'decisions'],
    ['can you take me to the cash forecast', 'financial'],
    ['Open alerts', 'strategy'],
    ['go to my goals', 'operate'],
    ['take me home', 'overview'],
    ['Where are my loans?', 'financial']
  ])('%s -> %s', (text, page) => {
    expect(answerLocally(text, venture, alerts)?.action).toEqual({ type: 'navigate', page });
  });
});

describe('Nova: answers from the venture data', () => {
  it("lists this week's open goals and the next 90-day step", () => {
    const { reply, action } = answerLocally("List today's goals for the business", venture, alerts)!;
    expect(action).toBeUndefined();
    expect(reply).toContain('Complete 10 customer validation interviews');
    expect(reply).toContain('Next on your 90-day plan');
  });

  it('points to the Money desk before any sales are logged', () => {
    const { reply } = answerLocally('How are the sales for today?', venture, alerts)!;
    expect(reply).toContain('No sales are logged yet');
    expect(reply).toContain('Money desk');
  });

  it('reads unread alerts only, most important first', () => {
    const { reply } = answerLocally('What needs my attention?', venture, alerts)!;
    expect(reply).toContain('2 unread alerts');
    expect(reply).toContain('**Critical:** Cold-storage tariff rises 8%');
    expect(reply).not.toContain('Old news');
  });

  it('lets "show me" ask for data rather than open a page', () => {
    expect(answerLocally("Show me today's goals", venture, alerts)?.action).toBeUndefined();
  });

  it.each(['How do I open a bank account for loans?', 'What goals should we set for pricing?', 'How do I increase sales?'])(
    'leaves advice questions to the AI: %s',
    text => {
      expect(answerLocally(text, venture, alerts)).toBeNull();
    }
  );
});

describe('Nova: changes wait for a yes', () => {
  const ask = (text: string, list = alerts) => answerLocally(text, venture, list)!;

  it.each([
    ['Add a goal to call 5 restaurant owners', 'Call 5 restaurant owners'],
    ['Nova, new goal: "visit the wholesale market"', 'Visit the wholesale market'],
    ["please add hire a part-time cook to this week's goals", 'Hire a part-time cook']
  ])('proposes a new goal: %s', (text, title) => {
    expect(ask(text)).toEqual({
      reply: `Add "${title}" to this week's goals? Say "yes" to confirm or "no" to cancel.`,
      action: { type: 'add_goal', title }
    });
  });

  it('asks for a usable goal title', () => {
    const { reply, action } = ask('add goal: x');
    expect(action).toBeUndefined();
    expect(reply).toContain('3 to 140 characters');
  });

  it('finds an open goal or 90-day step by number or by its words', () => {
    expect(ask('Mark goal 2 as done').action).toEqual({
      type: 'complete_goal',
      id: 'wg-2',
      title: 'Separate personal & business bank transactions'
    });
    // A full match on the goal beats a partial one on a 90-day step.
    expect(ask('tick off the customer validation interviews').action).toMatchObject({ type: 'complete_goal', id: 'wg-1' });
    expect(ask('mark the 90-day step bank account as done').action).toMatchObject({ type: 'complete_step', id: 'w-3-4' });
  });

  it('asks which one when several match equally', () => {
    const { reply, action } = ask('mark interviews as done');
    expect(action).toBeUndefined();
    expect(reply).toContain('More than one item matches');
  });

  it('changes nothing when nothing matches', () => {
    const { reply, action } = ask('mark the website launch as done');
    expect(action).toBeUndefined();
    expect(reply).toContain("I couldn't find an open goal or 90-day step");
  });

  it('offers to mark alerts read only when some are unread', () => {
    expect(ask('Mark all alerts as read').action).toEqual({ type: 'mark_alerts_read' });
    const read = alerts.map(a => ({ ...a, isRead: true }));
    expect(ask('clear my notifications', read)).toEqual({ reply: 'No unread alerts.' });
  });

  it('offers a news scan', () => {
    expect(ask('Scan the news now').action).toEqual({ type: 'scan_alerts' });
  });
});

describe('Nova: reading a yes or no', () => {
  it.each(['Yes.', 'yes please', 'Haan', 'Nova, go ahead', 'OK'])('yes: %s', text => {
    expect(confirmationAnswer(text)).toBe('yes');
  });

  it.each(['No', 'cancel', "don't", 'Not now'])('no: %s', text => {
    expect(confirmationAnswer(text)).toBe('no');
  });

  it.each(['haha', 'yes but make it 8 restaurants', 'maybe', 'what does that mean?'])('neither, so nothing changes: %s', text => {
    expect(confirmationAnswer(text)).toBeNull();
  });
});

describe('Nova: guardrail on AI output', () => {
  const parse = (raw: unknown) => parseNovaReply(raw, venture, alerts);

  it('keeps a page from the workspace list', () => {
    expect(parse({ reply: 'Here you go.', page: 'market' })).toEqual({
      reply: 'Here you go.',
      action: { type: 'navigate', page: 'market' }
    });
  });

  it.each(['toString', 'constructor', 'admin', 'opening'])('drops a page outside the list: %s', page => {
    expect(parse({ reply: 'ok', page }).action).toBeUndefined();
  });

  it('survives junk', () => {
    expect(parse(null)).toEqual({ reply: NOVA_OFFLINE_REPLY });
    expect(parse({ reply: 42 })).toEqual({ reply: NOVA_OFFLINE_REPLY });
  });

  it("asks in Nova's own words instead of the AI's", () => {
    expect(parse({ reply: 'Done, I added it!', action: { type: 'add_goal', title: 'call suppliers' } })).toEqual({
      reply: 'Add "Call suppliers" to this week\'s goals? Say "yes" to confirm or "no" to cancel.',
      action: { type: 'add_goal', title: 'Call suppliers' }
    });
  });

  it('names the goal from the venture, not from the AI', () => {
    expect(parse({ reply: 'ok', action: { type: 'complete_goal', id: 'wg-3', title: 'Close the company' } }).action).toEqual({
      type: 'complete_goal',
      id: 'wg-3',
      title: 'Convert 3 pilot users to paid invoice'
    });
  });

  it.each([
    { type: 'complete_goal', id: 'wg-99' },
    { type: 'complete_step', id: 'toString' },
    { type: 'add_goal', title: 'x' },
    { type: 'delete_venture' }
  ])('refuses a change it may not make, and drops the AI text: %o', action => {
    const result = parse({ reply: 'Marked it as done.', action });
    expect(result.action).toBeUndefined();
    expect(result.reply).toContain("I can't make that change");
  });

  it('refuses to clear alerts when none are unread', () => {
    const read = alerts.map(a => ({ ...a, isRead: true }));
    const result = parseNovaReply({ reply: 'Cleared!', action: { type: 'mark_alerts_read' } }, venture, read);
    expect(result.action).toBeUndefined();
    expect(result.reply).toContain("I can't make that change");
  });
});

describe('Nova: replies read aloud', () => {
  it('drops markdown so the voice reads only words', () => {
    expect(toSpeech('**Open goals this week**\n1. Call [suppliers](https://x.example)\n- `Pay` rent')).toBe(
      'Open goals this week\n1. Call suppliers\nPay rent'
    );
  });
});
