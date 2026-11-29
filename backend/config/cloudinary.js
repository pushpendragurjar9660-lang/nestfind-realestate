const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Uploads a single in-memory file buffer (from multer memoryStorage) to Cloudinary.
// Returns the secure HTTPS URL to store on the Property document.
const uploadBufferToCloudinary = (buffer, folder = "nestfind") => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
};

// Uploads several files in parallel and returns an array of URLs.
const uploadManyToCloudinary = async (files = [], folder = "nestfind") => {
  return Promise.all(files.map((f) => uploadBufferToCloudinary(f.buffer, folder)));
};

module.exports = { cloudinary, uploadBufferToCloudinary, uploadManyToCloudinary };
