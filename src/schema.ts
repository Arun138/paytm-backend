import { Schema, model } from "mongoose";

const userSchema = new Schema({
  firstName: {
    type: String,
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 50,
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 50,
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minLength: 3,
    maxLength: 15,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    minLength: 8,
  },
});

const accountsSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  balance: {type:Number,default:10000},
});

const User = model("User", userSchema);
const Accounts = model("Accounts",accountsSchema)

export { User,Accounts };
