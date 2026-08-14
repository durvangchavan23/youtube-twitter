import mongoose from "mongoose";
import { ApiError } from "../utility/apiError.js";
import { ApiResponse } from "../utility/apiResponse.js";
import { asyncHandler } from "../utility/asyncHandler.js";
import { Subscription } from "../models/subscription.model.js";
import { User } from "../models/user.model.js";

const toggleSubscription = asyncHandler(async (req, res) => {
  const { channelId } = req.params;

  if (!channelId) {
    throw new ApiError(400, "Channel id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(channelId)) {
    throw new ApiError(400, "Invalid channel id!");
  }

  const channel = await User.exists({ _id: channelId });

  if (!channel) {
    throw new ApiError(404, "Channel not found!");
  }

  if (channelId === req.user._id.toString()) {
    throw new ApiError(400, "You cannot subscribe to yourself!");
  }

  const subscription = await Subscription.findOneAndDelete({
    channel: channelId,
    subscriber: req.user._id,
  });

  if (!subscription) {
    const newSubscription = new Subscription({
      channel: channelId,
      subscriber: req.user._id,
    });

    await newSubscription.save();

    return res
      .status(201)
      .json(new ApiResponse(201, "Subscribed successfully!", newSubscription));
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Unsubscribed to the channel successfully!",
        subscription,
      ),
    );
});

const getUserChannelSubscribers = asyncHandler(async (req, res) => {
  const { channelId } = req.params;

  if (!channelId) {
    throw new ApiError(400, "Channel id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(channelId)) {
    throw new ApiError(400, "Invalid channel id!");
  }

  const channel = await User.exists({ _id: channelId });

  if (!channel) {
    throw new ApiError(404, "Channel not found!");
  }

  const subscribers = await Subscription.find({ channel: channelId })
    .select("subscriber")
    .populate("subscriber", "username email avatar")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Channel subscribers list fetched successfully!",
        subscribers,
      ),
    );
});

const getSubscribedChannels = asyncHandler(async (req, res) => {
  const { subscriberId } = req.params;

  if (!subscriberId) {
    throw new ApiError(400, "Subscriber id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(subscriberId)) {
    throw new ApiError(400, "Invalid subscriber id!");
  }

  const subscriber = await User.exists({ _id: subscriberId });

  if (!subscriber) {
    throw new ApiError(404, "Subscriber not found!");
  }

  const channels = await Subscription.find({ subscriber: subscriberId })
    .select("channel")
    .populate("channel", "username email avatar")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Channels subscribed to fetched successfully!",
        channels,
      ),
    );
});

export { toggleSubscription, getUserChannelSubscribers, getSubscribedChannels };
