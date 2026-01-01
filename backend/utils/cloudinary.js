const cloudinary = require('cloudinary').v2;
const fs = require('fs')

// Configuration
    cloudinary.config({ 
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
        api_key: process.env.CLOUDINARY_API_KEY, 
        api_secret: process.env.CLOUDINARY_API_SECRET
    });

// we are storing the file temporary on server and 
// from there using a localfileurl uploding on cloudinary through multer
async function UploadOnCloudinary(Localfilepath) {
    try {
        if (!Localfilepath) return null;

        // now upload the file on cloudinary
        const response = await cloudinary.uploader.upload(
            Localfilepath,
            {
                resource_type: "auto"
            }
        ) 
        // if uploaded successfully
        console.log("file is uploaded on cloudinary", response.url);
        fs.unlinkSync(Localfilepath)
        return response;
    } catch (error) {
        fs.unlinkSync(Localfilepath) // remove the locally used temporary file as the upload failed
        return null
    }
}

module.exports = UploadOnCloudinary