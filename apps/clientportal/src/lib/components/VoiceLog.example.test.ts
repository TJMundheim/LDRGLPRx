import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import VoiceLog from './VoiceLog.svelte';

// The example sentence must only name actions the member's schema can log.
describe('VoiceLog example sentence', () => {
  it('work: names the walk and morning light, never protein-first or strength', () => {
    const { container } = render(VoiceLog, { props: { week: 1, track: 'work', date: '2026-12-07', onLog: () => {} } });
    const help = container.querySelector('.vl-help')!.textContent!;
    expect(help).toContain('morning walk 30 minutes, got my morning light, slept 7 hours');
    expect(help).not.toMatch(/protein|strength|fasted/i);
  });
  it('standard is unchanged', () => {
    const { container } = render(VoiceLog, { props: { week: 1, track: 'standard', date: '2026-12-07', onLog: () => {} } });
    expect(container.querySelector('.vl-help')!.textContent).toContain('fasted walk 30 minutes, protein after, skipped strength');
  });
  it('title: work says "Tell the app", standard says "Tell Dr. TJ\'s AI"', () => {
    const w = render(VoiceLog, { props: { week: 1, track: 'work', date: '2026-12-07', onLog: () => {} } });
    expect(w.container.querySelector('.vl-title')!.textContent).toBe('Tell the app');
    expect(w.container.querySelector('section')!.getAttribute('aria-label')).toBe('Tell the app');
    w.unmount();
    const s2 = render(VoiceLog, { props: { week: 1, track: 'standard', date: '2026-12-07', onLog: () => {} } });
    expect(s2.container.querySelector('.vl-title')!.textContent).toBe("Tell Dr. TJ's AI");
    expect(s2.container.querySelector('section')!.getAttribute('aria-label')).toBe("Tell Dr. TJ's AI");
  });
});
