export interface Attendee {
  name: string;
  email: string;
}

export interface EventInfo {
  title: string;
  description: string;
  status: string;
  attendees: Attendee[];
  start: Date | null;
  end: Date | null;
}

export type StatusType =
  | "confirmed"
  | "pending"
  | "cancelled"
  | "completed"
  | "rescheduled"
  | "default";

export const statusColors: Record<string, string> = {
  confirmed: "#10b981",
  pending: "#f59e0b",
  cancelled: "#ef4444",
  completed: "#8b5cf6",
  rescheduled: "#06b6d4",
  default: "#6b7280",
};

export const statusVariants: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  confirmed: "default",
  pending: "secondary",
  cancelled: "destructive",
  completed: "outline",
  rescheduled: "secondary",
  default: "outline",
};
