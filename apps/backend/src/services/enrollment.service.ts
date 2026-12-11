// AI-assisted: see AI-ATTRIBUTION.md

import {
  type EnrollmentCreate,
  type EnrollmentExit,
  type EnrollmentListItem,
  type EnrollmentOrderBy,
  type EnrollmentRead,
  type EnrollmentSummary,
  type EnrollmentUpdate,
  KIND_ENROLLMENT_DETAIL,
  type NutritionalStatus,
  type ProgramKind,
  SUBJECT_FK,
  type SubjectType,
  type UserRead,
} from '@naru/shared';
import { Prisma } from '@prisma/client';
import { HTTPException } from 'hono/http-exception';
import prisma from '../db.js';
import { toDateOnly, toDecimal } from '../utils/date.js';

type SubjectFk = 'motherId' | 'childId' | 'personId' | 'familyId';

const ENROLLMENT_SELECT = {
  id: true,
  localId: true,
  programId: true,
  motherId: true,
  childId: true,
  personId: true,
  familyId: true,
  enrolledAt: true,
  entryWeight: true,
  entryPhotoId: true,
  admissionNotes: true,
  exitedAt: true,
  exitReason: true,
  exitWeight: true,
  exitPhotoId: true,
  exitNotes: true,
  createdAt: true,
  updatedAt: true,
  pregnancyDetail: {
    select: { dueDate: true, pregnancyNumber: true, birthingAssistantId: true },
  },
  nutritionDetail: {
    select: {
      lengthAtAdmission: true,
      caretakerName: true,
      caretakerPhone: true,
      nutritionalStatus: true,
    },
  },
  studentDetail: {
    select: { school: true, classYear: true },
  },
  // Explicitly exclude deletedAt
} as const;

type EnrollmentRow = Prisma.EnrollmentGetPayload<{ select: typeof ENROLLMENT_SELECT }>;

function toEnrollmentRead(row: EnrollmentRow): EnrollmentRead {
  return {
    id: row.id,
    localId: row.localId,
    programId: row.programId,
    motherId: row.motherId,
    childId: row.childId,
    personId: row.personId,
    familyId: row.familyId,
    enrolledAt: toDateOnly(row.enrolledAt)!,
    entryWeight: toDecimal(row.entryWeight),
    entryPhotoId: row.entryPhotoId,
    admissionNotes: row.admissionNotes,
    exitedAt: toDateOnly(row.exitedAt),
    exitReason: row.exitReason,
    exitWeight: toDecimal(row.exitWeight),
    exitPhotoId: row.exitPhotoId,
    exitNotes: row.exitNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    pregnancyDetail: row.pregnancyDetail
      ? { ...row.pregnancyDetail, dueDate: toDateOnly(row.pregnancyDetail.dueDate) }
      : null,
    nutritionDetail: row.nutritionDetail ?? null,
    studentDetail: row.studentDetail ?? null,
  };
}

// The subject fields a list row shows. Community is selected with its
// deletedAt because the soft-delete extension does not filter a nested relation:
// a retired community must read as no community, as it does everywhere else.
const SUBJECT_COMMUNITY_SELECT = {
  select: { title: true, deletedAt: true },
} as const;

const LIST_SELECT = {
  ...ENROLLMENT_SELECT,
  program: { select: { id: true, name: true, kind: true, subjectType: true } },
  mother: { select: { name: true, birthDate: true, community: SUBJECT_COMMUNITY_SELECT } },
  child: { select: { name: true, birthDate: true, community: SUBJECT_COMMUNITY_SELECT } },
  person: { select: { name: true, birthDate: true, community: SUBJECT_COMMUNITY_SELECT } },
  family: { select: { familyName: true, community: SUBJECT_COMMUNITY_SELECT } },
  // The soft-delete extension only rewrites the top-level where, so the
  // nested visit filters below are spelled out.
  _count: { select: { visits: { where: { deletedAt: null } } } },
  // Same order as LATEST_VISIT_STATUS_SQL, so the status a row shows is the
  // status the `nutritionalStatus` filter matched it on.
  visits: {
    where: { deletedAt: null },
    // Cast so `as const` below doesn't make the array readonly, which Prisma rejects.
    orderBy: [{ visitDate: 'desc' }, { id: 'desc' }] as Prisma.VisitOrderByWithRelationInput[],
    take: 1,
    select: {
      visitDate: true,
      nutritionDetail: { select: { weight: true, nutritionalStatus: true } },
      pregnancyDetail: { select: { weight: true, gestationMonths: true } },
    },
  },
} as const;

