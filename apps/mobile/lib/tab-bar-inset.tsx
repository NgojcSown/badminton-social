import { createContext, useContext } from "react";

/** Space the floating tab bar covers at the bottom; scroll content pads by this so the last row is reachable. */
export const DEFAULT_TAB_BAR_INSET = 112;
export const TabBarInsetContext = createContext(DEFAULT_TAB_BAR_INSET);
export const useTabBarInset = () => useContext(TabBarInsetContext);
