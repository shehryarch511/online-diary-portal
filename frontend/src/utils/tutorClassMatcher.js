// Utility for matching a tutor's targetClasses string against a student's class & section.
// Supports:
// - "All Classes" / "All" / empty -> matches every student
// - Grade ranges: "Playgroup - KG", "Grade 1 - 5", "Class 6 - 8 (Middle)", "Grade 9 - 10 (Matric)", "9-10"
// - Specific grade (all sections): "Grade 9", "Class 9", "9th", "Playgroup", "Nursery", "KG"
// - Specific class + section: "Grade 9 (A)", "9-A", "9A", "Grade 9-A", "Class 9 Section A", "Playgroup (B)"
// - Comma-separated combinations: "Grade 8 (A), Grade 9 (A)"

const NON_SECTION_DESCRIPTORS = new Set([
  'all',
  'all sections',
  'all section',
  'matric',
  'ssc',
  'matric / ssc',
  'matric/ssc',
  'primary',
  'middle',
  'high',
  'secondary',
  'inter',
  'intermediate',
  'fsc',
  'f.sc',
  'ics',
  'icom',
  'i.com',
  'f.sc / ics / i.com',
  'cambridge',
  'o-level',
  'o-levels',
  'olevel',
  'olevels',
  'a-level',
  'a-levels',
  'alevel',
  'alevels',
  'science',
  'arts',
  'nursery to 12th',
]);

const normalizeText = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const normalizeBaseKey = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/**
 * Maps a class/grade name (without section) to a numeric grade level:
 *   Playgroup -> -2
 *   Nursery   -> -1
 *   KG / Prep ->  0
 *   Grade 1..12 -> 1..12
 * Returns null for unrecognized / custom class names.
 */
export const parseGradeNameToLevel = (raw) => {
  const s = normalizeText(raw);
  if (!s) return null;

  if (/^(?:play\s*group|pg|p\.g\.?|pre[\s-]*nursery)$/i.test(s)) return -2;
  if (/^(?:nursery|nurs\.?)$/i.test(s)) return -1;
  if (/^(?:kg|k\.g\.?|kindergarten|prep)$/i.test(s)) return 0;

  const numMatch = s.match(/^(?:(?:grade|class|cls|std|standard)\s*)?(\d{1,2})(?:st|nd|rd|th)?(?:\s*(?:class|grade))?$/i);
  if (numMatch) {
    const n = parseInt(numMatch[1], 10);
    if (!Number.isNaN(n) && n >= 1 && n <= 16) return n;
  }

  return null;
};

/**
 * Clean a raw section string like "Section A", "Sec B", "A" -> "a".
 */
const normalizeSection = (raw, knownSections = null) => {
  let s = normalizeText(raw);
  if (!s) return null;

  // Strip leading "section" / "sec" / "sec."
  s = s.replace(/^(?:section|sec\.?)\s+/i, '').trim();
  if (!s) return null;

  if (knownSections && knownSections.has(s)) {
    return s;
  }
  if (NON_SECTION_DESCRIPTORS.has(s)) {
    return null;
  }
  return s;
};

/**
 * Collect known lowercase section names from school classes list (e.g. 'a', 'b', 'c').
 */
const getKnownSections = (classes = []) => {
  const set = new Set();
  (classes || []).forEach((c) => {
    const sec = normalizeText(c?.section);
    if (sec) set.add(sec);
  });
  return set;
};

/**
 * Parses a single comma-separated target class token into a structured matcher.
 */
