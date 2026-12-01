
import { Pool } from "pg";
import { PostgresClassRepository } from "./infrastructure/repositories/classRepository";
import { CreateClassUseCase } from "./application/use-cases/createClass.usecase";
import { ClassController } from "./presentation/controllers/Class.controller";
import { classRouter } from "./presentation/routes/Class.route";
import { GetClassDetailsUseCase } from "./application/use-cases/getClass.usecase";
import { BookingPort } from "./application/ports/bookingPort";


export const ClassModule = (pool: Pool, bookingPort: BookingPort) => {
    // Repository
    const classRepository = new PostgresClassRepository(pool);

    // Use Case
    const createClassUseCase = new CreateClassUseCase(classRepository);
    const getClassDetailsUseCase = new GetClassDetailsUseCase(classRepository, bookingPort);

    // Controller
    const classController = new ClassController(
        createClassUseCase, getClassDetailsUseCase
    );

    // Router
    const ClassRouter = classRouter(classController);

    return {ClassRouter};
};
