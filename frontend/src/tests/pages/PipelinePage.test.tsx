import { render, screen } from '@testing-library/react';

import { PipelinePage } from '@/pages/PipelinePage';

describe('PipelinePage', () => {
  it('renders stage movement title', () => {
    render(<PipelinePage />);
    expect(screen.getByText(/stage movement board/i)).toBeInTheDocument();
  });
});
