/** Glicko-2 (Glickman, 2013) — pure reference implementation. The SQL `glicko2_update` mirrors it. */
export const GLICKO_DEFAULTS = { rating: 1500, rd: 350, volatility: 0.06, tau: 0.5 } as const;
const SCALE = 173.7178;
const EPSILON = 1e-6;

export interface GlickoState {
  rating: number;
  rd: number;
  volatility: number;
}
export interface GlickoOpponent {
  rating: number;
  rd: number;
  /** 1 = the player won, 0.5 = draw, 0 = lost. */
  score: number;
}

export function initialRating(): GlickoState {
  return {
    rating: GLICKO_DEFAULTS.rating,
    rd: GLICKO_DEFAULTS.rd,
    volatility: GLICKO_DEFAULTS.volatility,
  };
}

/** One rating period against the given opponents. No opponents: only the RD grows. */
export function glickoUpdate(
  player: GlickoState,
  opponents: GlickoOpponent[],
  tau: number = GLICKO_DEFAULTS.tau,
): GlickoState {
  const mu = (player.rating - 1500) / SCALE;
  const phi = player.rd / SCALE;
  if (opponents.length === 0) {
    const grown = Math.sqrt(phi * phi + player.volatility * player.volatility) * SCALE;
    return { ...player, rd: Math.min(grown, GLICKO_DEFAULTS.rd) };
  }
  const g = (p: number) => 1 / Math.sqrt(1 + (3 * p * p) / (Math.PI * Math.PI));
  let vInv = 0;
  let sum = 0;
  for (const o of opponents) {
    const gj = g(o.rd / SCALE);
    const e = 1 / (1 + Math.exp(-gj * (mu - (o.rating - 1500) / SCALE)));
    vInv += gj * gj * e * (1 - e);
    sum += gj * (o.score - e);
  }
  const v = 1 / vInv;
  const delta = v * sum;
  const a = Math.log(player.volatility * player.volatility);
  const f = (x: number) => {
    const ex = Math.exp(x);
    return (
      (ex * (delta * delta - phi * phi - v - ex)) / (2 * (phi * phi + v + ex) ** 2) -
      (x - a) / (tau * tau)
    );
  };
  let bigA = a;
  let bigB: number;
  if (delta * delta > phi * phi + v) {
    bigB = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * tau) < 0) k++;
    bigB = a - k * tau;
  }
  let fA = f(bigA);
  let fB = f(bigB);
  for (let i = 0; Math.abs(bigB - bigA) > EPSILON && i < 100; i++) {
    const bigC = bigA + ((bigA - bigB) * fA) / (fB - fA);
    const fC = f(bigC);
    if (fC * fB <= 0) {
      bigA = bigB;
      fA = fB;
    } else {
      fA /= 2;
    }
    bigB = bigC;
    fB = fC;
  }
  const sigma = Math.exp(bigA / 2);
  const phiStar = Math.sqrt(phi * phi + sigma * sigma);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muNew = mu + phiNew * phiNew * sum;
  return { rating: muNew * SCALE + 1500, rd: phiNew * SCALE, volatility: sigma };
}

/** Doubles: a player is rated against the opposing team's average rating and RD. */
export function teamAverage(team: GlickoState[]): { rating: number; rd: number } {
  const n = team.length || 1;
  return {
    rating: team.reduce((s, p) => s + p.rating, 0) / n,
    rd: team.reduce((s, p) => s + p.rd, 0) / n,
  };
}

export interface RatedMatch {
  id: string;
  /** Ordering key (confirmation time); ties break by id. */
  confirmedAt: string;
  sideA: string[];
  sideB: string[];
  gamesA: number;
  gamesB: number;
}
export interface PlayerRatingState extends GlickoState {
  matches: number;
  wins: number;
}
export const discipline = (m: Pick<RatedMatch, "sideA" | "sideB">) =>
  m.sideA.length === 1 ? "singles" : "doubles";

/**
 * Replays confirmed matches in order and returns the final state per `discipline:user`.
 * Skips incomplete (non 1v1 / 2v2) and undecided results, exactly like the SQL job. Deterministic.
 */
export function replayMatches(matches: RatedMatch[]): Map<string, PlayerRatingState> {
  const state = new Map<string, PlayerRatingState>();
  const ordered = [...matches].sort(
    (x, y) => x.confirmedAt.localeCompare(y.confirmedAt) || x.id.localeCompare(y.id),
  );
  for (const m of ordered) {
    const n = m.sideA.length;
    if (n !== m.sideB.length || (n !== 1 && n !== 2) || m.gamesA === m.gamesB) continue;
    const d = discipline(m);
    const get = (u: string): PlayerRatingState =>
      state.get(`${d}:${u}`) ?? { ...initialRating(), matches: 0, wins: 0 };
    const a = m.sideA.map(get);
    const b = m.sideB.map(get);
    const avgA = teamAverage(a);
    const avgB = teamAverage(b);
    const aWon = m.gamesA > m.gamesB;
    const apply = (
      users: string[],
      before: PlayerRatingState[],
      opp: { rating: number; rd: number },
      won: boolean,
    ) =>
      users.forEach((u, i) => {
        const next = glickoUpdate(before[i]!, [{ ...opp, score: won ? 1 : 0 }]);
        state.set(`${d}:${u}`, {
          ...next,
          matches: before[i]!.matches + 1,
          wins: before[i]!.wins + (won ? 1 : 0),
        });
      });
    apply(m.sideA, a, avgB, aWon);
    apply(m.sideB, b, avgA, !aWon);
  }
  return state;
}
