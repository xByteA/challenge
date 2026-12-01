import { Router } from "express";
import * as V from "../validators/Class.validator";
import { ClassController } from "../controllers/Class.controller";

export const classRouter = (controller: ClassController) => {
    const classRouter = Router();

    classRouter.post("/", V.validateCreateClass, controller.createClass.bind(controller));
    classRouter.get("/:classId", V.validategetClassDetails, controller.getClassDetails.bind(controller));
    return classRouter;
};