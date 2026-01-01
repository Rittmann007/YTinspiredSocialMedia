const user = require("../models/user.model")
const ApiError = require("../utils/ApiError")
const jwt = require("jsonwebtoken")

// in the quest of logging out our user , we need the user access in the req
async function verifyjwtMiddleware(req,res,next) {
   try {
     const token = req.cookies?.accesstoken || 
     req.header("Authorization")?.replace("Bearer ","") // this part for mobile app interface
 
     if (!token) {
         throw new ApiError(401,"unauthorized request")
     }
 
     const decodedtoken = jwt.verify(token,process.env.ACCESS_TOKEN_SECRET)
 
     if (!decodedtoken) {
         throw new ApiError(401,"unauthorized request")
     }
 
     const founduser = await user.findById(decodedtoken._id).
     select("-password -refreshToken")
 
     if (!founduser) {
         throw new ApiError(401, "Invalid Access token")
     }
 
     req.user = founduser // .user is a new object we're adding, can be of any name
     next()
   } catch (error) {
    throw new ApiError(401, error?.message||"unauthorized request")
   }

}

module.exports = verifyjwtMiddleware