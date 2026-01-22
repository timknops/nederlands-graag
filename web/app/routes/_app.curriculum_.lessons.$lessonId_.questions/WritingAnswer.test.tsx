import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

import WritingAnswer from './WritingAnswer';

// tests cover the component itself
describe('WritingAnswer component', () => {
  it('renders textarea with default value and placeholder', () => {
    // Render component with initial value
    render(<WritingAnswer value="initial" disabled={false} onChange={() => {}} submitted={false} isCorrect={null} />);

    const textarea = screen.getByRole('textbox');

    // Textarea exists and has correct value
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveValue('initial');

    // Textarea has the expected placeholder
    expect(textarea).toHaveAttribute('placeholder', 'Write your answer here...');
  });

  it('disables textarea when disabled prop is true', () => {
    render(<WritingAnswer value="" disabled={true} onChange={() => {}} submitted={false} isCorrect={null} />);

    const textarea = screen.getByRole('textbox');
    expect(textarea).toBeDisabled();
  });

  it('calls onChange callback when typing into textarea', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<WritingAnswer value="" disabled={false} onChange={onChange} submitted={false} isCorrect={null} />);

    const textarea = screen.getByRole('textbox');
    await user.type(textarea, 'Hallo');

    // onChange should have been called and for each letter typed
    expect(onChange).toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledTimes(5); // H, a, l, l, o
  });

  it('displays spelling feedback correctly with suggested replacements', () => {
    const feedback = [
      { message: 'Deze zin begint niet met een hoofdletter', replacements: ['Hallo'], offset: 0, length: 5 },
      { message: 'Er is een mogelijke spelfout gevonden.', replacements: ['het', 'had'], offset: 17, length: 3 },
    ];

    render(
      <WritingAnswer
        value="hallo hoe gaat hed"
        disabled={false}
        onChange={() => {}}
        submitted={false}
        isCorrect={false}
        spellingFeedback={feedback}
      />
    );

    // Check that the messages are rendered
    expect(screen.getByText(/Deze zin begint niet met een hoofdletter/i)).toBeInTheDocument();
    expect(screen.getByText(/Er is een mogelijke spelfout gevonden./i)).toBeInTheDocument();

    // Check that the replacement is rendered in <strong>
    expect(
      screen.getByText((content, element) => content.includes('Hallo') && element?.tagName === 'STRONG')
    ).toBeInTheDocument();

    expect(
      screen.getByText((content, element) => content.includes('het') && element?.tagName === 'STRONG')
    ).toBeInTheDocument();
  });

  it('shows correct answer reference when submitted and answer is incorrect', () => {
    render(
      <WritingAnswer
        value="Hi"
        disabled={false}
        onChange={() => {}}
        submitted={true}
        isCorrect={false}
        referenceText="Hallo"
      />
    );

    // "Correct answer:" label exists
    expect(screen.getByText(/Correct answer:/i)).toBeInTheDocument();

    // The actual correct answer text is rendered
    expect(screen.getByText(/Hallo/i)).toBeInTheDocument();
  });
});
