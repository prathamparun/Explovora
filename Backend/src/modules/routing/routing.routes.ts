import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { getTripTravelMatrix } from "./routing.controller";

const router = Router();

router.get(
  "/:tripId/matrix",
  authenticate,
  getTripTravelMatrix,
);

export default router;