import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

interface TitleContextType {
  dynamicTitle: string | null;
  setDynamicTitle: (title: string | null) => void;
}

const TitleContext = createContext<TitleContextType | null>(null);

export function TitleProvider({ children }: { children: ReactNode }) {
  const [dynamicTitle, setDynamicTitle] = useState<string | null>(null);

  return <TitleContext.Provider value={{ dynamicTitle, setDynamicTitle }}>{children}</TitleContext.Provider>;
}

export function useDynamicTitle(title: string | null | undefined) {
  const context = useContext(TitleContext);
  if (!context) {
    throw new Error('useDynamicTitle must be used within a TitleProvider');
  }

  useEffect(() => {
    if (title) {
      context.setDynamicTitle(title);
    }
    return () => {
      context.setDynamicTitle(null);
    };
  }, [title, context]);
}

export function useTitle() {
  const context = useContext(TitleContext);
  if (!context) {
    throw new Error('useTitle must be used within a TitleProvider');
  }
  return context.dynamicTitle;
}
