export type HealthState = {
  loading: boolean;
  requestId?: string;
  available?: boolean;
  error?: string;
};
