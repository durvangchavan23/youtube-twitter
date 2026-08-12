import dotenv from "dotenv";
import { app } from "./app.js";
import chalk from "chalk";
import { connectDB } from "./db/db.js";

dotenv.config({
  path: "./.env",
});

connectDB()
  .then(() => {
    app.listen(process.env.PORT, (req, res) => {
      console.log(chalk.greenBright.bold(`App running on Port: ${chalk.yellowBright.bold(process.env.PORT)}\n`));
    });
  })
  .catch((error) => {
    console.error(chalk.redBright.bold("Error", chalk.yellowBright(error.message)));
  });
