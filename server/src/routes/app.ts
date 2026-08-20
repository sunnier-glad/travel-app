import { Router } from "express";
import { appUpdateConfig } from "../config.js";

const router = Router();

router.get("/version", (_req, res) => {
  res.json(appUpdateConfig);
});

export default router;
