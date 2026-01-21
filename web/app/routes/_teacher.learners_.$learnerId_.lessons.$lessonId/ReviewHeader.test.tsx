import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';

import { ReviewHeader } from './ReviewHeader';

describe('ReviewHeader', () => {
  it('renders lesson title', () => {
    render(<ReviewHeader lessonTitle="Greetings" learnerUsername="testuser" correctCount={3} totalCount={5} />);

    expect(screen.getByRole('heading', { name: 'Greetings' })).toBeInTheDocument();
  });

  it('displays learner username with @ prefix', () => {
    render(<ReviewHeader lessonTitle="Numbers" learnerUsername="john_doe" correctCount={2} totalCount={4} />);

    expect(screen.getByText('@john_doe')).toBeInTheDocument();
  });

  it('shows score section with label', () => {
    render(<ReviewHeader lessonTitle="Colors" learnerUsername="testuser" correctCount={8} totalCount={10} />);

    // Verify the score label is present
    expect(screen.getByText('Score')).toBeInTheDocument();
    // Verify the score container renders (the score is 8/10 split across elements)
    const container = screen.getByText('Score').parentElement;
    expect(container?.textContent).toContain('8');
    expect(container?.textContent).toContain('10');
  });

  it('calculates and displays percentage correctly', () => {
    render(<ReviewHeader lessonTitle="Test" learnerUsername="user" correctCount={4} totalCount={5} />);

    expect(screen.getByText('80%')).toBeInTheDocument();
  });

  it('shows success badge for high score (>= 80%)', () => {
    render(<ReviewHeader lessonTitle="Test" learnerUsername="user" correctCount={8} totalCount={10} />);

    expect(screen.getByText('80%').className).toContain('badge-success');
  });

  it('shows warning badge for medium score (50-79%)', () => {
    render(<ReviewHeader lessonTitle="Test" learnerUsername="user" correctCount={6} totalCount={10} />);

    expect(screen.getByText('60%').className).toContain('badge-warning');
  });

  it('shows error badge for low score (< 50%)', () => {
    render(<ReviewHeader lessonTitle="Test" learnerUsername="user" correctCount={3} totalCount={10} />);

    expect(screen.getByText('30%').className).toContain('badge-error');
  });

  it('handles zero total correctly', () => {
    render(<ReviewHeader lessonTitle="Empty" learnerUsername="user" correctCount={0} totalCount={0} />);

    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('rounds percentage to nearest integer', () => {
    render(<ReviewHeader lessonTitle="Test" learnerUsername="user" correctCount={1} totalCount={3} />);

    // 1/3 = 33.33... should round to 33%
    expect(screen.getByText('33%')).toBeInTheDocument();
  });
});
