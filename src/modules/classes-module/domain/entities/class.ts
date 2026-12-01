export class Class {
    constructor(
        public readonly id: string,
        public name: string,
        public capacity: number,
        public startsAt: Date
    ) {
        if (!name.trim()) {
            throw new Error("Class name is required");
        }

        if (capacity <= 0) {
            throw new Error("Capacity must be greater than zero");
        }

        if (Number.isNaN(startsAt.getTime())) {
            throw new Error("Invalid start date");
        }
    }
}