type EnrollmentListRow = Prisma.EnrollmentGetPayload<{ select: typeof LIST_SELECT }>;

const ORDER_BY: Record<EnrollmentOrderBy, Prisma.EnrollmentOrderByWithRelationInput[]> = {
  enrolledAt: [{ enrolledAt: 'desc' }, { id: 'desc' }],
  // Only one subject relation is populated per row, so the other three sort keys
  // are NULL and change nothing within a program. Across subject types, Postgres
  // sorts NULLs last, so the types come out grouped.
  name: [
    { mother: { name: 'asc' } },
    { child: { name: 'asc' } },
    { person: { name: 'asc' } },
    { family: { familyName: 'asc' } },
    { id: 'asc' },
  ],
};

function toEnrollmentListItem(row: EnrollmentListRow): EnrollmentListItem {
  const { program, mother, child, person, family, _count, visits, ...rest } = row;
  const subject = mother ?? child ?? person ?? null;
  const community = (subject ?? family)?.community;
  const latest = visits[0];

  return {
    ...toEnrollmentRead(rest),
    program,
    subjectName: subject?.name ?? family?.familyName ?? null,
    subjectBirthDate: toDateOnly(subject?.birthDate),
    communityName: community && community.deletedAt === null ? community.title : null,
    visitCount: _count.visits,
    lastVisitDate: toDateOnly(latest?.visitDate),
    latestWeight:
      toDecimal(latest?.nutritionDetail?.weight) ?? toDecimal(latest?.pregnancyDetail?.weight),
    latestGestationMonths: latest?.pregnancyDetail?.gestationMonths ?? null,
    currentNutritionalStatus:
      latest?.nutritionDetail?.nutritionalStatus ?? rest.nutritionDetail?.nutritionalStatus ?? null,
  };
}

/**
 * List enrollments.
 *
 * `status` maps the two definitions in SCHEMA_V2.md §6.2: 'active' is
 * `exitedAt IS NULL`, and `onDate` is the census filter
 * `enrolledAt <= D AND (exitedAt IS NULL OR exitedAt > D)`.
 *
 * `search` matches the subject's name, and `nutritionalStatus` matches
 * `currentNutritionalStatus`, so the program roster can page on the server.
 */
export async function listEnrollments(options: {
  programId?: number;
  motherId?: number;
  childId?: number;
  personId?: number;
  familyId?: number;
  status?: 'active' | 'exited' | 'all';
  onDate?: string;
  communityId?: number;
  siteId?: number;
  search?: string;
  nutritionalStatus?: NutritionalStatus;
  orderBy?: EnrollmentOrderBy;
  skip?: number;
  limit?: number;
  user: UserRead;
}): Promise<{ enrollments: EnrollmentListItem[]; total: number }> {
  const skip = Math.max(0, options.skip || 0);
  const limit = Math.min(100, Math.max(1, options.limit || 50));

  const where: Prisma.EnrollmentWhereInput = {};

  if (options.programId !== undefined) where.programId = options.programId;
  if (options.motherId !== undefined) where.motherId = options.motherId;
  if (options.childId !== undefined) where.childId = options.childId;
  if (options.personId !== undefined) where.personId = options.personId;
  if (options.familyId !== undefined) where.familyId = options.familyId;

  const status = options.status ?? 'active';
  if (status === 'active') where.exitedAt = null;
  if (status === 'exited') where.exitedAt = { not: null };

  if (options.onDate) {
    where.enrolledAt = { lte: new Date(options.onDate) };
    where.OR = [{ exitedAt: null }, { exitedAt: { gt: new Date(options.onDate) } }];
  }

  const conditions: Prisma.EnrollmentWhereInput[] = [];

  // Community lives on the subject, and site is a rollup of community
  // (SCHEMA_V2.md §6.7) — neither is stored on the enrollment, so both filters
  // fan out across the four subject relations.
  const subjectFilter = buildSubjectLocationFilter(options.communityId, options.siteId);
  if (subjectFilter) conditions.push(subjectFilter);

  const term = options.search?.trim();
  if (term) {
    const contains = { contains: term, mode: 'insensitive' as const };
    conditions.push({
      OR: [
        { mother: { name: contains } },
        { child: { name: contains } },
        { person: { name: contains } },
        { family: { familyName: contains } },
      ],
    });
  }

  if (options.nutritionalStatus) {
    const ids = await enrollmentIdsWithCurrentStatus(options.nutritionalStatus, options.programId);
    conditions.push({ id: { in: ids } });
  }

  if (conditions.length > 0) where.AND = conditions;

  const [rows, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      skip,
      take: limit,
      select: LIST_SELECT,
      orderBy: ORDER_BY[options.orderBy ?? 'enrolledAt'],
    }) as Promise<EnrollmentListRow[]>,
    prisma.enrollment.count({ where }) as Promise<number>,
  ]);

  return { enrollments: rows.map(toEnrollmentListItem), total };
}

