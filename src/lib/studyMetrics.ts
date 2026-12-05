interface PageRange {
  start: number;
  end: number;
}

interface StudyRecordForMetrics {
  studyTime?: number;
  pagesRead?: number;
  pages?: PageRange[];
  videos?: Array<{
    start?: string;
    end?: string;
    duration?: string;
  }>;
}

const parseClockTime = (value?: string): number => {
  if (!value) return 0;
  const parts = value.split(':').map(Number);
  if (parts.length !== 3 || parts.some(part => !Number.isFinite(part))) return 0;
  const [hours, minutes, seconds] = parts;
  return (hours * 3600 + minutes * 60 + seconds) * 1000;
};

const getVideoDuration = (video: NonNullable<StudyRecordForMetrics['videos']>[number]): number => {
  if (video.start && video.end) {
    return Math.max(0, parseClockTime(video.end) - parseClockTime(video.start));
  }
  return Math.max(0, parseClockTime(video.duration));
};

/**
 * Preserva a contagem inclusiva dos intervalos: 1–34 representa 34 páginas.
 * Intervalos sobrepostos continuam sendo somados separadamente de propósito.
 */
export const getPagesRead = (record: StudyRecordForMetrics): number => {
  if (
    typeof record.pagesRead === 'number' &&
    Number.isFinite(record.pagesRead) &&
    (record.pagesRead > 0 || !record.pages?.length)
  ) {
    return Math.max(0, record.pagesRead);
  }

  return (record.pages || []).reduce((total, page) => {
    if (!Number.isFinite(page.start) || !Number.isFinite(page.end)) return total;
    return total + (page.end - page.start + 1);
  }, 0);
};

/** Calcula tempo de leitura, descontando videoaulas e sem permitir valor negativo. */
export const getEffectiveReadingTime = (record: StudyRecordForMetrics): number => {
  const studyTime = Math.max(0, record.studyTime || 0);
  const videoTime = (record.videos || []).reduce((total, video) => total + getVideoDuration(video), 0);
  return Math.max(0, studyTime - videoTime);
};

export const getPagesPerHourMetrics = (records: StudyRecordForMetrics[]) => {
  const recordsWithPages = records.filter(record => getPagesRead(record) > 0);
  const totalPages = recordsWithPages.reduce((total, record) => total + getPagesRead(record), 0);
  const effectiveReadingTime = recordsWithPages.reduce(
    (total, record) => total + getEffectiveReadingTime(record),
    0,
  );

  return {
    totalPages,
    effectiveReadingTime,
    pagesPerHour: effectiveReadingTime > 0 ? totalPages / (effectiveReadingTime / 3600000) : 0,
  };
};
