import { Member } from "../../domain/entities/member";

export interface IMemberRepository {
    findMemberById(id: string): Promise<Member | null>;

    createMember(member: Member): Promise<Member>;

    updateMember(member: Member): Promise<Member>;
}