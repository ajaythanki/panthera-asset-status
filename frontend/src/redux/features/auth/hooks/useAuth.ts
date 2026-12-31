import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { userLogin, userLogout } from "../../../../api/authApi";
import { getErrorMessage } from "../../../../helper";
import { clearUser, setUser } from "../userSlice";

const useLoginMutation = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: userLogin,
    onSuccess: (data) => {
      queryClient.clear(); // remove data of the last user
      dispatch(setUser(data.user));
    },
  });
};

const useLogoutMutation = () => {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: userLogout,
    onSuccess: () => {
      dispatch(clearUser());
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
};

export { useLoginMutation, useLogoutMutation };
