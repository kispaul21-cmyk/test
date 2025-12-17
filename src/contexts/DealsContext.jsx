import React, { createContext, useContext } from 'react';
import { useDeals } from '../hooks/useDeals';

const DealsContext = createContext(null);

export function DealsProvider({ children }) {
  const deals = useDeals();
  return <DealsContext.Provider value={deals}>{children}</DealsContext.Provider>;
}

export function useDealsContext() {
  const context = useContext(DealsContext);
  if (!context) {
    throw new Error('useDealsContext must be used within DealsProvider');
  }
  return context;
}
