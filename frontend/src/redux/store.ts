import { configureStore } from "@reduxjs/toolkit";
import userReducer from "./features/auth/userSlice";

const store = configureStore({
  reducer: { user: userReducer },
});

export type TRootState = ReturnType<typeof store.getState>;

export default store;
