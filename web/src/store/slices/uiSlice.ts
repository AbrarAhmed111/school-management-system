import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface UIState {
  theme: "light" | "dark";
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  commandOpen: boolean;
  language: "en" | "ur";
  hideAI: boolean;
}

const initialState: UIState = { theme: "light", sidebarCollapsed: false, mobileNavOpen: false, commandOpen: false, language: "en", hideAI: false };

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    hydrateUI(state, action: PayloadAction<Partial<UIState>>) {
      Object.assign(state, action.payload, { commandOpen: false, mobileNavOpen: false });
    },
    setTheme(state, action: PayloadAction<UIState["theme"]>) {
      state.theme = action.payload;
    },
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setMobileNav(state, action: PayloadAction<boolean>) {
      state.mobileNavOpen = action.payload;
    },
    setCommand(state, action: PayloadAction<boolean>) {
      state.commandOpen = action.payload;
    },
    setLanguage(state, action: PayloadAction<UIState["language"]>) {
      state.language = action.payload;
    },
    setHideAI(state, action: PayloadAction<boolean>) {
      state.hideAI = action.payload;
    },
  },
});

export const { hydrateUI, setTheme, toggleSidebar, setMobileNav, setCommand, setLanguage, setHideAI } = uiSlice.actions;
export default uiSlice.reducer;
