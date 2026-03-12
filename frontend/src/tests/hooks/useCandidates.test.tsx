import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';

import { useCandidates } from '@/hooks/useEntities';

describe('useCandidates', () => {
  it('initializes query state', () => {
    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useCandidates(), { wrapper });
    expect(result.current).toBeDefined();
  });
});
