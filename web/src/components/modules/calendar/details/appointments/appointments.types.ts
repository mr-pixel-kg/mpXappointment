export interface Attendee {
  name?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
}

export interface EventInfo {
  title: string;
  description: string;
  status: string;
  attendees: Attendee[];
  start: Date | null;
  end: Date | null;
  appointment?: any;
}

export type StatusType =
  | "confirmed"
  | "pending"
  | "cancelled"

export const statusColors: Record<string, string> = {
  confirmed: "#10b981",
  pending: "#f59e0b",
  cancelled: "#ef4444",
  default: "#6b7280",
};

export const statusVariants: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  confirmed: "default",
  pending: "secondary",
  cancelled: "destructive",
  default: "outline",
};
