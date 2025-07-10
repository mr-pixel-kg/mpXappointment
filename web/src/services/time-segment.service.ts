import apiClient from "./client.ts";

export interface TimeSegment {
  rrule: string;
  startTime: string;
  endTime: string;
  availabilityType?: string;
}

const TimeSegmentService = {
  async list(calendarId: string): Promise<TimeSegment[]> {
    try {
      const response = await apiClient.get<TimeSegment[]>(
        `/time-segments/${calendarId}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async bulkUpdate(
    calendarId: string,
    segments: TimeSegment[],
  ): Promise<TimeSegment[]> {
    try {
      const response = await apiClient.put<TimeSegment[]>(
        `/time-segments/${calendarId}`,
        segments,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },
};

function formatApiError(error: any): Error {
  const message =
    error?.response?.data?.message ||
    error?.message ||
    "An unexpected error occurred";
  return new Error(message);
}

export default TimeSegmentService;
