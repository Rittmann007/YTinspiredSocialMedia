const ApiError = require("../utils/ApiError")
const ApiResponse = require("../utils/ApiResponse.js")
const user = require("../models/user.model")
const UploadOnCloudinary = require("../utils/cloudinary.js")
const jwt = require("jsonwebtoken")
const { default: mongoose } = require("mongoose")

async function generateToken(userid) {  // video said that we're gonna generate tokens frequently so..
   try {
      const finduser = await user.findById(userid)

      const accesstoken = finduser.generateAccessToken()
      const refreshtoken = finduser.generateRefreshToken()

      finduser.refreshToken = refreshtoken
      await finduser.save({validateBeforeSave: false}) // tells not to validate while
                                                       // saving refresh token

      return {accesstoken,refreshtoken}

   } catch (error) {
      throw new ApiError(500,"something went wrong")
   }
}

async function registerUser(req,res) {
   //1. get user details from frontend
   //2. validation - not empty
   //3. check if user already exists: username , email
   //4. check for images, check for avatar
   //5. upload them to cloudinary, avatar
   //6. create user object - create entry in db
   //7. remove password and refresh token field from response
   //8. check for user creation
   //9. return response

// 1   
   const {username,email,fullname,password} = req.body;

// 2
   if (
      [username,email,fullname,password].some((field)=> field?.trim() === "") // advanced syntax
                                                                              // if out of all fields atleast one is empty after
                                                                              // trimming, then throw error
   ) {
      throw new ApiError(400,"All fields are required")
   } 

   const existeduser = await user.findOne({
      $or: [{username},{email}]     // used "or" operator to find user with username or email
   })
   
   if (existeduser) {
      throw new ApiError(409,"user with email or username already exists")
   }

// 4
   const avatarLocalPath = req.files?.avatar[0]?.path; // chaining every field optionally
   const CoverImageLocalPath = req.files?.coverImage?.[0]?.path; 
   
   if (!avatarLocalPath) {
      throw new ApiError(400,"avatar image is requiredp")
   }

// 5
   const avatar = await UploadOnCloudinary(avatarLocalPath);
   const coverImage = await UploadOnCloudinary(CoverImageLocalPath);   

   if (!avatar) {
      throw new ApiError(400,"avatar image is required")
   }

// 6
   const userResponse = await user.create({ 
      username: username.toLowerCase(),
      email,
      fullname,
      password,
      avatar: avatar.url,
      coverImage: coverImage?.url || ""
   })   

// 7
   const createduser = await user.findById(userResponse._id).select(
      "-password -refreshToken"
   ) 

// 8
   if (!createduser) {
      throw new ApiError(500,"something went wrong while registering the user")
   }

// 9
   return res.status(201).json(
      new ApiResponse(200,createduser,"user registered successfully")
   )   
}

async function loginUser(req,res) {
   //1. req.body --> data
   //2. username or email based
   //3. find the user
   //4. password check
   //5. access token and refresh token generate
   //6. send cookie

   // 1.
   const {username,password} = req.body;
   
   // 2.
   if (!username) {
      throw new ApiError(400,"username is required");
   }
   
   // 3.
   const founduser = await user.findOne({username})
   
   if (!founduser) {
      throw new ApiError(404,"user is not registered")
   }
   
   // 4.
   const ispasswordvalid = await founduser.isPasswordCorrect(password) // the methods we created in usermodel
                                                                       // is not available in the "user" model
                                                                       // it is available in the returned
                                                                       // founduser instance
   if (!ispasswordvalid) {
      throw new ApiError(401,"invalid user credentials")
   }                           
   
   // 5.
   const {accesstoken,refreshtoken} = await generateToken(founduser._id)

   const loggedinuser = await user.findById(founduser._id).select(  // optional query (to get the user with refresh token)
      "-password -refreshToken"                            // can modify the "founduser" too
   )

   // 6.
   const options = {
      httpOnly: true,
      secure: true
   }

   return res
   .status(200)
   .cookie("accesstoken", accesstoken , options) // setting the cookies
   .cookie("refreshtoken" , refreshtoken , options)
   .json(
      new ApiResponse(
         200,
         {
            user: loggedinuser,accesstoken,refreshtoken
         },
         "user logged in successfully"
      )
   )

}

async function logoutUser(req,res) {
   await user.findByIdAndUpdate( // just to delete refreshtoken from db
      req.user._id,
      {
         $set: {
            refreshToken: undefined
         }
      },
      {
         new: true
      }
   )
const options = {
      httpOnly: true,
      secure: true
   }

   return res     // clearing all the cookies
   .status(200)
   .clearCookie("accesstoken",options)
   .clearCookie("refreshtoken",options)
   .json(new ApiResponse(200,{},"user logged out"))

}

// i'm ⭐
async function refreshAccessToken(req,res) {

   // verification steps
   const incomingRefreshToken = req.cookies.refreshtoken || req.body.refreshtoken

   if (!incomingRefreshToken) {
      throw new ApiError(401,"unauthorized request")
   }

   const decodedtoken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
   )

   if (!decodedtoken) {
         throw new ApiError(401,"unauthorized request")
   }

   const founduser = await user.findById(decodedtoken._id)

   if (!founduser) {
      throw new ApiError(401,"unauthorized request")
   }

   if (incomingRefreshToken !== founduser.refreshToken) {
      throw new ApiError(401,"refresh token is expired or used")
   }
   
   // real work the function is made for
   const options = {
      httpOnly: true,
      secure: true
   }

  const {accesstoken,newrefreshtoken} = await generateToken(founduser._id)

  return res
   .status(200)
   .cookie("accesstoken", accesstoken , options) // setting the cookies
   .cookie("refreshtoken" , newrefreshtoken , options)
   .json(
      new ApiResponse(
         200,
         {
            accesstoken,refreshtoken: newrefreshtoken
         },
         "Access token refreshed"
      )
   )

}

