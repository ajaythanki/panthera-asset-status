import { CookieOptions, NextFunction, Request, Response } from "express";
import User from "../models/user.js";
import { COOKIE_SECURE } from "../utils/config.js";
import { COOKIE_NAME } from "../utils/constants.js";
import ErrorHandler from "../utils/ErrorHandler.js";
import { createToken, tokenExpiry } from "../utils/helper.js";

const cookieOptions: CookieOptions = {
  httpOnly: true, // javascript of the page can not read the token
  sameSite: "strict", // other websites can not send requests with this cookie
  secure: COOKIE_SECURE,
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username }).select("+password");
    const isCorrectPassword =
      user === null ? false : await user.comparePassword(password);

    // Same message for both, so no one can find out which usernames exist
    if (!user || !isCorrectPassword) {
      return next(new ErrorHandler("Invalid username or password", 401));
    }

    res.cookie(COOKIE_NAME, createToken(user.id), {
      ...cookieOptions,
      maxAge: tokenExpiry * 1000, // milliseconds
    });
    res
      .status(200)
      .json({ success: true, message: "Logged In Successfully", user });
  } catch (error) {
    return next(error);
  }
};

export const logout = (req: Request, res: Response) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.status(200).json({ success: true, message: "Logged Out Successfully" });
};

export const getMe = (req: Request, res: Response) => {
  res.status(200).json({ success: true, user: req.user });
};
