import { v2 as cloudinary } from "cloudinary";
import { config } from "../../../config/config.service.js";

cloudinary.config({
  cloud_name: config.CLOUD_NAME,
  api_key: config.CLOUD_API_KEY,
  api_secret: config.CLOUD_API_SECRET,
});

// export const uploadToCloud = async (filePath, folder = "green_trade") => {
//   const result = await cloudinary.uploader.upload(filePath, { folder });
//   return { secure_url: result.secure_url, public_id: result.public_id };
// };

// export const uploadBufferToCloud = async (buffer, folder = "green_trade") => {
//   return new Promise((resolve, reject) => {
//     cloudinary.uploader.upload_stream({ folder }, (err, result) => {
//       if (err) reject(err);
//       else resolve({ secure_url: result.secure_url, public_id: result.public_id });
//     }).end(buffer);
//   });
// };

// export const deleteFromCloud = async (publicId) => {
//   if (publicId) await cloudinary.uploader.destroy(publicId);
// };

export const uploadBufferToCloud = async (
  buffer,
  folder = "green_trade"
) => {
  return new Promise((resolve, reject) => {

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
      },
      (error, result) => {

        if (error) {
          console.log("CLOUDINARY ERROR:", error);
          return reject(error);
        }

        resolve({
          secure_url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

export const deleteFromCloud = async (publicId) => {
  if (publicId) {
    await cloudinary.uploader.destroy(publicId);
  }
};