/**
 * The status an enrollment currently has: its latest visit's, or the one given
 * at admission when that visit recorded none. "Latest" cannot be expressed in a
 * Prisma where, so the filter resolves to an id list first. Raw SQL bypasses the
 * soft-delete extension, hence the explicit `deleted_at` checks.
 */
async function enrollmentIdsWithCurrentStatus(
  status: NutritionalStatus,
  programId: number | undefined,
): Promise<number[]> {
  const programFilter =
    programId !== undefined ? Prisma.sql`AND e.program_id = ${programId}` : Prisma.empty;

  const rows = (await prisma.$queryRaw(Prisma.sql`
    SELECT e.id
    FROM enrollments e
    LEFT JOIN nutrition_enrollment_details ned ON ned.enrollment_id = e.id
    LEFT JOIN LATERAL (
      SELECT nvd.nutritional_status
      FROM visits v
      LEFT JOIN nutrition_visit_details nvd ON nvd.visit_id = v.id
      WHERE v.enrollment_id = e.id AND v.deleted_at IS NULL
      ORDER BY v.visit_date DESC, v.id DESC
      LIMIT 1
    ) lv ON TRUE
    WHERE e.deleted_at IS NULL ${programFilter}
      AND COALESCE(lv.nutritional_status, ned.nutritional_status)::text = ${status}
  `)) as { id: number }[];

  return rows.map((row) => row.id);
}

/**
 * Whole-program counts for the roster header.
 *
 * `asOf` is the caller's today, so "this month" and "overdue" follow the field
 * worker's calendar rather than the server's UTC date. An enrollment is overdue
 * when it is active, has been visited, and no visit falls within the program's
 * interval — the same rule as the roster's OverdueBadge. Never-visited
 * enrollments are not counted.
 */
export async function getEnrollmentSummary(
  programId: number,
  asOf?: string,
): Promise<EnrollmentSummary> {
  const program = (await prisma.program.findFirst({
    where: { id: programId, deletedAt: null },
    select: { visitIntervalDays: true },
  })) as { visitIntervalDays: number | null } | null;

  if (!program) {
    throw new HTTPException(404, { message: 'Program not found' });
  }

  const today = asOf ?? new Date().toISOString().slice(0, 10);
  const monthStart = new Date(`${today.slice(0, 7)}-01`);
  const interval = program.visitIntervalDays;

  const count = (where: Prisma.EnrollmentWhereInput): Promise<number> =>
    prisma.enrollment.count({ where: { programId, ...where } }) as Promise<number>;

  const overdue = async (days: number): Promise<number> => {
    const cutoff = new Date(today);
    cutoff.setUTCDate(cutoff.getUTCDate() - days);
    return count({
      exitedAt: null,
      visits: {
        some: { deletedAt: null },
        none: { deletedAt: null, visitDate: { gte: cutoff } },
      },
    });
  };

  const [active, exited, newThisMonth, exitedThisMonth, overdueCount] = await Promise.all([
    count({ exitedAt: null }),
    count({ exitedAt: { not: null } }),
    count({ enrolledAt: { gte: monthStart } }),
    count({ exitedAt: { gte: monthStart } }),
    interval === null ? Promise.resolve(null) : overdue(interval),
  ]);

  return { active, exited, newThisMonth, exitedThisMonth, overdue: overdueCount };
}

/**
 * Get enrollment by ID
 */
