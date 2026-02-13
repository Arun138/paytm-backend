import { Router } from "express";
import { authMiddleware } from "../middlewares.js";
import { Accounts } from "../schema.js";
import mongoose from "mongoose";

const accountRouter = Router();

accountRouter.get("/balance", authMiddleware, async (req, res) => {
  let account = await Accounts.findOne({ userId: req.userId as string });
  
  if (!account) {
    account = await Accounts.create({
      userId: String(req.userId),
      balance: Math.floor(Math.random() * 10000),
    });
  }

  return res.status(200).json({ balance: account.balance });
});


// Types for Balance()
interface account {
  userId: mongoose.Types.ObjectId;
  balance: number;
}

interface TransferRequest {
  userId: string;
  body: {
    amount: number;
    to: string;
  };
}

interface TransferResult {
  success: boolean;
  message: string;
}

async function transfer(req: TransferRequest): Promise<TransferResult> {
  // start transactions in database

  const session: mongoose.ClientSession = await mongoose.startSession();

  session.startTransaction();

  const { amount, to } = req.body;

  try {
    // Fetch the accounts within the transaction
    const senderAccount: account | null = await Accounts.findOne({
      userId: req.userId,
    }).session(session);
    // .session(session) --> WITHOUT session - reads OLD data (Still shows original balance before update) . WITH session - reads NEW data ( Shows updated balance , including uncommitted changes)
    // Reads within a transaction get a consistent snapshot of the data at the transaction start time, preventing issues like:
    //      - Dirty reads: Reading uncommitted data from other transactions
    //      - Non-repeatable reads: Getting different results when reading the same document twice
    //      - Phantom reads: New documents appearing between reads

    if (!senderAccount) {
      await session.abortTransaction();

      return { success: false, message: "Your account couldn't be found !" };
    }

    if (senderAccount.balance < amount) {
      await session.abortTransaction();
      return { success: false, message: "Insufficient balance " };
    }

    const receiverAccount: account | null = await Accounts.findOne({
      userId: to,
    }).session(session);

    if (!receiverAccount) {
      await session.abortTransaction();
      return {
        success: false,
        message: "Receiver account could not be fornd!",
      };
    }

    // Perform the transfer
    await Accounts.updateOne(
      { userId: req.userId },
      { $inc: { balance: -amount } },
    ).session(session);

    await Accounts.updateOne(
      { userId: to },
      { $inc: { balance: amount } },
    ).session(session);

    // .session(session) --> It updates account balance (not yet committed) . WITHOUT session - reads OLD data (Still shows original balance before update) . WITH session - reads NEW data ( Shows updated balance , including uncommitted changes)
    // Without .session(session): Another transaction could modify the balance between your findOne and updateOne, causing race conditions.With .session(session): MongoDB ensures all operations see a consistent view of the data.

    // Commit the transaction
    await session.commitTransaction();
    return { success: true, message: "Amount transferred" };
  } catch (error) {
    await session.abortTransaction();
    return { success: false, message: "Transactrion failed:" + error };
  } finally {
    session.endSession();
  }
}

// async function transfer(req) {
//     // using transactions in database
//     const session = await mongoose.startSession()

//     session.startTransaction()
//     const {amount , to} = req.body

//     // Fetch the accounts within the transaction
//     const account = await Accounts.findOne({userId:req.userId})

//     if (!account) {
//         await session.abortTransaction()
//         console.log("Your account couldn't be found !");
//         return ;
//     }

//     if (account.balance < amount) {
//         await session.abortTransaction()
//         console.log('Insufficient balance !');
//         return;
//     }

//     const toAccount = await Accounts.findOne({userId:to})
//     if (!toAccount) {
//         await session.abortTransaction()
//         console.log('Invalid receiver account ');
//         return
//     }

//     // Perform the transfer
//     await Accounts.updateOne({userId:req.userId},{$inc:{balance:-amount}}).session(session)
//     await Accounts.updateOne({userId:to},{$inc:{balance:amount}}).session(session)

//     // Commit the transfer
//     await session.abortTransaction()
//     console.log("Done");

// }

// When we call the transfer() twice for the same sender, it will stuck the request. It calls transfer() on the same account ~almost concurrently.  Because of the async nature, same thread will execute both operations, then it will halt the execution with an exeption:" MongoServerError: WriteConflict error: this operaiooperation conflicted with another operation ."

// transfer({
//   userId: "65ac44e10ab2ec750ca666a5",
//   body: {
//     to: "65ac44e40ab2ec750ca666aa",
//     amount: 100,
//   },
// });

// transfer({
//   userId: "65ac44e10ab2ec750ca666a5",
//   body: {
//     to: "65ac44e40ab2ec750ca666aa",
//     amount: 100,
//   },
// });

accountRouter.post("/transfer", authMiddleware, async (req, res) => {
  const { to, amount } = req.body;
  console.log('from transfer');
  
  try {
    const result = await transfer({
      userId: req.userId as string,
      body: { to: to, amount: amount },
    });
    const statusCode = result.success ? 200 : 400;
    return res.status(statusCode).json({ message: result.message });
  } catch (error) {
    return res.status(500).json({ message: "Server error | " + error });
  }
});

export { accountRouter };
