import React from "react";
import { Box, Tooltip, Typography } from "@mui/material";
import type { Theme } from "@mui/material/styles";
import type { MeetingBonuses } from "@nsdefs";

import { Settings } from "../../Settings/Settings";
import { BONUS_STATS, type BonusStat } from "../bonuses";

const STAT_NAMES: Record<BonusStat, string> = {
  money: "Money",
  reputation: "Company Reputation",
  hackExp: "Hacking Exp",
  strExp: "Strength Exp",
  defExp: "Defense Exp",
  dexExp: "Dexterity Exp",
  agiExp: "Agility Exp",
  chaExp: "Charisma Exp",
};

const STAT_COLORS = {
  money: (theme: Theme) => theme.colors.money,
  reputation: (theme: Theme) => theme.colors.rep,
  hackExp: (theme: Theme) => theme.colors.hack,
  strExp: (theme: Theme) => theme.colors.combat,
  defExp: (theme: Theme) => theme.colors.combat,
  dexExp: (theme: Theme) => theme.colors.combat,
  agiExp: (theme: Theme) => theme.colors.combat,
  chaExp: (theme: Theme) => theme.colors.cha,
};

interface RoundRewardsProps {
  label: string;
  fnName: string;
  bonuses: MeetingBonuses;
  emptyText: string;
  /** The most multipliers the job can have. The list always takes this many rows, so it doesn't jump as they change. */
  rowCount: number;
}

export function RoundRewards({ label, fnName, bonuses, emptyText, rowCount }: RoundRewardsProps): React.ReactElement {
  const active = BONUS_STATS.filter((stat) => Math.abs(bonuses[stat] - 1) > 1e-6).sort(
    (a, b) => bonuses[b] - bonuses[a],
  );
  const rowsUsed = Math.max(1, active.length); // the empty text takes a row too
  const blankRowCount = Math.max(0, rowCount - rowsUsed);

  return (
    <Tooltip title={fnName} placement="top-start">
      <Box sx={{ flex: 1, minWidth: "16em" }}>
        <Typography sx={{ fontWeight: "bold" }}>{label}</Typography>
        <Box sx={{ marginTop: "0.4em" }}>
          {active.length === 0 ? (
            <Typography sx={{ color: Settings.theme.disabled }}>{emptyText}</Typography>
          ) : (
            active.map((stat) => (
              <Typography key={stat} sx={{ color: STAT_COLORS[stat] }}>
                {STAT_NAMES[stat]} &times;{bonuses[stat].toFixed(3)}
              </Typography>
            ))
          )}
          {Array.from({ length: blankRowCount }, (_, index) => (
            <Typography key={index}>&nbsp;</Typography>
          ))}
        </Box>
      </Box>
    </Tooltip>
  );
}
