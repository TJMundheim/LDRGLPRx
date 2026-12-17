import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';

const upsert = vi.fn(async () => ({}));
const getProfile = vi.fn(async (): Promise<any> => ({ getMyProfile: { firstName: 'Maryellen Josephine Smith-Jones', prefs: null } }));
vi.mock('../api/operations', () => ({ upsertMyProfile: (...a: unknown[]) => upsert(...(a as [])), getMyBoardPrefs: () => getProfile() }));

import ShowOnBoard from './ShowOnBoard.svelte';

beforeEach(() => { upsert.mockClear(); getProfile.mockClear(); });

describe('ShowOnBoard', () => {
  it('is off by default, shows helper text, and writes nothing until Save', async () => {
    const { container, getByRole } = render(ShowOnBoard);
    expect((getByRole('switch') as HTMLInputElement).checked).toBe(false);
    expect(container.textContent).toContain('Show my name on the challenge board');
    expect(container.textContent).toContain('Coworkers in your company see this name, your challenge number and any award you win. Turn it off any time.');
    await fireEvent.click(getByRole('switch'));
    expect(upsert).not.toHaveBeenCalled();
  });

  it('defaults the name to the first name (max 24) and saves showOnBoard + boardName', async () => {
    const { getByRole, getByText, container } = render(ShowOnBoard);
    await waitFor(() => expect(getProfile).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    await fireEvent.click(getByRole('switch'));
    const input = container.querySelector('input[type="text"]') as HTMLInputElement;
    expect(input.maxLength).toBe(24);
    expect(input.value).toBe('Maryellen Josephine Smit');
    await fireEvent.input(input, { target: { value: 'Mary J' } });
    await fireEvent.click(getByText('Save board settings'));
    await waitFor(() => expect(upsert).toHaveBeenCalledTimes(1));
    expect((upsert.mock.calls[0] as unknown[])[0]).toEqual({ prefs: { showOnBoard: true, boardName: 'Mary J' } });
  });

  it('saving while off sends showOnBoard false only', async () => {
    const { getByText } = render(ShowOnBoard);
    await fireEvent.click(getByText('Save board settings'));
    await waitFor(() => expect(upsert).toHaveBeenCalledTimes(1));
    expect((upsert.mock.calls[0] as unknown[])[0]).toEqual({ prefs: { showOnBoard: false } });
  });

  it('an emptied name falls back to the first name on save', async () => {
    getProfile.mockResolvedValueOnce({ getMyProfile: { firstName: 'Ana', prefs: { showOnBoard: true, boardName: 'Old Nick' } } });
    const { getByText, container } = render(ShowOnBoard);
    await waitFor(() => expect((container.querySelector('input[type="text"]') as HTMLInputElement)?.value).toBe('Old Nick'));
    await fireEvent.input(container.querySelector('input[type="text"]') as HTMLInputElement, { target: { value: '   ' } });
    await fireEvent.click(getByText('Save board settings'));
    await waitFor(() => expect(upsert).toHaveBeenCalledTimes(1));
    expect((upsert.mock.calls[0] as unknown[])[0]).toEqual({ prefs: { showOnBoard: true, boardName: 'Ana' } });
  });

  it('a rejected name shows an inline message under the field, keeps the switch on, and claims no success', async () => {
    upsert.mockRejectedValueOnce(new Error('GraphQL error(s): Please choose a different name for the board.'));
    const { getByRole, getByText, container, queryByText } = render(ShowOnBoard);
    await waitFor(() => expect(getProfile).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    await fireEvent.click(getByRole('switch'));
    await fireEvent.input(container.querySelector('input[type="text"]') as HTMLInputElement, { target: { value: 'Rude' } });
    await fireEvent.click(getByText('Save board settings'));
    await waitFor(() => expect(container.textContent).toContain('Please choose a different name for the board.'));
    expect((getByRole('switch') as HTMLInputElement).checked).toBe(true);
    expect(container.querySelector('input[type="text"]')).not.toBeNull();
    expect(queryByText('Your name is on the board.')).toBeNull();
    expect(container.textContent).not.toContain('Could not save');
  });

  it('family accounts get no switch', async () => {
    getProfile.mockResolvedValueOnce({ getMyProfile: { firstName: 'Ana', familyTag: 'spouse', prefs: null } });
    const { container } = render(ShowOnBoard);
    await waitFor(() => expect(getProfile).toHaveBeenCalled());
    await waitFor(() => expect(container.textContent).not.toContain('Show my name on the challenge board'));
  });
});
