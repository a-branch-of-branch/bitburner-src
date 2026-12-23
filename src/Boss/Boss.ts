import type { MeetingBonuses } from "@nsdefs";
import type { JobName } from "@enums";

import { CONSTANTS } from "../Constants";
import { newBonuses } from "./bonuses";
import { getStatsEarnedBy } from "./access";
import { DAY_END, DAY_START, MEETINGS_PER_LEVEL } from "./Constants";
import { generateMeetingsDay, redrawBonuses, type RoundState } from "./meetingRound";
import { compareArrays } from "../utils/helpers/compareArrays";
import type { PromisePair } from "../Types/Promises";

/** How long a calendar stays up before its rewards lock in and a fresh one replaces it. */
export const ROUND_LENGTH_MS = 30_000;

/** Resolved at every rollover, so scripts can sleep until the next calendar instead of polling. */
export const BossPromise: PromisePair<number> = { promise: null, resolve: null };

/**
 * The scheduling puzzle's global state.
 *
 * Represents the current cycle's calendar and the currently applied multipliers
 * which are determined by meetings RSVPed during the previous cycle.
 */
class BossState {
  /** The current calendar and RSVP state */
  round: RoundState;
  /** Milliseconds of game time elapsed in the current round. */
  roundElapsedMs = 0;
  /** Rewards locked in at the last rollover. The current work multipliers */
  appliedBonuses: MeetingBonuses = newBonuses(1);
  /** Difficulty based on player's career track position */
  level = 1;

  constructor() {
    // The player's job isn't known until the save has loaded. Engine.load then starts a new day for it.
    this.round = this.generateRound(undefined);
  }

  /**
   * Generates a new day of meetings, whose bonuses only go to the stats this job earns.
   *
   * @param job the job being worked, if any
   */
  generateRound(job: JobName | undefined): RoundState {
    return generateMeetingsDay(DAY_START, DAY_END, MEETINGS_PER_LEVEL * this.level, getStatsEarnedBy(job));
  }

  /** Rewards the current RSVPs would lock in at the next rollover. */
  get pendingBonuses(): MeetingBonuses {
    return this.round.mults;
  }

  /** How far through the current round we are, 0 to 1. */
  get roundProgress(): number {
    return Math.min(1, this.roundElapsedMs / ROUND_LENGTH_MS);
  }

  /** Milliseconds of game time until the next rollover. */
  get timeUntilRollover(): number {
    return Math.max(0, ROUND_LENGTH_MS - this.roundElapsedMs);
  }

  /**
   * Advances timer and starts a new round if the current one is done
   *
   * @param numCycles how many game cycles have passed
   * @param job the job being worked, if any. The calendar's bonuses only go to the stats it earns.
   */
  process(numCycles: number, job: JobName | undefined): void {
    if (job !== undefined) this.suitBonusesToJob(job);
    this.roundElapsedMs += numCycles * CONSTANTS.MilliPerCycle;
    if (this.roundElapsedMs < ROUND_LENGTH_MS) return;
    this.rollover(job);
  }

  /** Redraws today's bonuses if they were drawn for a job that earns different stats from this one. */
  suitBonusesToJob(job: JobName): void {
    const statsEarned = getStatsEarnedBy(job);
    if (compareArrays(this.round.bonusStats, statsEarned)) return;
    this.round = redrawBonuses(this.round, statsEarned);
  }

  /**
   * Ends the round, applying the current calendar's bonus for the next round
   * and creating a new calendar that takes its place.
   *
   * @param job the job being worked, if any. The new day's bonuses only go to the stats it earns.
   */
  rollover(job: JobName | undefined): void {
    this.appliedBonuses = this.round.mults;
    this.round = this.generateRound(job);
    this.roundElapsedMs = 0;

    if (BossPromise.resolve) {
      BossPromise.resolve(ROUND_LENGTH_MS);
      BossPromise.resolve = null;
      BossPromise.promise = null;
    }
  }

  /**
   * Sets difficultly level of puzzle and resets the calendar
   *
   * @param level the level to set, at least 1
   * @param job the job being worked, if any
   */
  setLevel(level: number, job: JobName | undefined): void {
    this.reset(job, Math.max(1, Math.floor(level)));
  }

  /**
   * Starts over from scratch, discarding both pending and applied rewards.
   *
   * @param job the job being worked, if any. The new day's bonuses only go to the stats it earns.
   * @param level the difficulty level to start over at
   */
  reset(job: JobName | undefined, level = 1): void {
    this.level = level;
    this.appliedBonuses = newBonuses(1);
    this.round = this.generateRound(job);
    this.roundElapsedMs = 0;
  }
}

export const Boss = new BossState();
