import mongoose from "mongoose";
import { DB_NAME } from "../constant.js";
import chalk from "chalk";

export async function connectDB() {
  try {
    const connectionInstace = await mongoose.connect(
      `${process.env.MONGODB_URI}/${DB_NAME}`,
    );

    console.log(chalk.blueBright.bold(`\nMongoDB connected successfully\nConnection Host: ${chalk.yellowBright(connectionInstace.connection.host)}\n`));
  } catch (error) {
    console.error(chalk.redBright.bold("Error connectiong to the Databse", chalk.yellowBright(error.message)));
    process.exit(1);
  }
}
