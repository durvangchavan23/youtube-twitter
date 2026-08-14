import mongoose from "mongoose";
import { User } from "../models/user.model.js";
import { Video } from "../models/video.model.js";
import { ApiError } from "../utility/apiError.js";
import { ApiResponse } from "../utility/apiResponse.js";
import { asyncHandler } from "../utility/asyncHandler.js";
import { uploadOnCloudinary } from "../utility/cloudinary.js";

const getAllVideos = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, query, sortBy, sortType, userId } = req.query;
  //TODO: get all videos based on query, sort, pagination

  const pages = Number(page);
  const limits = Number(limit);

  if (pages < 1 || limits < 1) {
    throw new ApiError(400, "Page and limit must be positive numbers!");
  }

  const skip = (pages - 1) * limits;

  const filter = {};

  if (userId) {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new ApiError(400, "Invalid user id!");
    }

    filter.owner = userId;
  }

  if (query) {
    filter.$or = [
      { title: { $regex: query, $options: "i" } },
      { description: { $regex: query, $options: "i" } },
    ];
  }

  const sort = {};

  if (sortBy) {
    const allowedSortFields = ["createdAt", "views", "title"];

    if (sortBy && !allowedSortFields.includes(sortBy)) {
      throw new ApiError(400, "Invalid sort field!");
    }
    sort[sortBy] = sortType === "asc" ? 1 : -1;
  } else {
    sort.createdAt = -1;
  }

  const videos = await Video.find(filter).skip(skip).limit(limits).sort(sort);

  return res
    .status(200)
    .json(new ApiResponse(200, "Videos fetched successfully", videos));
});

const publishAVideo = asyncHandler(async (req, res) => {
  const { title, description } = req.body;

  if (!title?.trim() || !description?.trim()) {
    throw new ApiError(400, "Missing required fields!");
  }

  const videoLocalFile = req.files?.videoFile?.[0]?.path;
  const thumbnailLocalFile = req.files?.thumbnail?.[0]?.path;

  if (!videoLocalFile) {
    throw new ApiError(400, "Video file is required!");
  }

  if (!thumbnailLocalFile) {
    throw new ApiError(400, "Thumbnail file is required!");
  }

  const videoFile = await uploadOnCloudinary(videoLocalFile);
  const thumbnail = await uploadOnCloudinary(thumbnailLocalFile);

  if (!videoFile) {
    throw new ApiError(400, "Video upload on cloudinary failed!");
  }

  if (!thumbnail) {
    throw new ApiError(400, "Thumbnail upload on cloudinary failed!");
  }

  const newVideo = new Video({
    videoFile: videoFile.secure_url,
    thumbnail: thumbnail.secure_url,
    title: title.trim(),
    description: description.trim(),
    duration: videoFile.duration,
    owner: req.user._id,
  });

  await newVideo.save();

  return res
    .status(201)
    .json(new ApiResponse(201, "Video uploaded successfully!", newVideo));
});

const getVideoById = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new ApiError(400, "Video id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new ApiError(400, "Invalid video id!");
  }

  const video = await Video.findById(videoId);

  if (!video) {
    throw new ApiError(404, "Video not found!");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Video fetched successfully!", video));
});

const updateVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new ApiError(400, "Video id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new ApiError(400, "Invalid video id!");
  }

  const { title, description } = req.body;

  const video = await Video.findById(videoId);

  if (!video) {
    throw new ApiError(404, "Video not found!");
  }

  if (video.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized request!");
  }

  if (title !== undefined) {
    if (!title.trim()) {
      throw new ApiError(400, "Title cannot be empty!");
    }

    video.title = title.trim();
  }

  if (description !== undefined) {
    video.description = description.trim();
  }

  if (req.file) {
    const thumbnail = await uploadOnCloudinary(req.file.path);

    if (!thumbnail) {
      throw new ApiError(400, "Error uploading thumbnail to cloudinary!");
    }

    video.thumbnail = thumbnail.secure_url;
  }

  await video.save();

  return res
    .status(200)
    .json(new ApiResponse(200, "Video updated successfully!", video));
});

const deleteVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  //TODO: delete video

  if (!videoId) {
    throw new ApiError(400, "Video id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new ApiError(400, "Invalid video id!");
  }

  const deletedVideo = await Video.findOneAndDelete({
    _id: videoId,
    owner: req.user._id,
  });

  if (!deletedVideo) {
    throw new ApiError(404, "Video not found!");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Video deleted successfully!", deletedVideo));
});

const togglePublishStatus = asyncHandler(async (req, res) => {
  const { videoId } = req.params;

  if (!videoId) {
    throw new ApiError(400, "Video id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new ApiError(400, "Invalid video id!");
  }

  const video = await Video.findById(videoId);

  if (!video) {
    throw new ApiError(404, "Video not found!");
  }

  if (video.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Unauthorized request!");
  }

  video.isPublished = !video.isPublished;

  await video.save();

  return res
    .status(200)
    .json(new ApiResponse(200, "Video status toggled successfully!", video));
});

export {
  getAllVideos,
  publishAVideo,
  getVideoById,
  updateVideo,
  deleteVideo,
  togglePublishStatus,
};
