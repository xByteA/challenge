
import { Request, Response, NextFunction } from "express";
import { CreateMemberUseCase } from "../../application/use-cases/createMember.useCase";
import { UpdateMembershipUseCase } from "../../application/use-cases/updateMembership.useCase";


export class MemberController {
    constructor(
        private readonly createMemberUseCase: CreateMemberUseCase,
        private readonly updateMembershipUseCase: UpdateMembershipUseCase
    ) {}

    async createMember(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await this.createMemberUseCase.execute(req.body);
            res.status(201).json(result);
        } catch (error) {
            next(error);
        }
    }

    async updateMembershipExpiration(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await this.updateMembershipUseCase.execute({
                id: req.params.id,
                ...req.body
            });

            res.status(200).json(result);
        } catch (error) {
            next(error);
        }
    }
}
