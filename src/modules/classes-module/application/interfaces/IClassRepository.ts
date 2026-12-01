import { Class } from "../../domain/entities/class";

export interface IClassRepository {
    findClassById(id: string): Promise<Class | null>;

    createClass(classEntity: Class): Promise<Class>;
}