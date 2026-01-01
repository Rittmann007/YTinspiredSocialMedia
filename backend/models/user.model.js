const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcrypt')

const userschema = new mongoose.Schema(
    {
         username: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true //for optimized  searching
         },
         email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
         },
         fullname: {
            type: String,
            required: true,
            trim: true,
            index: true
         },
         avatar: {
            type: String, // cloudinary url
            required: true
         },
         coverImage: {
            type: String, // cloudinary url
         },
         watchHistory: [
           {
            type: mongoose.Schema.Types.ObjectId,
            ref: "video"
           }
         ],
         password: {
            type: String,
            required: [true, "password is required"]
         },
         refreshToken: {
            type: String
         },
    },
    {
        timestamps: true
    }
)

userschema.pre("save" , async function(next) {  // encrypt the password before saving
    if(!this.isModified("password")) return next(); // only run if the passsword is modified
    this.password = await bcrypt.hash(this.password , 10)
    next()
})

userschema.methods.isPasswordCorrect = async function(password) { // custom method to validate given password
    return await bcrypt.compare(password , this.password)
}

// both are jwt tokens but usage is different(for enhanced protection)
// access token is our main token , refresh is secondary
// accesstoken is short lived, refresh token is long lived and stored in db
// if accesstoken is expired then session is expired, 
// in this case if we have refreshtoken then instead of loggin in again
// user can give a req with stored refresh token to get a new accesstoken
// for loggin in again without filling login form  
// this function is implemented in ⭐
userschema.methods.generateAccessToken = function() {
  return jwt.sign(
      {
         _id: this._id,
         email: this.email,
         username: this.username,
         fullname: this.fullname
      },
      process.env.ACCESS_TOKEN_SECRET,
      {
         expiresIn: process.env.ACCESS_TOKEN_EXPIRY
      }
   )
}
userschema.methods.generateRefreshToken = function() {
   return jwt.sign(
      {
         _id: this._id
      },
      process.env.REFRESH_TOKEN_SECRET,
      {
         expiresIn: process.env.REFRESH_TOKEN_EXPIRY
      }
   )
}

const user = mongoose.model("user" , userschema)

module.exports = user