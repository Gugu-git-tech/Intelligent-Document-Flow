import { Router, type IRouter } from "express";
import healthRouter from "./health";
import documentsRouter from "./documents";
import dashboardRouter from "./dashboard";
import reportsRouter from "./reports";
import aiRouter from "./ai";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/documents", documentsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/reports", reportsRouter);
router.use("/ai", aiRouter);
router.use("/users", usersRouter);

export default router;
