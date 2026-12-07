import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Role, SessionUser } from "@/lib/data/types";

interface AuthState {
  user: SessionUser | null;
  hydrated: boolean;
}

const initialState: AuthState = { user: null, hydrated: false };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    hydrate(state, action: PayloadAction<SessionUser | null>) {
      state.user = action.payload;
      state.hydrated = true;
    },
    signIn(state, action: PayloadAction<SessionUser>) {
      state.user = action.payload;
      state.hydrated = true;
    },
    switchRole(state, action: PayloadAction<Role>) {
      if (state.user && state.user.roles.includes(action.payload)) state.user.activeRole = action.payload;
    },
    signOut(state) {
      state.user = null;
    },
  },
});

export const { hydrate, signIn, switchRole, signOut } = authSlice.actions;
export default authSlice.reducer;