export async function getEnrollmentById(
  enrollmentId: number,
  user: UserRead,
): Promise<EnrollmentRead> {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    select: ENROLLMENT_SELECT,
  });

  if (!enrollment) {
    throw new HTTPException(404, { message: 'Enrollment not found' });
  }

  return toEnrollmentRead(enrollment);
}

/**
 * Enrol a subject in a program.
 *
 * Zod has already checked that exactly one subject FK is populated. This adds
 * the three rules the database cannot express (SCHEMA_V2.md §7.5): the FK must
 * match the program's subjectType, the subject row must exist, and the detail
 * block must match the program's kind.
 */
export async function createEnrollment(data: EnrollmentCreate): Promise<EnrollmentRead> {
  const program = await prisma.program.findFirst({
    where: { id: data.programId, deletedAt: null },
    select: { id: true, kind: true, subjectType: true, active: true },
  });

  if (!program) {
    throw new HTTPException(404, { message: 'Program not found' });
  }

  if (!program.active) {
    throw new HTTPException(400, { message: 'Cannot enrol in an inactive program' });
  }

  const expectedFk = SUBJECT_FK[program.subjectType as SubjectType];
  const populatedFk = (['motherId', 'childId', 'personId', 'familyId'] as const).find(
    (key) => data[key] !== undefined && data[key] !== null,
  ) as SubjectFk;

  if (populatedFk !== expectedFk) {
    throw new HTTPException(400, {
      message: `Program expects a ${program.subjectType} subject (${expectedFk}), got ${populatedFk}`,
    });
  }

  if (
    program.subjectType === 'CHILD' &&
    (data.entryWeight === undefined || data.entryWeight === null)
  ) {
    throw new HTTPException(400, { message: 'Entry weight is required for child programs' });
  }

  const subjectId = data[expectedFk]!;
  await assertSubjectExists(program.subjectType as SubjectType, subjectId);

  const detail = assertDetailMatchesKind(program.kind as ProgramKind, data);

  await assertPhotoExists(data.entryPhotoId);

  if (data.localId) {
    const existing = await prisma.enrollment.findUnique({
      where: { localId: data.localId },
      select: { id: true },
    });

    if (existing) {
      throw new HTTPException(400, { message: 'Enrollment with this localId already exists' });
    }
  }

  if (detail.kind === 'pregnancy' && detail.value?.birthingAssistantId) {
    const ba = await prisma.birthingAssistant.findFirst({
      where: { id: detail.value.birthingAssistantId, deletedAt: null },
      select: { id: true },
    });

    if (!ba) {
      throw new HTTPException(404, { message: 'Birthing assistant not found' });
    }
  }

  try {
    const created = await prisma.enrollment.create({
      data: {
        programId: data.programId,
        [expectedFk]: subjectId,
        enrolledAt: new Date(data.enrolledAt),
        entryWeight: data.entryWeight,
        entryPhotoId: data.entryPhotoId,
        admissionNotes: data.admissionNotes,
        localId: data.localId,
        ...(detail.kind === 'pregnancy' && detail.value
          ? {
              pregnancyDetail: {
                create: {
                  ...detail.value,
                  dueDate: detail.value.dueDate ? new Date(detail.value.dueDate) : null,
                },
              },
            }
          : {}),
        ...(detail.kind === 'nutrition' && detail.value
          ? { nutritionDetail: { create: detail.value } }
          : {}),
        ...(detail.kind === 'student' && detail.value
          ? { studentDetail: { create: detail.value } }
          : {}),
      },
      select: ENROLLMENT_SELECT,
    });

    return toEnrollmentRead(created);
  } catch (error) {
    throw translateActiveEnrollmentConflict(error, program.subjectType as SubjectType);
  }
}

/**
 * Update an enrollment's admission data. The subject and the program are
 * immutable, and exiting goes through exitEnrollment.
 */
