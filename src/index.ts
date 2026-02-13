import { app } from "./app.js";
import { connectDB } from "./db.js";

connectDB()
  .then(() => {
    app.listen(3000, () => {
      console.log("Node server is running on port 3000");
      console.log("Server link: http://localhost:3000/");
    });
  })
  .catch((error) => {
    console.log("Node server couldn't be started | Error: ", error);
  });
