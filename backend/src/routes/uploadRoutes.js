import { Router } from "express";
import { uploadImages, uploadPhotos } from "../controllers/uploadController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/", protect, uploadPhotos, uploadImages);

export default router;
