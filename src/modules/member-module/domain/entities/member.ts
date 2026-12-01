

export class Member {
    constructor(
        public readonly id: string,
        public name: string,
        public membershipExpiresAt: Date
    ) {}

    isActive(): boolean {
        return this.membershipExpiresAt > new Date();
    }
    updateMembershipExpiration(date: Date): void {
        this.membershipExpiresAt = date;
    }
}

