export const formatTime = (minutes: number): string => {
  if (isNaN(minutes) || minutes < 0) return "0h 0min";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h}h ${m}min`;
};

export const calculatePercentage = (part: number, total: number): number => {
  if (total === 0) return 0;
  return (part / total) * 100;
};

export const getPerformanceColor = (percentage: number): string => {
  if (percentage >= 80) {
    return "text-green-500";
  } else if (percentage >= 60) {
    return "text-yellow-500";
  } else if (percentage >= 40) {
    return "text-orange-500";
  } else {
    return "text-red-500";
  }
};


/** Cores padronizadas para percentuais de acerto por matéria. */
export const getAccuracyTextColor = (percentage: number): string => {
  if (percentage >= 80) return "text-blue-600 dark:text-blue-400";
  if (percentage >= 60) return "text-yellow-500 dark:text-[#FEF08A]";
  return "text-red-600 dark:text-red-400";
};

export const getAccuracyBarColor = (percentage: number): string => {
  if (percentage >= 80) return "bg-blue-500";
  if (percentage >= 60) return "bg-[#FEF08A]";
  return "bg-red-500";
};
