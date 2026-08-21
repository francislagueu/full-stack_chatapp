import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    profilePic: {
      type: String,
      default: "",
    },
    username: {
        type: String,
        maxlength: 20,
        required: false,
    }  ,
    bio: {
        type: String,
        maxlength: 100,
        required: false,
      }
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
