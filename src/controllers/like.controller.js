import { Like } from "../models/like.model.js";
import { ApiResponse } from "../utility/apiResponse.js";
import { asyncHandler } from "../utility/asyncHandler.js";

const toggleVideoLike = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  //TODO: toggle like on video

  const like = await Like.findOneAndDelete({
    video: videoId,
    likedBy: req.user._id,
  });

  if (like) {
    return res
      .status(200)
      .json(new ApiResponse(200, "Unliked the video successfully!", like));
  }

  const newLike = new Like({
    video: videoId,
    likedBy: req.user._id,
  });

  await newLike.save();

  const createdLike = newLike.toObject();

  delete createdLike.comment;
  delete createdLike.tweet;

  return res
    .status(201)
    .json(new ApiResponse(201, "Video liked successfully!", createdLike));
});

const toggleCommentLike = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  //TODO: toggle like on comment

  const like = await Like.findOneAndDelete({
    comment: commentId,
    likedBy: req.user._id,
  });

  if (like) {
    return res
      .status(200)
      .json(new ApiResponse(200, "Unliked the comment successfully!", like));
  }

  const newLike = new Like({
    comment: commentId,
    likedBy: req.user._id,
  });

  await newLike.save();

  const createdLike = newLike.toObject();

  delete createdLike.tweet;
  delete createdLike.video;

  return res
    .status(201)
    .json(new ApiResponse(201, "Comment liked successfully!", createdLike));
});

const toggleTweetLike = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;
  //TODO: toggle like on tweet

  const like = await Like.findOneAndDelete({
    tweet: tweetId,
    likedBy: req.user._id,
  });

  if (like) {
    return res
      .status(200)
      .json(new ApiResponse(200, "Unliked the tweet successfully!", like));
  }

  const newLike = new Like({
    tweet: tweetId,
    likedBy: req.user._id,
  });

  await newLike.save();

  const createdLike = newLike.toObject();

  delete createdLike.video;
  delete createdLike.comment;

  return res
    .status(201)
    .json(new ApiResponse(201, "Tweet liked successfully!", createdLike));
});

const getLikedVideos = asyncHandler(async (req, res) => {
  //TODO: get all liked videos
  const likedVideos = await Like.find({
    likedBy: req.user._id,
    video: { $ne: null },
  })
    .populate({
      path: "video",
      select: "title thumbnail duration videoFile owner",
      populate: {
        path: "owner",
        select: "username email avatar",
      },
    })
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Liked videos fetched successfully!", likedVideos),
    );
});

export { toggleCommentLike, toggleTweetLike, toggleVideoLike, getLikedVideos };
