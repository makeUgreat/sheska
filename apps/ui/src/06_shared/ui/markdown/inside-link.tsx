import { createContext, useContext } from 'react';

export const InsideLink = createContext(false);

export function useInsideLink() {
  return useContext(InsideLink);
}
