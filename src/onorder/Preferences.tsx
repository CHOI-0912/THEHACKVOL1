import { createContext, useContext } from 'react';

export const Preferences = createContext({ large: false, reducedMotion: false });
export const usePreferences = () => useContext(Preferences);
