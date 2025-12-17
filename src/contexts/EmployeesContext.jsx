import React, { createContext, useContext } from 'react';
import { useEmployees } from '../hooks/useEmployees';

const EmployeesContext = createContext(null);

export function EmployeesProvider({ children }) {
  const employees = useEmployees();
  return <EmployeesContext.Provider value={employees}>{children}</EmployeesContext.Provider>;
}

export function useEmployeesContext() {
  const context = useContext(EmployeesContext);
  if (!context) {
    throw new Error('useEmployeesContext must be used within EmployeesProvider');
  }
  return context;
}
