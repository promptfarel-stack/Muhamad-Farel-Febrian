export interface AcademicYearSummary {
  id: number;
  name: string;
  is_active: number;
  classCount: number;
  studentCount: number;
}

export interface ClassSummary {
  id: number;
  name: string;
  academic_year_id: number;
  student_count: number;
}

/**
 * Strips redundant leading "TA " / "TA." prefixes when saving a new academic year
 * so users never accidentally create labels like "TA TA 2027/2028".
 */
export function normalizeAcademicYearName(raw: string): string {
  let cleaned = String(raw || '').trim().replace(/\s+/g, ' ');
  while (/^ta\.?\s+/i.test(cleaned)) {
    cleaned = cleaned.replace(/^ta\.?\s+/i, '').trim();
  }
  return cleaned;
}

/**
 * Formats an academic year name for display without doubling the "TA" prefix.
 */
export function formatAcademicYearLabel(name: string): string {
  const raw = String(name || '').trim();
  if (!raw) return 'TA -';
  if (/^ta\.?\s+/i.test(raw)) return raw;
  return `TA ${raw}`;
}

export function hasRedundantTaPrefix(name: string): boolean {
  return /^ta\.?\s+/i.test(String(name || '').trim());
}

export function evaluateAcademicYearDeletion(
  target: AcademicYearSummary,
  totalAcademicYears: number,
  options?: { deleteClasses?: boolean },
): { allowed: boolean; reason?: string } {
  if (totalAcademicYears <= 1) {
    return {
      allowed: false,
      reason: 'Tidak dapat menghapus satu-satunya tahun ajaran yang tersisa.',
    };
  }
  if (target.is_active === 1) {
    return {
      allowed: false,
      reason: 'Tahun ajaran aktif tidak dapat dihapus. Aktifkan tahun ajaran lain terlebih dahulu.',
    };
  }
  if (target.studentCount > 0) {
    return {
      allowed: false,
      reason: `Masih terdapat ${target.studentCount} siswa di tahun ajaran ini. Pindahkan atau hapus data siswa terlebih dahulu.`,
    };
  }
  if (target.classCount > 0 && !options?.deleteClasses) {
    return {
      allowed: false,
      reason: `Masih terdapat ${target.classCount} kelas di tahun ajaran ini. Centang opsi hapus beserta kelas kosongnya atau hapus kelas terlebih dahulu.`,
    };
  }
  return { allowed: true };
}

export function evaluateClassDeletion(
  target: ClassSummary,
  options?: { force?: boolean },
): { allowed: boolean; requiresConfirmation: boolean; reason?: string } {
  if (target.student_count > 0 && !options?.force) {
    return {
      allowed: false,
      requiresConfirmation: true,
      reason: `Kelas ${target.name} masih memiliki ${target.student_count} siswa aktif. Pindahkan siswa terlebih dahulu atau konfirmasi penghapusan paksa.`,
    };
  }
  return { allowed: true, requiresConfirmation: target.student_count > 0 };
}