async function ChangeCurrentPassword(req,res) {
   const {oldpassword,newpassword} = req.body

   const founduser = await user.findById(req.user._id)

   const ispasswordcorrect = await founduser.isPasswordCorrect(oldpassword)

   if (!ispasswordcorrect) {
      throw new ApiError(400,"invalid old password")
   }

   founduser.password = newpassword
   await user.save({validateBeforeSave: false})

   return res
   .status(200)
   .json(
      new ApiResponse(200,{},"password changed successfully")
   )
}

async function getCurrentUser(req,res) {
   return res
   .status(200)
   .json(
      new ApiResponse(200,req.user,"current user fetched successfully")
   )
}

async function updateAccountDetails(req,res) {
   const {fullname,email} = req.body

   if (!fullname || !email) {
      throw new ApiError(400,"all fields are required")
   }

   const founduser = await user.findByIdAndUpdate(
      req.user?._id,
      {
         $set: {
            fullname,
            email
         }
      },
      {new: true}
   ).select("-password")

   return res
   .status(200)
   .json(
      new ApiResponse(200,user,"Account details updated successfully")
   )
}

async function updateUserAvatarImage(req,res) {
   const AvatarImageLocalPath = req.file?.path

   if (!AvatarImageLocalPath) {
      throw new ApiError(400,"Avatar image is missing")
   }
   
   const avatarImageUrl = await UploadOnCloudinary(AvatarImageLocalPath)

   if (!avatarImageUrl) {
      throw new ApiError(500, "error while uploading file")
   }

   const founduser = await user.findByIdAndUpdate(
      req.user?._id,
      {
         $set: {
            avatar: avatarImageUrl
         }
      },
      {
         new: true
      }
   ).select("-password")

   return res
   .status(200)
   .json(
      new ApiResponse(200,founduser,"avatar image updated successfully")
   )

}

async function updateUserCoverImage(req,res) {
   const CoverImageLocalPath = req.file?.path

   if (!CoverImageLocalPath) {
      throw new ApiError(400,"Cover image is missing")
   }
   
   const coverImageUrl = await UploadOnCloudinary(CoverImageLocalPath)

   if (!coverImageUrl) {
      throw new ApiError(500, "error while uploading file")
   }

   const founduser = await user.findByIdAndUpdate(
      req.user?._id,
      {
         $set: {
            coverImage: coverImageUrl
         }
      },
      {
         new: true
      }
   ).select("-password")

   return res
   .status(200)
   .json(
      new ApiResponse(200,founduser,"cover image updated successfully")
   )

}

// getting subscribercount or subscribedto count and if the channel is subscribed by current user
async function getUserChannelProfile(req,res) {
   const {username} = req.params

   if (!username?.trim()) {
      throw new ApiError(400,"username is missing")
   }

   const channel = await user.aggregate([
      {
         $match: {
            username: username?.toLowerCase()
         }
      },
      {
         $lookup: { // finding subscribers
            from: "subscriptions",
            localField: "_id",
            foreignField: "channel",
            as: "subscribers"
         }
      },
      {
         $lookup: { // finding subscribed to
            from: "subscriptions",
            localField: "_id",
            foreignField: "subscriber",
            as: "subscribedTo"
         }
      },
      {
         $addFields: { // adding these fields in our userschema
            subscribersCount: {
               $size: "$subscribers"
            },
            subscribedToCount: {
               $size: "$subscribedTo"
            },
            isSubscribed: {
               $cond: {
                  if: {$in: [req.user?._id,"$subscribers.subscriber"]},
                  then: true,
                  else: false
               }
            }
         }
      },
      {
         fullname: 1,
         username: 1,
         subscribersCount: 1,
         subscribedToCount: 1,
         isSubscribed: 1,
         avatar: 1,
         coverImage: 1,
         email: 1
      }
   ])

   if (!channel?.length) {
      throw new ApiError(404,"channel does not exists")
   }

   return res
   .status(200)
   .json(
      new ApiResponse(200,channel[0],"user channel fetched successfully")
   )
}

async function getWatchHistory(req,res) {
   const founduser = await user.aggregate([
      {
         $match: {
            _id: new mongoose.Types.ObjectId(req.user._id)
         }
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
                              fullname: 1,
                              username: 1,
                              avatar: 1
                           }
                        }
                     ]
                  }
               },
               {
                  $addFields: {
                     owner: {
                        $first: "$owner"
                     }
                  }
               }
            ]
         }
      }
   ])

   return res.status(200)
   .json(
      new ApiError(
         200,
         user[0].watchHistory,
         "watch history fetched successfully"
      )
   )
}

module.exports = {
   registerUser,
   loginUser,
   logoutUser,
   refreshAccessToken,
   ChangeCurrentPassword,
   getCurrentUser,
   updateAccountDetails,
   updateUserAvatarImage,
   updateUserCoverImage,
   getUserChannelProfile,
   getWatchHistory
}