import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { IUser, IUserMethods } from "../types.js";

type TUserModel = mongoose.Model<IUser, {}, IUserMethods>;

const userSchema = new mongoose.Schema<IUser, TUserModel, IUserMethods>(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minLength: [8, "Password must be at least 8 characters long"],
      select: false, // password is returned only when it is asked for
    },
    role: {
      type: String,
      enum: ["viewer", "operator", "admin"],
      required: [true, "Role is required"],
    },
  },
  {
    timestamps: true,
  }
);

// hash password
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 10);
});

// compare password
userSchema.methods.comparePassword = async function (enteredPassword: string) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Only these fields are sent to the user, so password can not be sent by mistake
userSchema.set("toJSON", {
  transform: (document, { username, role }) => ({ username, role }),
});

export default mongoose.model<IUser, TUserModel>("User", userSchema);