export const parseTargetClassToken = (rawToken, knownSections = null) => {
  const cleaned = normalizeText(rawToken);
  if (!cleaned) return null;

  // 1. Wildcard: "All Classes", "All", "All Classes (Nursery to 12th)", "Any"
  if (
    /^all(?:\s+(?:classes|grades|sections|levels))?(?:\s*\(.*\))?$/i.test(cleaned) ||
    /^any(?:\s+(?:class|grade|section))?$/i.test(cleaned) ||
    /\ball\s+classes\b/i.test(cleaned)
  ) {
    return { type: 'all' };
  }

  // 2. Grade range: "Playgroup - KG", "Grade 1 - 5", "Class 9 - 10 (Matric / SSC)", "9-10"
  const rangeRegex =
    /^(?:(?:class|grade|cls)\s*)?(play\s*group|pg|p\.g\.?|nursery|kg|k\.g\.?|kindergarten|prep|\d{1,2}(?:st|nd|rd|th)?)\s*(?:-|–|—|to)\s*(?:(?:class|grade|cls)\s*)?(play\s*group|pg|p\.g\.?|nursery|kg|k\.g\.?|kindergarten|prep|\d{1,2}(?:st|nd|rd|th)?)(?:\s*\(.*\))?$/i;
  const rangeMatch = cleaned.match(rangeRegex);
  if (rangeMatch) {
    const startLvl = parseGradeNameToLevel(rangeMatch[1]);
    const endLvl = parseGradeNameToLevel(rangeMatch[2]);
    if (startLvl !== null && endLvl !== null) {
      return {
        type: 'range',
        min: Math.min(startLvl, endLvl),
        max: Math.max(startLvl, endLvl),
      };
    }
  }

  // 3. Standalone school level keywords
  if (/^primary$/i.test(cleaned)) return { type: 'range', min: 1, max: 5 };
  if (/^middle$/i.test(cleaned)) return { type: 'range', min: 6, max: 8 };
  if (/^(?:matric|ssc)$/i.test(cleaned)) return { type: 'range', min: 9, max: 10 };
  if (/^(?:inter|intermediate|f\.?sc|ics|i\.?com|hssc)$/i.test(cleaned)) {
    return { type: 'range', min: 11, max: 12 };
  }

  // 4. Parenthetical format: "Grade 9 (A)", "9 (A)", "Playgroup (B)", "Grade 9 (Section A)", "Grade 9 (All Sections)"
  const parenMatch = cleaned.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const left = parenMatch[1].trim();
    const inside = parenMatch[2].trim();
    const gradeLevel = parseGradeNameToLevel(left);
    const section = normalizeSection(inside, knownSections);
    return {
      type: 'single',
      gradeLevel,
      baseKey: normalizeBaseKey(left),
      section,
    };
  }

  // 5. Exact single grade with NO section: "Grade 9", "Class 9", "9th", "9", "Playgroup", "Nursery", "KG"
  const exactGrade = parseGradeNameToLevel(cleaned);
  if (exactGrade !== null) {
    return {
      type: 'single',
      gradeLevel: exactGrade,
      baseKey: normalizeBaseKey(cleaned),
      section: null,
    };
  }

  // 6. Explicit "section" / "sec" keyword: "Grade 9 Section A", "9 Sec B", "Nursery section A"
  const explicitSecMatch = cleaned.match(
    /^(?:(?:class|grade|cls)\s*)?(play\s*group|pg|p\.g\.?|nursery|kg|k\.g\.?|kindergarten|prep|\d{1,2}(?:st|nd|rd|th)?)\s*(?:[-–—]\s*)?(?:section|sec\.?)\s+([a-z0-9]+)$/i
  );
  if (explicitSecMatch) {
    const gradeLevel = parseGradeNameToLevel(explicitSecMatch[1]);
    const section = normalizeSection(explicitSecMatch[2], knownSections);
    if (gradeLevel !== null) {
      return {
        type: 'single',
        gradeLevel,
        baseKey: normalizeBaseKey(explicitSecMatch[1]),
        section,
      };
    }
  }

  // 7. Numeric grade + single-letter section: "9A", "9-A", "9 - A", "9 A", "9th-A", "Grade 9-A", "Grade 9 A", "Class 10C"
  const numSecSingleMatch = cleaned.match(
    /^(?:(?:class|grade|cls)\s*)?(\d{1,2})(?:st|nd|rd|th)?\s*(?:[-–—]\s*|\s+)?([a-z])$/i
  );
  if (numSecSingleMatch) {
    const gradeLevel = parseInt(numSecSingleMatch[1], 10);
    const section = numSecSingleMatch[2].toLowerCase();
    return {
      type: 'single',
      gradeLevel,
      baseKey: `grade${gradeLevel}`,
      section,
    };
  }

  // 8. Numeric grade + dash + multi-character section name: "Grade 9 - Red", "9-Blue"
  const numDashSecMatch = cleaned.match(
    /^(?:(?:class|grade|cls)\s*)?(\d{1,2})(?:st|nd|rd|th)?\s*[-–—]\s*([a-z][a-z0-9]*)$/i
  );
  if (numDashSecMatch) {
    const gradeLevel = parseInt(numDashSecMatch[1], 10);
    const section = normalizeSection(numDashSecMatch[2], knownSections);
    return {
      type: 'single',
      gradeLevel,
      baseKey: `grade${gradeLevel}`,
      section,
    };
  }

  // 9. Early-years grade + dash/space + section: "Playgroup-A", "Playgroup A", "Nursery-B", "KG A"
  const earlySecMatch = cleaned.match(
    /^(play\s*group|pg|p\.g\.?|nursery|kg|k\.g\.?|kindergarten|prep)\s*(?:[-–—]\s*|\s+)([a-z0-9]+)$/i
  );
  if (earlySecMatch) {
    const gradeLevel = parseGradeNameToLevel(earlySecMatch[1]);
    const section = normalizeSection(earlySecMatch[2], knownSections);
    if (gradeLevel !== null) {
      return {
        type: 'single',
        gradeLevel,
        baseKey: normalizeBaseKey(earlySecMatch[1]),
        section,
      };
    }
  }

  // 10. Custom class name fallback (e.g. "O-Levels / Cambridge", "A-Levels", "Montessori")
  return {
    type: 'single',
    gradeLevel: null,
    baseKey: normalizeBaseKey(cleaned),
    section: null,
  };
};

