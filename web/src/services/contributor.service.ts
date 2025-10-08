import { Membership } from "@/services/membership.service.ts";

export enum ContributorRole {
  CREATOR = "creator",
  MANAGER = "manager",
  CONTRIBUTOR = "contributor",
  SPECTATOR = "spectator",
}

export interface Contributor {
  id: string;
  membership: Membership;
  role: ContributorRole;
}
const ContributorService = {};

export default ContributorService;
