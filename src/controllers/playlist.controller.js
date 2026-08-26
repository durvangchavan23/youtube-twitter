import mongoose from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { Video } from "../models/video.model.js";
import { ApiError } from "../utility/apiError.js";
import { ApiResponse } from "../utility/apiResponse.js";
import { asyncHandler } from "../utility/asyncHandler.js";

const createPlaylist = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  if (!name?.trim()) {
    throw new ApiError(400, "Playlist name is required!");
  }

  if (!description?.trim()) {
    throw new ApiError(400, "Playlist description is required!");
  }

  const playlist = await Playlist.findOne({
    name: name.toLowerCase().trim(),
    owner: req.user._id,
  });

  if (playlist) {
    throw new ApiError(400, "Playlist with same name already exists!");
  }

  const newPlaylist = new Playlist({
    name: name.toLowerCase().trim(),
    description: description?.trim() || "",
    owner: req.user._id,
  });

  await newPlaylist.save();

  return res
    .status(201)
    .json(new ApiResponse(201, "Playlist created successfully!", newPlaylist));
});

const getUserPlaylists = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!userId) {
    throw new ApiError(400, "User id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, "Invalid user id!");
  }

  const playlists = await Playlist.find({ owner: userId })
    .select("-description -videos")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, "Playlists fetched successfully!", playlists));
});

const getPlaylistById = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  if (!playlistId) {
    throw new ApiError(400, "Playlist id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(playlistId)) {
    throw new ApiError(400, "Invalid playlist id!");
  }

  const playlist = await Playlist.findById(playlistId)
    .populate("owner", "username email avatar")
    .populate({
      path: "videos",
      select: "title thumbnail videoFile description duration owner",
      populate: {
        path: "owner",
        select: "username email avatar",
      },
    });

  if (!playlist) {
    throw new ApiError(404, "Playlist not found!");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Playlist fetched successfully!", playlist));
});

const addVideoToPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, videoId } = req.params;

  if (!playlistId) {
    throw new ApiError(400, "Playlist id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(playlistId)) {
    throw new ApiError(400, "Invalid playlist id!");
  }

  if (!videoId) {
    throw new ApiError(400, "Video id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new ApiError(400, "Invalid video id!");
  }

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found!");
  }

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to modify this playlist!");
  }

  const video = await Video.exists({ _id: videoId, isPublished: true });

  if (!video) {
    throw new ApiError(404, "Video not found!");
  }

  const existingVideo = playlist.videos.find(
    (id) => id.toString() === videoId.toString(),
  );

  if (existingVideo) {
    throw new ApiError(400, "Video already exists in the playlist!");
  }

  playlist.videos.push(new mongoose.Types.ObjectId(videoId));

  await playlist.save();

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        "Video added to the playlist successfully!",
        playlist,
      ),
    );
});

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, videoId } = req.params;

  if (!playlistId) {
    throw new ApiError(400, "Playlist id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(playlistId)) {
    throw new ApiError(400, "Invalid playlist id!");
  }

  if (!videoId) {
    throw new ApiError(400, "Video id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(videoId)) {
    throw new ApiError(400, "Invalid video id!");
  }

  const playlist = await Playlist.findById(playlistId);

  if (!playlist) {
    throw new ApiError(404, "Playlist not found!");
  }

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to modify this playlist!");
  }

  if (!playlist.videos.length) {
    throw new ApiError(400, "There are no videos in the playlist!");
  }

  const videoExists = playlist.videos.find(
    (id) => id.toString() === videoId.toString(),
  );

  if (!videoExists) {
    throw new ApiError(404, "Video does not exist in the playlist.");
  }

  playlist.videos = playlist.videos.filter(
    (id) => id.toString() !== videoId.toString(),
  );

  await playlist.save();

  return res
    .status(200)
    .json(new ApiResponse(200, "Video deleted from the playlist", playlist));
});

const deletePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;

  if (!playlistId) {
    throw new ApiError(400, "Playlist id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(playlistId)) {
    throw new ApiError(400, "Invalid playlist id!");
  }

  const playlist = await Playlist.findOne({
    _id: playlistId,
  });

  if (!playlist) {
    throw new ApiError(404, "Playlist not found!");
  }

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to modify this playlist!");
  }

  await playlist.deleteOne();

  return res
    .status(200)
    .json(new ApiResponse(200, "Playlist deleted successfully!", playlist));
});

const updatePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  const { name, description } = req.body;

  if (!playlistId) {
    throw new ApiError(400, "Playlist id is required!");
  }

  if (!mongoose.Types.ObjectId.isValid(playlistId)) {
    throw new ApiError(400, "Invalid playlist id!");
  }

  const playlist = await Playlist.findOne({
    _id: playlistId,
    owner: req.user._id,
  });

  if (!playlist) {
    throw new ApiError(404, "Playlist not found!");
  }

  if (name !== undefined) {
    if (!name.trim()) {
      throw new ApiError(400, "Playlist name cannot be empty!");
    }

    const existingName = await Playlist.findOne({
      owner: req.user._id,
      name: name.trim().toLowerCase(),
      _id: { $ne: playlistId },
    });

    if (existingName) {
      throw new ApiError(
        400,
        `Playlist name ${name.trim().toLowerCase()} is already in use!`,
      );
    }

    playlist.name = name.trim().toLowerCase();
  }

  if (description !== undefined) {
    playlist.description = description.trim();
  }

  await playlist.save();

  return res
    .status(200)
    .json(new ApiResponse(200, "Playlist updated successfully!", playlist));
});

export {
  createPlaylist,
  getUserPlaylists,
  getPlaylistById,
  addVideoToPlaylist,
  removeVideoFromPlaylist,
  deletePlaylist,
  updatePlaylist,
};
