import { Router } from "express";
import { createEnquiry, myEnquiries, receivedEnquiries, updateEnquiryStatus } from "../controllers/enquiryController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { enquirySchema, enquiryStatusSchema } from "../validators/schemas.js";

const router = Router();

router.use(protect);
router.post("/", validate(enquirySchema), createEnquiry);
router.get("/my-enquiries", myEnquiries);
router.get("/received", receivedEnquiries);
router.patch("/:id/status", validate(enquiryStatusSchema), updateEnquiryStatus);

export default router;
