
import { Request, Response, NextFunction } from "express";
import { CreateClassUseCase } from "../../application/use-cases/createClass.usecase";
import { GetClassDetailsUseCase } from "../../application/use-cases/getClass.usecase";

export class ClassController {
    constructor(
        private readonly createClassUseCase: CreateClassUseCase,
        private readonly getClassDetailsUseCase: GetClassDetailsUseCase

    ) {}

    createClass = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const result = await this.createClassUseCase.execute(req.body);

            res.status(201).json(result);
        } catch (error) {
            next(error);
        }
    };

    getClassDetails = async (req: Request, res: Response, next: NextFunction):Promise<void> => {
        try {
        const result = await this.getClassDetailsUseCase.execute({classId: req.params.classId as string});

        res.status(200).json(result);
        } catch (error) {
        next(error);
        }
    };

}