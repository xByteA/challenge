import { AppError } from "../../../../shared/errors/appError";
import { Member } from "../../domain/entities/member";
import { UpdateMembershipReqDto } from "../dto/request/updateMembershipExpiration.request.dto";
import { UpdateMembershipResDto } from "../dto/response/updateMembershipExpiration.response.dto";
import { IMemberRepository } from "../interfaces/IMemberRepository";

export class UpdateMembershipUseCase {
    constructor(private memberRepository: IMemberRepository ) {
    }
    async execute(data:UpdateMembershipReqDto): Promise<UpdateMembershipResDto> {
        const { id, membership_expires_at } = data;
        const existingMember = await this.memberRepository.findMemberById(id);
        if (!existingMember) {
            throw new AppError("member_not_found", "Member not found", 404);
        }
        existingMember.updateMembershipExpiration(new Date(membership_expires_at));
        const updatedMember= await this.memberRepository.updateMember(existingMember);
        return {
            id: updatedMember.id,
            name: updatedMember.name,
            membership_expires_at:
                updatedMember.membershipExpiresAt.toISOString()
        };
    }
        
}