export async function updateEnrollment(
  enrollmentId: number,
  data: EnrollmentUpdate,
  user: UserRead,
): Promise<EnrollmentRead> {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    select: {
      id: true,
      exitedAt: true,
      enrolledAt: true,
      program: { select: { kind: true, subjectType: true } },
    },
  });

  if (!existing) {
    throw new HTTPException(404, { message: 'Enrollment not found' });
  }

  if (existing.program.subjectType === 'CHILD' && data.entryWeight === null) {
    throw new HTTPException(400, { message: 'Entry weight is required for child programs' });
  }

  const detail = assertDetailMatchesKind(existing.program.kind as ProgramKind, data);

  await assertPhotoExists(data.entryPhotoId);

  // enrolledAt cannot move past an existing exit — the enrollment_exit_after_entry
  // CHECK would reject it, and a 500 from Postgres is a worse answer than this.
  if (data.enrolledAt !== undefined && existing.exitedAt) {
    if (new Date(data.enrolledAt) > existing.exitedAt) {
      throw new HTTPException(400, {
        message: 'Admission date cannot be later than the exit date',
      });
    }
  }

  const updateData: Prisma.EnrollmentUncheckedUpdateInput = { updatedAt: new Date() };

  if (data.enrolledAt !== undefined) updateData.enrolledAt = new Date(data.enrolledAt);
  if (data.entryWeight !== undefined) updateData.entryWeight = data.entryWeight;
  if (data.entryPhotoId !== undefined) updateData.entryPhotoId = data.entryPhotoId;
  if (data.admissionNotes !== undefined) updateData.admissionNotes = data.admissionNotes;

  if (detail.kind === 'pregnancy' && detail.value) {
    const payload = {
      ...detail.value,
      dueDate: detail.value.dueDate ? new Date(detail.value.dueDate) : null,
    };
    updateData.pregnancyDetail = { upsert: { create: payload, update: payload } };
  }

  if (detail.kind === 'nutrition' && detail.value) {
    updateData.nutritionDetail = {
      upsert: { create: detail.value, update: detail.value },
    };
  }

  if (detail.kind === 'student' && detail.value) {
    updateData.studentDetail = { upsert: { create: detail.value, update: detail.value } };
  }

  const updated = await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: updateData,
    select: ENROLLMENT_SELECT,
  });

  return toEnrollmentRead(updated);
}

/**
 * Exit a subject from a program. Separate from update because exitedAt and
 * exitReason travel together and the pair is what ends the enrollment.
 */
export async function exitEnrollment(
  enrollmentId: number,
  data: EnrollmentExit,
  user: UserRead,
): Promise<EnrollmentRead> {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    select: { id: true, enrolledAt: true, exitedAt: true },
  });

  if (!existing) {
    throw new HTTPException(404, { message: 'Enrollment not found' });
  }

  if (existing.exitedAt) {
    throw new HTTPException(409, { message: 'Enrollment has already been exited' });
  }

  const exitedAt = new Date(data.exitedAt);

  if (exitedAt < existing.enrolledAt) {
    throw new HTTPException(400, {
      message: 'Exit date cannot be earlier than the admission date',
    });
  }

  await assertPhotoExists(data.exitPhotoId);

  const updated = await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: {
      exitedAt,
      exitReason: data.exitReason,
      exitWeight: data.exitWeight,
      exitPhotoId: data.exitPhotoId,
      exitNotes: data.exitNotes,
      updatedAt: new Date(),
    },
    select: ENROLLMENT_SELECT,
  });

  return toEnrollmentRead(updated);
}

/**
 * Undo an exit, returning the enrollment to active. Supervisor+ only —
 * workers will mis-click DIED (WEB_DESIGN_V2.md §12.9).
 *
 * This can collide with the one-active-enrollment-per-program index if the
 * subject has since been re-enrolled, which is why the conflict is translated.
 */
export async function reopenEnrollment(
  enrollmentId: number,
  user: UserRead,
): Promise<EnrollmentRead> {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    select: {
      id: true,
      exitedAt: true,
      program: { select: { subjectType: true } },
    },
  });

  if (!existing) {
    throw new HTTPException(404, { message: 'Enrollment not found' });
  }

  if (!existing.exitedAt) {
    throw new HTTPException(409, { message: 'Enrollment is already active' });
  }

  try {
    const updated = await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        exitedAt: null,
        exitReason: null,
        exitWeight: null,
        exitPhotoId: null,
        exitNotes: null,
        updatedAt: new Date(),
      },
      select: ENROLLMENT_SELECT,
    });

    return toEnrollmentRead(updated);
  } catch (error) {
    throw translateActiveEnrollmentConflict(
      error,
      existing.program.subjectType as SubjectType,
      'This subject already has a different active enrollment in this program',
    );
  }
}

