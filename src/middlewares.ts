import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "./config.js";

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token = req.headers.authorization?.split(" ")[1];

  try {
    const decoded = jwt.verify(token as string, JWT_SECRET);

    if (decoded) {
      if (typeof decoded === "string") {
        return res.status(403).json({ message: "You are not logged in !" });
      }

      req.userId = decoded.id;
      next();
    } else {
      return res.status(403).json({ message: "You are not logged in !" });
    }
  } catch (error) {
    return res.status(500).json("Server error | " + error);
  }
}

// above code:

// const validateJWT = (req: Request, res: Response, next: NextFunction) => {
//   const token = req.get("authorization");

//   if (!token) {
//     return res.status(403).json({ message: "Token could not be found!" });
//   }

//   try {
//     const decoded = jwt.verify(token, env.JWT_SECRET);

//     if (typeof decoded !== "object" || !decoded.id) {
//       return res.status(403).json({ message: "Invalid token!" });
//     }

//     req.userID = decoded.id;
//     next();
//   } catch (err) {
//     return res.status(401).json({ message: "JWT verification failed" });
//   }
// };
