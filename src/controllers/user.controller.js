import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { ApiError } from "../utility/apiError.js";
import { ApiResponse } from "../utility/apiResponse.js";
import { asyncHandler } from "../utility/asyncHandler.js";
import { uploadOnCloudinary } from "../utility/cloudinary.js";

const generateAccessAndRefreshToken = async function (userId) {
  try {
    const user = await User.findById(userId);

    if (!user) throw new ApiError(404, "User not found!");

    const accessToken = await user.generateAccessToken();
    const refreshToken = await user.generateRefreshToken();

    if (!accessToken || !refreshToken) {
      throw new ApiError(
        400,
        "Something went wrong while generating access and refresh tokens.",
      );
    }

    user.refreshToken = refreshToken;
    await user.save();

    return { accessToken, refreshToken };
  } catch (error) {
    console.error("Error generating access and refresh tokens.", error.message);
    throw new ApiError(500, "Failed to generate access and refresh tokens.");
  }
};

export const signUp = asyncHandler(async (req, res) => {
  const { fullName, username, email, password } = req.body;

  if (
    [fullName, username, email, password].some((field) => field?.trim() === "")
  ) {
    throw new ApiError(400, "Missing required fields");
  }

  const existingUser = await User.findOne({
    $or: [
      { username: username.toLowerCase().trim() },
      { email: email.toLowerCase().trim() },
    ],
  });

  if (existingUser) {
    throw new ApiError(400, "User already exists!");
  }

  const avatarLocalPath = req.files?.avatar?.[0].path;
  let coverImagePath = null;

  if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar is required!");
  }

  const avatar = await uploadOnCloudinary(avatarLocalPath);
  if (!avatar.url) {
    throw new ApiError(400, "Error uploading on cloudinary");
  }

  if (
    req.files?.coverImage &&
    Array.isArray(req.files.coverImage) &&
    req.files.coverImage.length > 0
  ) {
    coverImagePath = req.files?.coverImage?.[0]?.path;
  }

  const coverImage = await uploadOnCloudinary(coverImagePath);

  const newUser = new User({
    username: username.toLowerCase().trim(),
    email: email.trim().toLowerCase(),
    fullName: fullName.trim(),
    password,
    avatar: avatar?.url,
    coverImage: coverImage?.url || "",
  });

  await newUser.save();

  const createdUser = newUser.toObject();

  delete createdUser.password;
  delete createdUser.refreshToken;

  return res
    .status(201)
    .json(new ApiResponse(201, "User registered successfully!", createdUser));
});

export const signIn = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    throw new ApiError(400, "Missing required fields!");
  }

  const user = await User.findOne({
    $or: [
      { username: identifier.toLowerCase().trim() },
      { email: identifier.toLowerCase().trim() },
    ],
  });

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  const isPasswordCorrect = await user.isPasswordCorrect(password);

  if (!isPasswordCorrect) throw new ApiError(400, "Invalid credentials!");

  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
    user._id,
  );

  const loggedInUser = user.toObject();

  delete loggedInUser.refreshToken;
  delete loggedInUser.password;

  const opts = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, opts)
    .cookie("refreshToken", refreshToken, opts)
    .json(new ApiResponse(200, "Logged in successfully!", loggedInUser));
});

export const logout = asyncHandler(async (req, res) => {
  const userId = req.user?._id;

  if (!userId) {
    throw new ApiError(401, "Unauthorized request!");
  }

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $unset: {
        refreshToken: 1,
      },
    },
    { new: true },
  );

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  const opts = {
    httpOnly: true,
    secure: true,
  };

  const loggedOutUser = user.toObject();

  delete loggedOutUser.refreshToken;
  delete loggedOutUser.password;

  return res
    .status(200)
    .clearCookie("accessToken", opts)
    .clearCookie("refreshToken", opts)
    .json(new ApiResponse(200, "Logged out successfully", loggedOutUser));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user?._id);

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  const currentUser = user.toObject();

  delete currentUser.refreshToken;
  delete currentUser.password;

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Current user fetched successfully!", currentUser),
    );
});

