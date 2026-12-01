import { Router } from "express";
import * as V from "../validators/member.validator";
import { MemberController } from "../controllers/member.controller";

export const createMemberRouter = (controller: MemberController) => {
    const memberRouter = Router();

    memberRouter.post("/", V.validateCreateMember, controller.createMember.bind(controller)
    );

    memberRouter.patch("/:id", V.validateUpdateMembership, 
    controller.updateMembershipExpiration.bind(controller));

    return memberRouter;
};