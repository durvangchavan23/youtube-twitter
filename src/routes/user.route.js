import { Router } from "express";
import { upload } from "../middlewares/upload.middleware.js";
import {
  changePassword,
  getCurrentUser,
  getUserChannelProfile,
  getWatchHistory,
  logout,
  signIn,
  signUp,
  updateAccountDetails,
  updateAvatar,
  updateCoverImage,
} from "../controllers/user.controller.js";
import { auth } from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/sign-up").post(
  upload.fields([
    {
      name: "avatar",
      maxCount: 1,
    },
    {
      name: "coverImage",
      maxCount: 1,
    },
  ]),
  signUp,
);

router.route("/sign-in").post(signIn);
router.route("/logout").post(auth, logout);
router.route("/current-user").get(auth, getCurrentUser);
router.route("/update-password").patch(auth, changePassword);
router.route("/update-details").patch(auth, updateAccountDetails);
router
  .route("/update-avatar")
  .patch(auth, upload.single("avatar"), updateAvatar);
router
  .route("/update-coverImage")
  .patch(auth, upload.single("coverImage"), updateCoverImage);

router.route("/channel/:username").get(auth, getUserChannelProfile);
router.route("/watch-history").get(auth, getWatchHistory);

export default router;
