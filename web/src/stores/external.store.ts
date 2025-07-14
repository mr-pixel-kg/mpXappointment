import { defineStore } from "pinia";

import ExternalService, {
  AvailableSlotsQuery,
  TimeSlot,
} from "@/services/external.service";
import { Organization } from "@/services/organization.service.ts";
import { Calendar } from "@/services/calendar.service.ts";

interface State {
  organization: Organization | null;
  calendar: Calendar | null;
  slots: TimeSlot[];
  loading: boolean;
  error: string | null;
}

export const useExternalStore = defineStore("external", {
  state: (): State => ({
    organization: null,
    calendar: null,
    slots: [],
    loading: false,
    error: null,
  }),

  actions: {
    async fetchOrganization(slug: string) {
      this.loading = true;
      this.error = null;
      try {
        this.organization = await ExternalService.getOrganizationBySlug(slug);
      } catch (err: any) {
        this.error = err.message;
        this.organization = null;
      } finally {
        this.loading = false;
      }
    },

    async fetchCalendar(slug: string) {
      this.loading = true;
      this.error = null;
      try {
        this.calendar = await ExternalService.getCalendarBySlug(slug);
      } catch (err: any) {
        this.error = err.message;
        this.calendar = null;
      } finally {
        this.loading = false;
      }
    },

    async fetchAvailableSlots(slug: string, query: AvailableSlotsQuery) {
      this.loading = true;
      this.error = null;
      try {
        this.slots = await ExternalService.getAvailableSlots(slug, query);
      } catch (err: any) {
        this.error = err.message;
        this.slots = [];
      } finally {
        this.loading = false;
      }
    },

    reset() {
      this.organization = null;
      this.calendar = null;
      this.slots = [];
      this.error = null;
    },
  },
});
