import { Player } from "@player";
import type { JobName } from "@enums";
import { CompanyPositions } from "../Company/CompanyPositions";
import { type BonusStat, BONUS_STATS } from "./bonuses";

/**
 * Tells whether the player has a job with a calendar to schedule.
 *
 * Currently includes all jobs for testing purposes. Will eventually
 * be gated behind job field and possibly BN/SF.
 */
export function hasCalendarAccess(): boolean {
  return Object.keys(Player.jobs).length > 0;
}

/**
 * The stats this job earns from work. Calendar bonuses to any other stat would be wasted, since they multiply nothing.
 * With no job, every stat counts.
 *
 * @param job the job being worked, if any
 */
export function getStatsEarnedBy(job: JobName | undefined): BonusStat[] {
  if (job === undefined) return [...BONUS_STATS];

  const position = CompanyPositions[job];
  const gainPerStat: Record<BonusStat, number> = {
    money: position.baseSalary,
    reputation: position.repMultiplier,
    hackExp: position.hackingExpGain,
    strExp: position.strengthExpGain,
    defExp: position.defenseExpGain,
    dexExp: position.dexterityExpGain,
    agiExp: position.agilityExpGain,
    chaExp: position.charismaExpGain,
  };
  return BONUS_STATS.filter((stat) => gainPerStat[stat] > 0);
}
