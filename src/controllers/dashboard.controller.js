import { Video } from "../models/video.model.js";
import { Subscription } from "../models/subscription.model.js";
import { asyncHandler } from "../utility/asyncHandler.js";

const getChannelStats = asyncHandler(async (req, res) => {
  const subscribers = await Subscription.find({ channel: req.user._id }).select(
    "subscriber",
  );

  const videos = await Video.find({ owner: req.user._id }).select("_id views");

  const subscribersCount = subscribers.length;
  const totalVideos = videos.length;

  const totalViews = videos.reduce((sum, video) => sum + video.views, 0);

  return res.status(200).json(
    new ApiResponse(200, "Channel stats fetched successfully!", {
      subscribersCount,
      totalVideos,
      totalViews,
    }),
  );
});

const getChannelVideos = asyncHandler(async (req, res) => {
  // TODO: Get all the videos uploaded by the channel
  const videos = await Video.find({ owner: req.user._id })
    .select("title thumbnail duration views createdAt")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, "Channel videos fetched successfully!", videos));
});

export { getChannelStats, getChannelVideos };
