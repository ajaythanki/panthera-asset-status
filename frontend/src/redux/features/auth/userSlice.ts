import { PayloadAction, createSlice } from "@reduxjs/toolkit";
import { IUser } from "../../../types";

interface IUserState {
  user: IUser | null;
  isLoading: boolean; // true until we know if user is logged in
}

const initialState: IUserState = {
  user: null,
  isLoading: true,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<IUser>) => {
      state.user = action.payload;
      state.isLoading = false;
    },
    clearUser: (state) => {
      state.user = null;
      state.isLoading = false;
    },
  },
});

export default userSlice.reducer;

export const { setUser, clearUser } = userSlice.actions;