export const changePassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    throw new ApiError(400, "Missing required fields!");
  }

  if (oldPassword === newPassword) {
    throw new ApiError(400, "Old and new passwords are identical!");
  }

  const user = await User.findById(req.user?._id);

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);

  if (!isPasswordCorrect) {
    throw new ApiError(400, "Incorrect old password!");
  }

  user.password = newPassword;
  await user.save();

  return res
    .status(200)
    .json(new ApiResponse(200, "Password updated successfully"));
});

export const updateAccountDetails = asyncHandler(async (req, res) => {
  const { username, email, fullName } = req.body;

  const user = await User.findById(req.user?._id);

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  if (username?.trim() || email?.trim()) {
    const existingUser = await User.findOne({
      $or: [
        { username: username?.toLowerCase().trim() },
        { email: email?.toLowerCase().trim() },
      ],
      _id: { $ne: req.user._id },
    });

    if (existingUser) {
      throw new ApiError(400, "User with same credentials already exists");
    }
  }

  if (username?.trim()) {
    user.username = username.toLowerCase().trim();
  }

  if (email?.trim()) {
    user.email = email.toLowerCase().trim();
  }

  if (fullName?.trim()) {
    user.fullName = fullName.trim();
  }

  await user.save();

  const updatedUser = user.toObject();

  delete updatedUser.refreshToken;
  delete updatedUser.password;

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Account details updated successfully!",
        updatedUser,
      ),
    );
});

export const updateAvatar = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user?._id);

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  const avatarLocalPath = req.file?.path;

  const avatar = await uploadOnCloudinary(avatarLocalPath);

  if (!avatar) throw new ApiError(400, "Avatar file is required!");

  user.avatar = avatar.url;

  await user.save();

  const updatedUser = user.toObject();

  delete updatedUser.refreshToken;
  delete updatedUser.password;

  return res
    .status(200)
    .json(new ApiResponse(200, "Avatar updated successfully", updatedUser));
});

export const updateCoverImage = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user?._id);

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  const coverImageLocalPath = req.file?.path;

  if (!coverImageLocalPath) {
    throw new ApiError(400, "Cover Image file is required!");
  }

  const coverImage = await uploadOnCloudinary(coverImageLocalPath);

  if (coverImage) {
    throw new ApiError(400, "Failed to upload on cloudinary!");
  }

  user.coverImage = coverImage.url;

  await user.save();

  const updatedUser = user.toObject();

  delete updatedUser.refreshToken;
  delete updatedUser.password;

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Cover image updated successfully!", updatedUser),
    );
});

export const getUserChannelProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;

  if (!username) {
    throw new ApiError(400, "Username is required!");
  }

  const channel = await User.aggregate([
    {
      $match: {
        username: username.toLowerCase().trim(),
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "channel",
        as: "subscribers",
      },
    },
    {
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "subscriber",
        as: "subscribedTo",
      },
    },
    {
      $addFields: {
        subscribers: {
          $size: "$subscribers",
        },
        subscribedTo: {
          $size: "$subscribedTo",
        },
        isSubscribed: {
          $cond: {
            if: {
              $in: [
                new mongoose.Types.ObjectId(req.user._id),
                "$subscribers.subscriber",
              ],
            },
            then: true,
            else: false,
          },
        },
      },
    },
    {
      $project: {
        fullName: 1,
        username: 1,
        email: 1,
        avatar: 1,
        coverImage: 1,
        subscribers: 1,
        subscribedTo: 1,
        isSubscribed: 1,
      },
    },
  ]);

  if (!channel?.length) {
    throw new ApiError(404, "Channel not found!");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Channel info fetched successfully!", channel[0]),
    );
});

export const getWatchHistory = asyncHandler(async (req, res) => {
  const user = await User.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(req.user?._id),
      },
    },
    {
      $lookup: {
        from: "videos",
        localField: "watchHistory",
        foreignField: "_id",
        as: "watchHistory",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "owner",
              foreignField: "_id",
              as: "owner",
              pipeline: [
                {
                  $project: {
                    username: 1,
                    email: 1,
                    avatar: 1,
                    coverImage: 1,
                  },
                },
              ],
            },
          },
          {
            $addFields: {
              owner: {
                $first: "$owner",
              },
            },
          },
        ],
      },
    },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Watch history fetched successfully",
        user[0].watchHistory,
      ),
    );
});
