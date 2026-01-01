var express = require('express');
var router = express.Router();
const {registerUser, loginUser, logoutUser, refreshAccessToken, ChangeCurrentPassword,
     getCurrentUser, updateAccountDetails, updateUserAvatarImage, updateUserCoverImage,
      getUserChannelProfile, getWatchHistory} = require("../controllers/user.controller.js")
const upload = require("../middlewares/multer.middleware.js");
const verifyjwtMiddleware = require('../middlewares/auth.middleware.js');

/* GET users listing. */
router.post('/register',
     upload.fields([
        {
            name: "avatar",
            maxCount: 1
        }, 
        {
            name: "coverImage",
            maxCount: 1
        }
]) ,
registerUser);

router.post("/login", loginUser)

router.post("/logout", verifyjwtMiddleware ,logoutUser)

router.post("/refresh-token", refreshAccessToken)

router.post("/change-password",verifyjwtMiddleware,ChangeCurrentPassword)

router.get("/current-user",verifyjwtMiddleware,getCurrentUser)

router.patch("/update-account",verifyjwtMiddleware,updateAccountDetails)

router.patch("/update-avatar",verifyjwtMiddleware,upload.single("avatar"),updateUserAvatarImage)

router.patch("/update-coverimage",verifyjwtMiddleware,upload.single("coverImage"),updateUserCoverImage)

router.get("/c/:username",verifyjwtMiddleware,getUserChannelProfile)

router.get("/history",verifyjwtMiddleware,getWatchHistory)


module.exports = router;
