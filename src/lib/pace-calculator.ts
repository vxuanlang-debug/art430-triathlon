export interface RacePaceSplit {
  distanceKm: number;
  cumulativeSeconds: number;
}

export interface RaceTrainingPaces {
  easyMin: number;
  easyMax: number;
  marathon: number;
  tempo: number;
  interval: number;
}

export interface RacePaceCalculation {
  averagePaceSeconds: number;
  splits: Array<RacePaceSplit>;
  training: RaceTrainingPaces;
}

export function calculateRacePace(
  distanceKm: number,
  targetSeconds: number,
): RacePaceCalculation | null {
  if (
    !Number.isFinite(distanceKm) ||
    !Number.isFinite(targetSeconds) ||
    distanceKm <= 0 ||
    targetSeconds <= 0
  ) {
    return null;
  }

  const checkpoints: Array<number> = [];
  for (let distance = 5; distance < distanceKm; distance += 5) {
    checkpoints.push(distance);
  }
  checkpoints.push(distanceKm);

  const riegelExponent = 1.06;
  const projectedPace = (targetDistance: number): number =>
    (targetSeconds * (targetDistance / distanceKm) ** riegelExponent) / targetDistance;
  const marathon = projectedPace(42.195);
  const tempo = projectedPace(10) * 1.03;
  const interval = projectedPace(5) * 0.97;

  return {
    averagePaceSeconds: targetSeconds / distanceKm,
    splits: checkpoints.map((checkpointKm) => ({
      distanceKm: checkpointKm,
      cumulativeSeconds: Math.round((targetSeconds * checkpointKm) / distanceKm),
    })),
    training: {
      easyMin: marathon * 1.15,
      easyMax: marathon * 1.25,
      marathon,
      tempo,
      interval,
    },
  };
}
