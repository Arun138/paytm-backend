import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../schema.js";
import { JWT_SECRET } from "../config.js";
import { authMiddleware } from "../middlewares.js";

const userRouter = Router();

const requiredDataFormat = z.object({
  username: z.string().min(3).max(15),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  password: z
    .string()
    .min(8)
    .max(20)
    .regex(/[a-z]/)
    .regex(/[A-Z]/)
    .regex(/\d/)
    .regex(/[!@#$%^&*]/),
});

userRouter.route("/signup").post(async (req, res) => {
  const parsed = requiredDataFormat.safeParse(req.body);

  if (!parsed.success) {
    return res
      .status(422)
      .json({ message: "Invalid data format !", error: parsed.error });
  }

  try {
    const { username, firstName, lastName, password } = parsed.data;
    const user = await User.findOne({ username });
    if (user) {
      return res.status(403).json({ message: "Username already exist!" });
    }
    bcrypt.hash(password, 10, async (error, hash) => {
      if (error) {
        return res
          .status(411)
          .json({ message: "Error during password hashing" });
      }
      if (hash) {
        await User.create({
          username,
          firstName,
          lastName,
          password: hash,
        });
        return res.status(200).json({ message: "User created" });
      } else {
        return res.status(411).json({ messae: "User could not be created!" });
      }
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error | " + error });
  }
});

userRouter.post("/signin", async (req, res) => {
  const requiredDataFormat = z.object({
    username: z.string().min(3).max(15),
    password: z.string().min(8).max(20),
  });

  const isDataCorrect = requiredDataFormat.safeParse(req.body);

  if (!isDataCorrect.success) {
    return res
      .status(403)
      .json({ message: "invalid data format!", error: isDataCorrect.error });
  }

  try {
    const { username, password } = req.body;
    const userExist = await User.findOne({ username });
    if (!userExist) {
      return res.status(411).json({ message: "User does not exist" });
    }

    bcrypt.compare(password, userExist?.password, (error, result) => {
      if (error) {
        return res
          .status(411)
          .json({ message: "Error during password comparing!" });
      }
      if (result) {
        const token = jwt.sign({ id: String(userExist._id) }, JWT_SECRET);
        return res.status(200).json({ token });
      } else {
        return res.status(411).json("Username and Password does not match");
      }
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error | " + error });
  }
});

userRouter.put("/update", authMiddleware, async (req, res) => {
  const updateSchema = requiredDataFormat.partial();

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(403)
      .json({ message: "Invalid data format ! ", error: parsed.error });
  }

  const updateData = parsed.data;

  if (updateData.password) {
    updateData.password = await bcrypt.hash(updateData.password, 10);
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.userId,
    { $set: updateData },
    { new: true, runValidators: true },
  );
  // Always use { new: true } to get the updated data.
  // $set --> This prevents accidental overwriting.
  // runValidators: true  --> Add this. Mongoose does NOT run schema validation on updates by default.

  if (!updatedUser) {
    return res.status(200).json({ message: "User couldn't be updated" });
  }
  return res.status(200).json({ message: "User updated", updatedUser });
});

userRouter.get("/bulk",authMiddleware,async (req, res) => {
  // the search mechanishm can still be optimized
  const query = (req.query.filter as string)?.trim() || ''
  // const query = String(req.query.filter)

  // if (!query) {
  //   return res.status(200).json({message:"No result found!"})
  // }

  const result = await User.find({
    $or: [
      { username: { $regex: query, $options: "i" } },
      { fullName: { $regex: query, $options: "i" } },
      { lastName: { $regex: query, $options: "i" } },
    ],
  }); //$options: "i" --> Means case-insensitive
  
  // db.users.createindex({
  //   username:"text",
  //   email:"text",
  //   bio:"text"
  // })

  // const result = await User.find({
  //   $text:{$search:query}
  // })
  
  // if (result.length === 0) {
  //   return res.status(200).json({message:"No result found!"})
  // }

  return res.status(200).json({result:result.map((e)=>({id:e._id,username:e.username,firstName:e.firstName,lastName:e.lastName}))})

});


export { userRouter };