/**
 * Soft delete an enrollment. Supervisor+ only.
 */
export async function deleteEnrollment(enrollmentId: number, user: UserRead): Promise<void> {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    select: { id: true },
  });

  if (!existing) {
    throw new HTTPException(404, { message: 'Enrollment not found' });
  }

  await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: { deletedAt: new Date() },
  });
}

type EnrollmentDetails = Pick<
  EnrollmentUpdate,
  'pregnancyDetail' | 'nutritionDetail' | 'studentDetail'
>;

type DetailBlock =
  | { kind: 'pregnancy'; value?: EnrollmentDetails['pregnancyDetail'] }
  | { kind: 'nutrition'; value?: EnrollmentDetails['nutritionDetail'] }
  | { kind: 'student'; value?: EnrollmentDetails['studentDetail'] }
  | { kind: null; value?: undefined };

/**
 * A PREGNANCY enrollment may only carry a PregnancyEnrollmentDetail, and
 * MIDWIFE / FAMILY_PAF carry none at all (SCHEMA_V2.md §7.5).
 */
function assertDetailMatchesKind(kind: ProgramKind, data: EnrollmentDetails): DetailBlock {
  const allowed = KIND_ENROLLMENT_DETAIL[kind];

  const supplied = (['pregnancy', 'nutrition', 'student'] as const).filter(
    (name) => data[`${name}Detail` as const] !== undefined,
  );

  const disallowed = supplied.filter((name) => name !== allowed);

  if (disallowed.length > 0) {
    throw new HTTPException(400, {
      message: allowed
        ? `Program kind ${kind} accepts only ${allowed}Detail, got ${disallowed.map((n) => `${n}Detail`).join(', ')}`
        : `Program kind ${kind} accepts no enrollment detail, got ${disallowed.map((n) => `${n}Detail`).join(', ')}`,
    });
  }

  if (!allowed) return { kind: null };

  return { kind: allowed, value: data[`${allowed}Detail` as const] } as DetailBlock;
}

const SUBJECT_LOOKUP: Record<SubjectType, (id: number) => Promise<{ id: number } | null>> = {
  MOTHER: (id) => prisma.mother.findFirst({ where: { id, deletedAt: null }, select: { id: true } }),
  CHILD: (id) => prisma.child.findFirst({ where: { id, deletedAt: null }, select: { id: true } }),
  PERSON: (id) => prisma.person.findFirst({ where: { id, deletedAt: null }, select: { id: true } }),
  FAMILY: (id) => prisma.family.findFirst({ where: { id, deletedAt: null }, select: { id: true } }),
};

async function assertSubjectExists(subjectType: SubjectType, subjectId: number): Promise<void> {
  if (!(await SUBJECT_LOOKUP[subjectType](subjectId))) {
    throw new HTTPException(404, {
      message: `${subjectType.charAt(0)}${subjectType.slice(1).toLowerCase()} not found`,
    });
  }
}

async function assertPhotoExists(fileId: number | null | undefined): Promise<void> {
  if (!fileId) return;

  const file = await prisma.file.findFirst({
    where: { id: fileId, deletedAt: null },
    select: { id: true },
  });

  if (!file) {
    throw new HTTPException(404, { message: 'File not found' });
  }
}

function buildSubjectLocationFilter(
  communityId: number | undefined,
  siteId: number | undefined,
): Prisma.EnrollmentWhereInput | null {
  if (communityId === undefined && siteId === undefined) return null;

  const match: { communityId?: number; community?: { siteId: number } } = {};
  if (communityId !== undefined) match.communityId = communityId;
  if (siteId !== undefined) match.community = { siteId };

  return {
    OR: [{ mother: match }, { child: match }, { person: match }, { family: match }],
  };
}

/**
 * P2002 here is one of the four `enrollment_one_active_*` partial unique indexes
 * (SCHEMA_V2.md §7.2). Anything else is a genuine failure and is rethrown.
 */
function translateActiveEnrollmentConflict(
  error: unknown,
  subjectType: SubjectType,
  message?: string,
): unknown {
  if (error instanceof Error && 'code' in error && error.code === 'P2002') {
    return new HTTPException(409, {
      message:
        message ??
        `This ${subjectType.toLowerCase()} already has an active enrollment in this program`,
    });
  }

  return error;
}
