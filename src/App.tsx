import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { BigScreenPage } from '@/pages/BigScreenPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BigScreenPage />
    </QueryClientProvider>
  )
}
