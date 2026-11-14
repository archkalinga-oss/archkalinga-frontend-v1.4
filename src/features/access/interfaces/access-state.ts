import type {
  ScopeDetail,
  ScopeMember,
} from "@/features/access/api/access-api";
export type AccessState = {
  detail?: ScopeDetail;
  members: ScopeMember[];
  requestId?: string;
  mutationRequest?: string;
  loading: boolean;
  saving: boolean;
  error?: string;
  errorCode?: string;
  notice?: string;
  createdInvitation?: string;
  version: number;
};
