import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAcademicYearDeletion,
  evaluateClassDeletion,
  formatAcademicYearLabel,
  hasRedundantTaPrefix,
  normalizeAcademicYearName,
} from './academicManagement';

test('normalizeAcademicYearName strips redundant TA prefixes', () => {
  assert.equal(normalizeAcademicYearName('2027/2028'), '2027/2028');
  assert.equal(normalizeAcademicYearName('TA 2027/2028'), '2027/2028');
  assert.equal(normalizeAcademicYearName('  TA   TA 2027/2028  '), '2027/2028');
  assert.equal(normalizeAcademicYearName('ta. 2028/2029'), '2028/2029');
});

test('formatAcademicYearLabel avoids doubled TA prefix', () => {
  assert.equal(formatAcademicYearLabel('2026/2027'), 'TA 2026/2027');
  assert.equal(formatAcademicYearLabel('TA 2027/2028'), 'TA 2027/2028');
  assert.equal(hasRedundantTaPrefix('TA 2027/2028'), true);
  assert.equal(hasRedundantTaPrefix('2027/2028'), false);
});

test('evaluateAcademicYearDeletion enforces safety rules', () => {
  assert.equal(
    evaluateAcademicYearDeletion(
      { id: 1, name: '2026/2027', is_active: 0, classCount: 0, studentCount: 0 },
      1,
    ).allowed,
    false,
  );
  assert.equal(
    evaluateAcademicYearDeletion(
      { id: 2, name: '2026/2027', is_active: 1, classCount: 0, studentCount: 0 },
      3,
    ).allowed,
    false,
  );
  assert.equal(
    evaluateAcademicYearDeletion(
      { id: 3, name: '2026/2027', is_active: 0, classCount: 16, studentCount: 537 },
      3,
      { deleteClasses: true },
    ).allowed,
    false,
  );
  assert.equal(
    evaluateAcademicYearDeletion(
      { id: 4, name: 'TA 2027/2028', is_active: 0, classCount: 24, studentCount: 0 },
      4,
      { deleteClasses: false },
    ).allowed,
    false,
  );
  assert.equal(
    evaluateAcademicYearDeletion(
      { id: 4, name: 'TA 2027/2028', is_active: 0, classCount: 24, studentCount: 0 },
      4,
      { deleteClasses: true },
    ).allowed,
    true,
  );
});

test('evaluateClassDeletion blocks accidental removal when students exist', () => {
  assert.equal(
    evaluateClassDeletion({ id: 1, name: '4A', academic_year_id: 2, student_count: 32 }).allowed,
    false,
  );
  assert.equal(
    evaluateClassDeletion({ id: 1, name: '4A', academic_year_id: 2, student_count: 32 }, { force: true }).allowed,
    true,
  );
  assert.equal(
    evaluateClassDeletion({ id: 50, name: '1A', academic_year_id: 3, student_count: 0 }).allowed,
    true,
  );
});
