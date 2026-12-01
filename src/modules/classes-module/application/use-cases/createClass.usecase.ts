import { AppError } from "../../../../shared/errors/appError";
import { Class } from "../../domain/entities/class";
import { CreateClassReqDto } from "../dto/request/createClass.request.dto";
import { CreateClassResDto } from "../dto/response/createClass.response.dto";
import { IClassRepository } from "../interfaces/IClassRepository";

export class CreateClassUseCase {
    constructor(private readonly classRepo: IClassRepository) {}

    async execute(data:CreateClassReqDto): Promise<CreateClassResDto> {
        const {id, name, capacity, starts_at} = data;
        const existClass= await this.classRepo.findClassById(id);
        if (existClass) {
            throw new AppError("class_exists", "Class already exists", 409);
        }
        const classEntity= new Class(id, name, capacity, new Date(starts_at));
        const newClass= await this.classRepo.createClass(classEntity)
        return {
            id: newClass.id,
            name: newClass.name,
            capacity: newClass.capacity,
            starts_at: newClass.startsAt.toISOString()
        }
    }   
}