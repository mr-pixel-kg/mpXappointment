export interface WidgetProps {
  calendarSlug: string;
  organizationSlug: string;
  theme?: string;
  primaryColor?: string;
  buttonText?: string;
  description?: string;
  enableAnimations?: boolean;
  cardBorderRadius?: string;
  borderColor?: string;
  cardBackgroundColor?: string;
  iconBorderRadius?: string;
}

export interface CalendarInfo {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: {
    id: string;
    url: string;
    name: string;
  };
}

export interface OrganizationInfo {
  id: string;
  name: string;
  slug: string;
  description?: string;
}
