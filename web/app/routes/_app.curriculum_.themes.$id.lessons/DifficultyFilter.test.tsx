import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import DifficultyFilterBar, { type DifficultyFilter } from './DifficultyFilter';

describe('DifficultyFilterBar', () => {
  const defaultProps = {
    value: 'all' as DifficultyFilter,
    onChange: vi.fn(),
    hideCompleted: false,
    onHideCompletedChange: vi.fn(),
  };

  describe('filter buttons', () => {
    it('renders all filter options', () => {
      render(<DifficultyFilterBar {...defaultProps} />);

      expect(screen.getByRole('button', { name: /^all$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /below your level/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^your level$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /\+1 level/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /\+2 levels/i })).toBeInTheDocument();
    });

    it('highlights active filter', () => {
      render(<DifficultyFilterBar {...defaultProps} value="recommended" />);

      const recommendedButton = screen.getByRole('button', { name: /^your level$/i });
      expect(recommendedButton).toHaveClass('btn-active');
    });

    it('calls onChange when filter clicked', async () => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(<DifficultyFilterBar {...defaultProps} onChange={onChange} />);

      await user.click(screen.getByRole('button', { name: /^your level$/i }));

      expect(onChange).toHaveBeenCalledWith('recommended');
    });

    it('calls onChange with comfort when below level clicked', async () => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(<DifficultyFilterBar {...defaultProps} onChange={onChange} />);

      await user.click(screen.getByRole('button', { name: /below your level/i }));

      expect(onChange).toHaveBeenCalledWith('comfort');
    });

    it('calls onChange with stretch when +1 level clicked', async () => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(<DifficultyFilterBar {...defaultProps} onChange={onChange} />);

      await user.click(screen.getByRole('button', { name: /\+1 level/i }));

      expect(onChange).toHaveBeenCalledWith('stretch');
    });

    it('calls onChange with challenge when +2 levels clicked', async () => {
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(<DifficultyFilterBar {...defaultProps} onChange={onChange} />);

      await user.click(screen.getByRole('button', { name: /\+2 levels/i }));

      expect(onChange).toHaveBeenCalledWith('challenge');
    });
  });

  describe('hide completed toggle', () => {
    it('shows "Hide completed" when not hiding', () => {
      render(<DifficultyFilterBar {...defaultProps} hideCompleted={false} />);

      expect(screen.getByRole('button', { name: /hide completed/i })).toBeInTheDocument();
    });

    it('shows "Hiding completed" when hiding', () => {
      render(<DifficultyFilterBar {...defaultProps} hideCompleted={true} />);

      expect(screen.getByRole('button', { name: /hiding completed/i })).toBeInTheDocument();
    });

    it('has success styling when active', () => {
      render(<DifficultyFilterBar {...defaultProps} hideCompleted={true} />);

      const button = screen.getByRole('button', { name: /hiding completed/i });
      expect(button).toHaveClass('btn-success');
    });

    it('toggles hideCompleted on click', async () => {
      const onHideCompletedChange = vi.fn();
      const user = userEvent.setup();
      render(<DifficultyFilterBar {...defaultProps} onHideCompletedChange={onHideCompletedChange} />);

      await user.click(screen.getByRole('button', { name: /hide completed/i }));

      expect(onHideCompletedChange).toHaveBeenCalledWith(true);
    });

    it('toggles off when already hiding', async () => {
      const onHideCompletedChange = vi.fn();
      const user = userEvent.setup();
      render(
        <DifficultyFilterBar {...defaultProps} hideCompleted={true} onHideCompletedChange={onHideCompletedChange} />
      );

      await user.click(screen.getByRole('button', { name: /hiding completed/i }));

      expect(onHideCompletedChange).toHaveBeenCalledWith(false);
    });
  });

  describe('color indicators', () => {
    it('shows color dots for difficulty filters', () => {
      const { container } = render(<DifficultyFilterBar {...defaultProps} />);

      // Filter options with colors should have color dots
      // All filter has no color, others have colored dots
      const colorDots = container.querySelectorAll('.rounded-full');
      expect(colorDots.length).toBe(4); // comfort, recommended, stretch, challenge
    });
  });
});
