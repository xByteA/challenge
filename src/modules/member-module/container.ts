import { Pool } from "pg";


import { CreateMemberUseCase } from "./application/use-cases/createMember.useCase";
import { UpdateMembershipUseCase } from "./application/use-cases/updateMembership.useCase";

import { MemberController } from "./presentation/controllers/member.controller";
import { PostgresMemberRepository } from "./infrastructure/repositories/memberRepository";
import { createMemberRouter } from "./presentation/routes/member.route";

export const createMemberModule = (pool: Pool) => {

    // Repository
    const memberRepository = new PostgresMemberRepository(pool);

    // Use Cases
    const createMemberUseCase = new CreateMemberUseCase(memberRepository);
    const updateMembershipUseCase = new UpdateMembershipUseCase(memberRepository);

    // Controller
    const memberController = new MemberController(
        createMemberUseCase,
        updateMembershipUseCase
    );

    // Router
    const memberRouter = createMemberRouter(memberController);

    return {
        memberRouter
    };
};