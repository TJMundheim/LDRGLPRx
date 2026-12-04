import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import BrainRiskMap from './BrainRiskMap.svelte';

describe('BrainRiskMap', () => {
  it('renders headline, intro, 14 rows, and exactly one card', () => {
    const { container } = render(BrainRiskMap, { props: { member: { a1c: 6 } } });
    expect(screen.getByText('Your Brain Risk Map')).toBeTruthy();
    expect(screen.getByText(/account for about 45% of dementia risk/)).toBeTruthy();
    expect(container.querySelectorAll('.brm-row')).toHaveLength(14);
    expect(container.querySelectorAll('.brm-card')).toHaveLength(1);
    expect(container.querySelector('.brm-cta')?.getAttribute('href')).toBe('https://my4mlife.com/go/glp-1');
  });
  it('keep-it-up card has no button', () => {
    const { container } = render(BrainRiskMap, { props: { member: {} } });
    expect(container.querySelector('.brm-cta')).toBeNull();
    expect(container.querySelector('.brm-card')?.getAttribute('data-kind')).toBe('keep-it-up');
  });
});
