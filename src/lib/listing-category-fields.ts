import { z, type RefinementCtx } from "zod";

export const categoryFieldsShape = {
  availabilityStatus: z
    .enum(["AVAILABLE", "UNAVAILABLE", "CONTACT_FOR_AVAILABILITY"])
    .optional()
    .default("CONTACT_FOR_AVAILABILITY"),

  educationLevel: z
    .enum(["SCHOOL", "COLLEGE", "INSTITUTE"])
    .optional()
    .nullable(),
  collegeType: z
    .enum(["GOVERNMENT", "PRIVATE", "COMMUNITY"])
    .optional()
    .nullable(),
  affiliation: z.string().trim().max(120).optional().nullable(),
  programs: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  collegeFacilities: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .optional(),
  establishedYear: z.number().int().min(1800).max(2100).optional().nullable(),
  website: z.string().url().optional().nullable(),
  admissionInfo: z.string().trim().max(2000).optional().nullable(),
  eligibility: z.string().trim().max(1000).optional().nullable(),
  contactEmail: z.string().email().optional().nullable(),

  roomSharingOptions: z
    .array(z.string().trim().min(1).max(80))
    .max(20)
    .optional(),
  hostelRules: z
    .array(z.string().trim().min(1).max(160))
    .max(30)
    .optional(),
  hostelFacilities: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .optional(),
  rentalRules: z
    .array(z.string().trim().min(1).max(160))
    .max(30)
    .optional(),

  cuisine: z
    .array(z.string().trim().min(1).max(80))
    .max(30)
    .optional(),
  menuItems: z
    .array(z.string().trim().min(1).max(160))
    .max(100)
    .optional(),
  priceRange: z
    .enum(["BUDGET", "MODERATE", "PREMIUM"])
    .optional()
    .nullable(),

  subjects: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .optional(),
  classLevels: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .optional(),
  tutorQualifications: z
    .array(z.string().trim().min(1).max(160))
    .max(30)
    .optional(),
  teachingMode: z
    .enum(["ONLINE", "OFFLINE", "BOTH"])
    .optional()
    .nullable(),
  tutorExperience: z.number().int().nonnegative().max(60).optional().nullable(),
  tutorAvailability: z.string().trim().max(500).optional().nullable(),

  companyName: z.string().trim().max(120).optional().nullable(),
  salaryMin: z.number().nonnegative().optional().nullable(),
  salaryMax: z.number().nonnegative().optional().nullable(),
  jobType: z
    .enum(["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "FREELANCE"])
    .optional()
    .nullable(),
  skills: z
    .array(z.string().trim().min(1).max(120))
    .max(50)
    .optional(),
  qualifications: z
    .array(z.string().trim().min(1).max(160))
    .max(50)
    .optional(),
  applicationDeadline: z
    .string()
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      "Invalid application deadline."
    )
    .optional()
    .nullable(),
  applicationInstructions: z.string().trim().max(2000).optional().nullable(),
  applicationUrl: z.string().url().optional().nullable(),
  applicationEmail: z.string().email().optional().nullable(),

  serviceCategories: z
    .array(z.string().trim().min(1).max(120))
    .max(30)
    .optional(),
  serviceArea: z.string().trim().max(300).optional().nullable(),
  serviceAvailability: z.string().trim().max(500).optional().nullable(),
};

export type CategoryFields = z.infer<
  z.ZodObject<typeof categoryFieldsShape>
>;

export const categoryFieldsUpdateShape = {
  ...z.object(categoryFieldsShape).partial().shape,
  availabilityStatus: z
    .enum(["AVAILABLE", "UNAVAILABLE", "CONTACT_FOR_AVAILABILITY"])
    .optional(),
};

export function validateCategoryFields(
  data: CategoryFields & { category: string },
  ctx: RefinementCtx
) {
  if (
    data.category === "COLLEGE" &&
    (!data.educationLevel || !data.programs?.length)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["programs"],
      message:
        "Education level and at least one program are required.",
    });
  }

  if (
    data.category === "TUITION" &&
    (!data.subjects?.length || !data.teachingMode)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["subjects"],
      message:
        "At least one subject and a teaching mode are required.",
    });
  }

  if (
    data.category === "JOB" &&
    (!data.companyName || !data.jobType || !data.applicationDeadline)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["companyName"],
      message:
        "Company, job type and application deadline are required.",
    });
  }

  if (
    data.category === "LOCAL_SERVICE" &&
    !data.serviceCategories?.length
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["serviceCategories"],
      message:
        "At least one local service category is required.",
    });
  }

  if (
    data.salaryMin != null &&
    data.salaryMax != null &&
    data.salaryMax < data.salaryMin
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["salaryMax"],
      message: "Maximum salary cannot be below minimum salary.",
    });
  }
}

