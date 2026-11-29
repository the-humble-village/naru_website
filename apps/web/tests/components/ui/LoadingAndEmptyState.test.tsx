// AI-assisted: see AI-ATTRIBUTION.md

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';

describe('LoadingState', () => {
  it('renders default loading message', () => {
    render(<LoadingState />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders custom message when provided', () => {
    render(<LoadingState message="Fetching families..." />);
    expect(screen.getByText('Fetching families...')).toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('renders the provided message', () => {
    render(<EmptyState message="No families found" />);
    expect(screen.getByText('No families found')).toBeInTheDocument();
  });

  it('renders different messages correctly', () => {
    render(<EmptyState message="No visits recorded yet" />);
    expect(screen.getByText('No visits recorded yet')).toBeInTheDocument();
  });
});
