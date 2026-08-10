import dotenv from "dotenv";
import { app } from "./app.js";
import chalk from "chalk";

dotenv.config({
  path: "./.env",
});

app.listen(process.env.PORT, (req, res) => {
  console.log(chalk.greenBright.bold(`\nApp running on port: ${process.env.PORT}\n`));
});