export function categoryData(
  category: string,
  data: Omit<Partial<CategoryFields>, "salaryMin" | "salaryMax"> & {
    applicationDeadline?: string | Date | null;
    salaryMin?: number | { toString(): string } | null;
    salaryMax?: number | { toString(): string } | null;
  }
) {
  const isCollege = category === "COLLEGE";
  const isHostel = category === "HOSTEL";
  const isRoom = category === "ROOM";
  const isFood = category === "FOOD";
  const isTuition = category === "TUITION";
  const isJob = category === "JOB";
  const isService = category === "LOCAL_SERVICE";

  return {
    availabilityStatus: data.availabilityStatus,
    educationLevel: isCollege ? data.educationLevel ?? null : null,
    collegeType: isCollege ? data.collegeType ?? null : null,
    affiliation: isCollege ? data.affiliation ?? null : null,
    programs: isCollege ? data.programs ?? [] : [],
    collegeFacilities: isCollege
      ? data.collegeFacilities ?? []
      : [],
    establishedYear: isCollege
      ? data.establishedYear ?? null
      : null,
    website: isCollege ? data.website ?? null : null,
    admissionInfo: isCollege ? data.admissionInfo ?? null : null,
    eligibility: isCollege ? data.eligibility ?? null : null,
    contactEmail: isCollege ? data.contactEmail ?? null : null,

    roomSharingOptions: isHostel
      ? data.roomSharingOptions ?? []
      : [],
    hostelRules: isHostel ? data.hostelRules ?? [] : [],
    hostelFacilities: isHostel
      ? data.hostelFacilities ?? []
      : [],
    rentalRules: isRoom ? data.rentalRules ?? [] : [],

    cuisine: isFood ? data.cuisine ?? [] : [],
    menuItems: isFood ? data.menuItems ?? [] : [],
    priceRange: isFood ? data.priceRange ?? null : null,

    subjects: isTuition ? data.subjects ?? [] : [],
    classLevels: isTuition ? data.classLevels ?? [] : [],
    tutorQualifications: isTuition
      ? data.tutorQualifications ?? []
      : [],
    teachingMode: isTuition ? data.teachingMode ?? null : null,
    tutorExperience: isTuition
      ? data.tutorExperience ?? null
      : null,
    tutorAvailability: isTuition
      ? data.tutorAvailability ?? null
      : null,

    companyName: isJob ? data.companyName ?? null : null,
    salaryMin: isJob
      ? data.salaryMin != null
        ? Number(data.salaryMin)
        : null
      : null,
    salaryMax: isJob
      ? data.salaryMax != null
        ? Number(data.salaryMax)
        : null
      : null,
    jobType: isJob ? data.jobType ?? null : null,
    skills: isJob ? data.skills ?? [] : [],
    qualifications: isJob ? data.qualifications ?? [] : [],
    applicationDeadline: isJob
      ? data.applicationDeadline
        ? new Date(data.applicationDeadline)
        : null
      : null,
    applicationInstructions: isJob
      ? data.applicationInstructions ?? null
      : null,
    applicationUrl: isJob ? data.applicationUrl ?? null : null,
    applicationEmail: isJob
      ? data.applicationEmail ?? null
      : null,

    serviceCategories: isService
      ? data.serviceCategories ?? []
      : [],
    serviceArea: isService ? data.serviceArea ?? null : null,
    serviceAvailability: isService
      ? data.serviceAvailability ?? null
      : null,
  };
}
