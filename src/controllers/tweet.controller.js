import mongoose from "mongoose";
import { Tweet } from "../models/tweet.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utility/apiError.js";
import { ApiResponse } from "../utility/apiResponse.js";
import { asyncHandler } from "../utility/asyncHandler.js";

const createTweet = asyncHandler(async (req, res) => {
  const { content } = req.body;

  if (!content?.trim()) {
    throw new ApiError(400, "Content is required!");
  }

  const newTweet = new Tweet({
    content: content.trim(),
    owner: req.user._id,
  });

  await newTweet.save();

  return res
    .status(201)
    .json(new ApiResponse(201, "Tweeted successfully", newTweet));
});

const getUserTweets = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!userId) {
    throw new ApiError(400, "User id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user id!");
  }

  const user = await User.exists({ _id: userId });

  if (!user) {
    throw new ApiError(404, "User not found!");
  }

  const tweets = await Tweet.find({ owner: userId })
    .select("-owner")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, "Tweets fetched successfully!", tweets));
});

const updateTweet = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;

  if (!tweetId) {
    throw new ApiError(400, "Tweet id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(tweetId)) {
    throw new ApiError(400, "Invalid tweet id!");
  }

  const { content } = req.body;

  if (!content?.trim()) {
    throw new ApiError(400, "Content is required!");
  }

  const updatedTweet = await Tweet.findOneAndUpdate(
    { _id: tweetId, owner: req.user._id },
    {
      $set: {
        content: content.trim(),
      },
    },
    {
      new: true,
    },
  ).select("-owner");

  if (!updatedTweet) {
    throw new ApiError(404, "Tweet not found!");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Tweet updated successfully!", updatedTweet));
});

const deleteTweet = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;

  if (!tweetId) {
    throw new ApiError(400, "Tweet id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(tweetId)) {
    throw new ApiError(400, "Invalid tweet id!");
  }

  const deletedTweet = await Tweet.findOneAndDelete({
    _id: tweetId,
    owner: req.user._id,
  });

  if (!deletedTweet) {
    throw new ApiError(404, "Tweet not found!");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Tweet deleted successfully!", deletedTweet));
});

export { createTweet, getUserTweets, updateTweet, deleteTweet };
