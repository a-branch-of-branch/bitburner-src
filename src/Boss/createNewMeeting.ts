import { Meeting, MeetingTitle } from "@nsdefs";
import { MeetingTitleEnum } from "./Enums";

/**
 * Generates a new 8-digit ID that is used to reference the meetings. It's never the ID of a meeting already on the
 * calendar.
 *
 * @param meetingsSoFar - the meetings already on the calendar
 * @returns an 8-digit ID
 */
export function generateMeetingID(meetingsSoFar: Meeting[]): number {
  const drawID = () => Math.floor(10000000 + Math.random() * 90000000);
  let id = drawID();
  while (meetingsSoFar.some((meeting) => meeting.id === id)) {
    id = drawID();
  }
  return id;
}

/**
 * Generate a random title from the predefined set
 *
 * @returns a random title
 */
export function generateRandomTitle(): MeetingTitle {
  return Object.values(MeetingTitleEnum)[Math.floor(Math.random() * Object.values(MeetingTitleEnum).length)];
}
