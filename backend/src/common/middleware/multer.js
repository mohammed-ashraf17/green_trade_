import multer from "multer";

const storage = multer.memoryStorage();

// Strict image-only filter
const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("Only image files are allowed"), false);
};

// Permissive filter: images + audio for chat messages
const mediaFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/") || file.mimetype.startsWith("audio/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image or audio files are allowed"), false);
  }
};

export const uploadSingle = (fieldName) =>
  multer({ storage, fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } }).single(fieldName);

export const uploadMultiple = (fieldName, maxCount = 5) =>
  multer({ storage, fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } }).array(fieldName, maxCount);

export const uploadFields = (fields) =>
  multer({ storage, fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } }).fields(fields);

// For chat messages — allows images and audio
export const uploadMedia = (fieldName) =>
  multer({ storage, fileFilter: mediaFilter, limits: { fileSize: 20 * 1024 * 1024 } }).single(fieldName);
