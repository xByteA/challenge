import { AppError } from "../../../../shared/errors/appError";
import { Member } from "../../domain/entities/member";
import { CreateMemberReqDto } from "../dto/request/createMember.request.dto";
import { CreateMemberResDto } from "../dto/response/createMember.response.dto";
import { IMemberRepository } from "../interfaces/IMemberRepository";

export class CreateMemberUseCase {
    constructor(private memberRepository: IMemberRepository ) {
    }
    async execute(data:CreateMemberReqDto): Promise<CreateMemberResDto> {
        const { id, name, membership_expires_at } = data;       
        const existingMember = await this.memberRepository.findMemberById(id);
        if (existingMember) {
            throw new AppError("member_exists", "Member already exists", 409);
        }

        const member= new Member(id, name,new Date(membership_expires_at));
        const createdMember = await this.memberRepository.createMember(member);
        return {
            id: createdMember.id,
            name: createdMember.name,
            membership_expires_at:
                createdMember.membershipExpiresAt.toISOString()
        };
    }
        
}