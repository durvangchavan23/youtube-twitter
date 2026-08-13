import { ApiError } from "../utility/apiError.js";
import { ApiResponse } from "../utility/apiResponse.js";
import { asyncHandler } from "../utility/asyncHandler.js";
import { Comment } from "../models/comment.model.js";

const getVideoComments = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const pages = Number(page);
  const limits = Number(limit);

  let skip = (pages - 1) * limits;

  const comments = await Comment.find({ video: videoId })
    .select("content owner createdAt")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limits)
    .populate("owner", "username email avatar coverImage");

  return res
    .status(200)
    .json(new ApiResponse(200, "Comments fetched successfully!", comments));
});

const addComment = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const { content } = req.body;

  if (!content?.trim()) {
    throw new ApiError(400, "Comment content is required!");
  }

  const comment = new Comment({
    content: content.trim(),
    video: videoId,
    owner: req.user._id,
  });

  await comment.save();

  return res
    .status(201)
    .json(new ApiResponse(201, "Comment created successfully!", comment));
});

const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.pramas;

  if (!commentId) {
    throw new ApiError(400, "Comment id is required!");
  }

  const { content } = req.body;

  if (!content?.trim()) {
    throw new ApiError(400, "Missing required field!");
  }

  const comment = await Comment.findOneAndUpdate(
    {
      _id: commentId,
      owner: req.user._id,
    },
    {
      $set: {
        content: content.trim(),
      },
    },
    {
      new: true,
    },
  );

  if (!comment) {
    throw new ApiError(404, "Comment not found or unauthorized!");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Comment updated successfully!", comment));
});

const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  if (!commentId) {
    throw new ApiError(400, "Comment id is required!");
  }

  const comment = await Comment.findOneAndDelete({
    _id: commentId,
    owner: req.user._id,
  });

  if (!comment) {
    throw new ApiError(404, "Comment not found or unauthorized!");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, "Comment deleted successfully!", comment));
});

export { getVideoComments, addComment, updateComment, deleteComment };
