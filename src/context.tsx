import React, { useContext, createContext } from "react";
import { useBook } from "./state";
const BookContext = createContext(null);
export const usePrayer = () => useContext(BookContext);
export function Provider({ children }) {
  const state = useBook();
  return (
    <BookContext.Provider value={state}>{children}</BookContext.Provider>
  );
}
