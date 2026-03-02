import React, { createContext, useCallback, useContext, useState } from 'react';

interface TopBarContextValue {
  secondaryContent: React.ReactNode;
  setSecondaryContent: (content: React.ReactNode) => void;
}

const TopBarContext = createContext<TopBarContextValue | null>(null);

export function TopBarProvider({ children }: { children: React.ReactNode }) {
  const [secondaryContent, setSecondaryContentState] = useState<React.ReactNode>(null);
  const setSecondaryContent = useCallback((content: React.ReactNode) => {
    setSecondaryContentState(content);
  }, []);
  return (
    <TopBarContext.Provider value={{ secondaryContent, setSecondaryContent }}>
      {children}
    </TopBarContext.Provider>
  );
}

export function useTopBarContext(): TopBarContextValue {
  const ctx = useContext(TopBarContext);
  if (!ctx) {
    throw new Error('useTopBarContext must be used within TopBarProvider');
  }
  return ctx;
}

export function useTopBarSecondaryContent(): TopBarContextValue {
  return useTopBarContext();
}
