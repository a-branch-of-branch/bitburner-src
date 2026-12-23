import { Meeting, MeetingBonuses } from "@nsdefs";
import { type BonusStat, BONUS_STATS, createBonusDrawer, newBonuses } from "./bonuses";
import {
  createMeeting,
  drawDuration,
  drawStartTime,
  findRerollCandidates,
  FIXED_BREAK_DURATIONS,
  getMaxOverlapInSpan,
  pickRerollSpot,
  MEETING_DURATION_RANGES,
  isFixedBreak,
  computeMultiplierScale,
  getRewards,
} from "./placeMeeting";
import { generateMeetingID, generateRandomTitle } from "./createNewMeeting";
/**
 * The full state of a single meeting round
 */
export interface RoundState {
  /** Every meeting generated for this round */
  meetings: Meeting[];
  /** IDs of meetings the player has selected to attend */
  attendance: number[];
  /** The time when the day starts */
  dayStart: number;
  /** The time when the day ends */
  dayEnd: number;
  /** Multipliers of current calendar state */
  mults: MeetingBonuses;
  /** The only stats the meetings' bonuses may go to */
  bonusStats: BonusStat[];
}

/** Hard cap: no more than this many meetings overlap at any time */
export const MAX_SIMULTANEOUS_MEETINGS = 6;

/**
 * Generates a fresh RoundState: a full day of randomly-placed meetings.
 * Hard cap enforced here.
 *
 * @param dayStart start of the day
 * @param dayEnd end of the day
 * @param meetingCount how many meetings to attempt to place this round
 * @param bonusStats the only stats the meetings' bonuses may go to
 * @returns a new RoundState with empty attendance
 */
export function generateMeetingsDay(
  dayStart: number,
  dayEnd: number,
  meetingCount: number,
  bonusStats: BonusStat[],
): RoundState {
  const meetings: Meeting[] = [];
  const k = computeMultiplierScale(dayStart, dayEnd);
  const drawBonuses = createBonusDrawer(bonusStats);

  for (let i = 0; i < meetingCount; i++) {
    const { id: meetingID, title: meetingTitle } = { id: generateMeetingID(meetings), title: generateRandomTitle() };

    const duration = isFixedBreak(meetingTitle)
      ? FIXED_BREAK_DURATIONS[meetingTitle]
      : drawDuration(MEETING_DURATION_RANGES[meetingTitle]);

    const startTime = drawStartTime(dayStart, dayEnd - duration);
    meetings.push(
      createMeeting(
        { id: meetingID, title: meetingTitle },
        { startTime: startTime, finishTime: startTime + duration },
        k,
        drawBonuses,
      ),
    );
    if (getMaxOverlapInSpan(meetings) <= MAX_SIMULTANEOUS_MEETINGS) continue;
    meetings.pop(); // remove the last candidate, it was invalid

    try {
      const spot = pickRerollSpot(findRerollCandidates(meetings, duration, dayStart, dayEnd - duration));
      meetings.push(
        createMeeting(
          { id: meetingID, title: meetingTitle },
          { startTime: spot, finishTime: spot + duration },
          k,
          drawBonuses,
        ),
      );
    } catch {
      // candidates was an empty array
    }
  }

  return {
    meetings,
    attendance: [], // a fresh round always starts with nobody attending
    dayStart,
    dayEnd,
    mults: newBonuses(1),
    bonusStats,
  };
}

/**
 * Redraws the bonuses of every meeting in the round, so that they go to different stats. Everything else about the
 * meetings stays the same, including what each one pays in total, and so do the player's RSVPs.
 *
 * @param round the round to redraw the bonuses of
 * @param bonusStats the only stats the new bonuses may go to
 * @returns the updated RoundState
 */
export function redrawBonuses(round: RoundState, bonusStats: BonusStat[]): RoundState {
  const drawBonuses = createBonusDrawer(bonusStats);
  const meetings = round.meetings.map((meeting) => {
    const totalPay = BONUS_STATS.reduce((total, stat) => total + meeting.attendanceMults[stat], 0);
    return { ...meeting, attendanceMults: drawBonuses(totalPay) };
  });
  return getRewards({ ...round, meetings, bonusStats });
}
