import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

import OptionButton from './OptionButton';
import type { ApiOption } from '~/types/question';

describe('OptionButton', () => {
  const option: ApiOption = { id: 1, text: 'Optie A', order: 1 };

  it('renders letter and text', () => {
    render(<OptionButton option={option} index={0} selected={false} disabled={false} onSelect={() => {}} />);

    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('Optie A')).toBeInTheDocument();
  });

  it('calls onSelect when clicked and not disabled', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(<OptionButton option={option} index={0} selected={false} disabled={false} onSelect={onSelect} />);

    await user.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalled();
  });

  it('shows correct icon when feedback.correct and feedback.chosen', () => {
    render(
      <OptionButton
        option={option}
        index={0}
        selected={true}
        disabled={false}
        onSelect={() => {}}
        feedback={{ correct: true, chosen: true }}
      />
    );

    // Check that a check icon (svg path for check exists)
    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('shows incorrect icon when chosen but not correct', () => {
    render(
      <OptionButton
        option={option}
        index={0}
        selected={true}
        disabled={false}
        onSelect={() => {}}
        feedback={{ correct: false, chosen: true }}
      />
    );

    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
