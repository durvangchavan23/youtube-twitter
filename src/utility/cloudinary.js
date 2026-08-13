import { v2 as cloudinary } from "cloudinary";
import chalk from "chalk";
import fs from "fs";

export const uploadOnCloudinary = async function (localFilePath) {
  if(!localFilePath) return null;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  try {
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto",
    });

    console.log(
      chalk.green(
        `Successfully uploaded file to cloudinary. Cloudinary url ${chalk.yellowBright(response.url)}`,
      ),
    );
    return response;
  } catch (error) {
    console.error(
      chalk.redBright("Error uploading image to cloudinary", error.message),
    );
    throw error;
  } finally {
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }
  }
};