/**
 * Resolves a student's class info ({ gradeLevel, baseKey, section }) from `data.classes` or `student.class`.
 */
export const resolveStudentClassInfo = (student, classes = []) => {
  if (!student) return null;

  const knownSections = getKnownSections(classes);

  const clsObj = (classes || []).find(
    (c) =>
      (student.cid != null && (String(c.cid) === String(student.cid) || String(c.id) === String(student.cid))) ||
      (student.class &&
        (normalizeText(c.cname || c.name) === normalizeText(student.class) ||
          normalizeText(`${c.cname || c.name} (${c.section || ''})`) === normalizeText(student.class)))
  );

  if (clsObj) {
    const cname = String(clsObj.cname || clsObj.name || '').trim();
    const section = normalizeSection(clsObj.section, knownSections);
    return {
      gradeLevel: parseGradeNameToLevel(cname),
      baseKey: normalizeBaseKey(cname),
      section,
    };
  }

  if (student.class) {
    const parsed = parseTargetClassToken(student.class, knownSections);
    if (parsed && parsed.type === 'single') {
      return {
        gradeLevel: parsed.gradeLevel,
        baseKey: parsed.baseKey,
        section: parsed.section,
      };
    }
  }

  return null;
};

/**
 * Checks whether a single parsed targetClasses token matches a resolved student class info.
 */
const doesTokenMatchStudentInfo = (token, studentInfo) => {
  if (!token) return false;
  if (token.type === 'all') return true;
  if (!studentInfo) return false;

  if (token.type === 'range') {
    if (studentInfo.gradeLevel === null) return false;
    return studentInfo.gradeLevel >= token.min && studentInfo.gradeLevel <= token.max;
  }

  if (token.type === 'single') {
    // Compare grade / class name
    if (token.gradeLevel !== null && studentInfo.gradeLevel !== null) {
      if (token.gradeLevel !== studentInfo.gradeLevel) return false;
    } else if (token.baseKey && studentInfo.baseKey) {
      if (token.baseKey !== studentInfo.baseKey) return false;
    } else {
      return false;
    }

    // If tutor target specifies a section (e.g. "9-A" or "Grade 9 (A)"), section MUST match strictly!
    if (token.section) {
      return Boolean(studentInfo.section) && studentInfo.section === token.section;
    }

    // No section specified in tutor target (e.g. "Grade 9") -> matches all sections of that grade
    return true;
  }

  return false;
};

/**
 * Returns true if a tutor's `targetClasses` string allows teaching `student`.
 * Empty/null targetClasses is treated as "All Classes" (consistent with UI display).
 */
export const doesTutorMatchStudent = (targetClasses, student, classes = []) => {
  const raw = String(targetClasses || '').trim();
  if (!raw) return true; // Empty targetClasses defaults to "All Classes"

  const knownSections = getKnownSections(classes);
  const tokens = raw
    .split(/[,;\n]+/)
    .map((part) => parseTargetClassToken(part, knownSections))
    .filter(Boolean);

  if (tokens.length === 0) return true;

  // If any token is "All Classes", immediately match
  if (tokens.some((t) => t.type === 'all')) return true;

  const studentInfo = resolveStudentClassInfo(student, classes);
  if (!studentInfo) return false;

  return tokens.some((t) => doesTokenMatchStudentInfo(t, studentInfo));
};

/**
 * Returns true if a tutor's `targetClasses` matches at least one student in `students`.
 * If `students` is empty (parent has no linked children yet), only "All Classes" tutors match.
 */
export const doesTutorMatchAnyStudent = (targetClasses, students = [], classes = []) => {
  const raw = String(targetClasses || '').trim();
  if (!raw) return true;

  const knownSections = getKnownSections(classes);
  const tokens = raw
    .split(/[,;\n]+/)
    .map((part) => parseTargetClassToken(part, knownSections))
    .filter(Boolean);

  if (tokens.length === 0 || tokens.some((t) => t.type === 'all')) return true;
  if (!students || students.length === 0) return false;

  return students.some((student) => {
    const info = resolveStudentClassInfo(student, classes);
    if (!info) return false;
    return tokens.some((t) => doesTokenMatchStudentInfo(t, info));
  });
};
