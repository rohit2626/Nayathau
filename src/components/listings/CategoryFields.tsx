import type { ChangeEvent, ReactNode } from "react";

type Category =
  | "COLLEGE"
  | "HOSTEL"
  | "ROOM"
  | "FOOD"
  | "TUITION"
  | "JOB"
  | "LOCAL_SERVICE";

type Value = string | number | boolean | null;

type Props = {
  category: Category;
  values?: Record<string, Value>;
  onChange?: (field: string, value: string) => void;
  inputClass: string;
  labelClass: string;
};

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      {children}
    </div>
  );
}

export function categoryFormData(
  formData: FormData,
  category: Category
) {
  const list = (name: string) =>
    String(formData.get(name) || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

  return {
    availabilityStatus:
      String(formData.get("availabilityStatus") || "") ||
      "CONTACT_FOR_AVAILABILITY",
    educationLevel:
      category === "COLLEGE"
        ? String(formData.get("educationLevel") || "") || null
        : null,
    collegeType:
      category === "COLLEGE"
        ? String(formData.get("collegeType") || "") || null
        : null,
    affiliation:
      category === "COLLEGE"
        ? String(formData.get("affiliation") || "") || null
        : null,
    programs:
      category === "COLLEGE" ? list("programs") : [],
    collegeFacilities:
      category === "COLLEGE" ? list("collegeFacilities") : [],
    establishedYear:
      category === "COLLEGE" &&
      String(formData.get("establishedYear") || "")
        ? Number(formData.get("establishedYear"))
        : null,
    website:
      category === "COLLEGE"
        ? String(formData.get("website") || "") || null
        : null,
    admissionInfo:
      category === "COLLEGE"
        ? String(formData.get("admissionInfo") || "") || null
        : null,
    eligibility:
      category === "COLLEGE"
        ? String(formData.get("eligibility") || "") || null
        : null,
    contactEmail:
      category === "COLLEGE"
        ? String(formData.get("contactEmail") || "") || null
        : null,

    roomSharingOptions:
      category === "HOSTEL" ? list("roomSharingOptions") : [],
    hostelRules:
      category === "HOSTEL" ? list("hostelRules") : [],
    hostelFacilities:
      category === "HOSTEL" ? list("hostelFacilities") : [],
    rentalRules:
      category === "ROOM" ? list("rentalRules") : [],

    cuisine: category === "FOOD" ? list("cuisine") : [],
    menuItems: category === "FOOD" ? list("menuItems") : [],
    priceRange:
      category === "FOOD"
        ? String(formData.get("priceRange") || "") || null
        : null,

    subjects: category === "TUITION" ? list("subjects") : [],
    classLevels:
      category === "TUITION" ? list("classLevels") : [],
    tutorQualifications:
      category === "TUITION" ? list("tutorQualifications") : [],
    teachingMode:
      category === "TUITION"
        ? String(formData.get("teachingMode") || "") || null
        : null,
    tutorExperience:
      category === "TUITION" &&
      String(formData.get("tutorExperience") || "")
        ? Number(formData.get("tutorExperience"))
        : null,
    tutorAvailability:
      category === "TUITION"
        ? String(formData.get("tutorAvailability") || "") || null
        : null,

    companyName:
      category === "JOB"
        ? String(formData.get("companyName") || "") || null
        : null,
    salaryMin:
      category === "JOB" &&
      String(formData.get("salaryMin") || "")
        ? Number(formData.get("salaryMin"))
        : null,
    salaryMax:
      category === "JOB" &&
      String(formData.get("salaryMax") || "")
        ? Number(formData.get("salaryMax"))
        : null,
    jobType:
      category === "JOB"
        ? String(formData.get("jobType") || "") || null
        : null,
    skills: category === "JOB" ? list("skills") : [],
    qualifications:
      category === "JOB" ? list("qualifications") : [],
    applicationDeadline:
      category === "JOB"
        ? String(formData.get("applicationDeadline") || "") || null
        : null,
    applicationInstructions:
      category === "JOB"
        ? String(formData.get("applicationInstructions") || "") || null
        : null,
    applicationUrl:
      category === "JOB"
        ? String(formData.get("applicationUrl") || "") || null
        : null,
    applicationEmail:
      category === "JOB"
        ? String(formData.get("applicationEmail") || "") || null
        : null,

    serviceCategories:
      category === "LOCAL_SERVICE" ? list("serviceCategories") : [],
    serviceArea:
      category === "LOCAL_SERVICE"
        ? String(formData.get("serviceArea") || "") || null
        : null,
    serviceAvailability:
      category === "LOCAL_SERVICE"
        ? String(formData.get("serviceAvailability") || "") || null
        : null,
  };
}

export default function CategoryFields({
  category,
  values,
  onChange,
  inputClass,
  labelClass,
}: Props) {
  function fieldProps(name: string) {
    if (values && onChange) {
      return {
        value: values[name] === null ? "" : String(values[name] ?? ""),
        onChange: (
          event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
        ) => onChange(name, event.target.value),
      };
    }

    return {
      name,
      defaultValue: "",
    };
  }

  return (
    <>
      <div>
        <label htmlFor="availabilityStatus" className={labelClass}>
          Availability
        </label>
        <select
          id="availabilityStatus"
          className={inputClass}
          {...fieldProps("availabilityStatus")}
        >
          <option value="CONTACT_FOR_AVAILABILITY">
            Contact for availability
          </option>
          <option value="AVAILABLE">Available</option>
          <option value="UNAVAILABLE">Unavailable</option>
        </select>
      </div>

      {category === "COLLEGE" && (
        <Section title="Education Details">
          <div>
            <label htmlFor="educationLevel" className={labelClass}>
              Education Level
            </label>
            <select
              id="educationLevel"
              required
              className={inputClass}
              {...fieldProps("educationLevel")}
            >
              <option value="">Select level</option>
              <option value="SCHOOL">School</option>
              <option value="COLLEGE">College</option>
              <option value="INSTITUTE">Institute</option>
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="collegeType" className={labelClass}>Institution Type</label>
              <select id="collegeType" className={inputClass} {...fieldProps("collegeType")}>
                <option value="">Select type</option>
                <option value="GOVERNMENT">Government</option>
                <option value="PRIVATE">Private</option>
                <option value="COMMUNITY">Community</option>
              </select>
            </div>
            <div>
              <label htmlFor="establishedYear" className={labelClass}>Established Year</label>
              <input id="establishedYear" type="number" min="1800" max="2100" className={inputClass} {...fieldProps("establishedYear")} />
            </div>
          </div>

          <div>
            <label htmlFor="programs" className={labelClass}>Programs / Courses (comma-separated)</label>
            <textarea id="programs" required rows={3} className={inputClass} {...fieldProps("programs")} />
          </div>

          <div>
            <label htmlFor="collegeFacilities" className={labelClass}>Facilities (comma-separated)</label>
            <textarea id="collegeFacilities" rows={3} className={inputClass} {...fieldProps("collegeFacilities")} />
          </div>

          <div>
            <label htmlFor="admissionInfo" className={labelClass}>Admission Information</label>
            <textarea id="admissionInfo" rows={4} className={inputClass} {...fieldProps("admissionInfo")} />
          </div>

          <div>
            <label htmlFor="eligibility" className={labelClass}>Eligibility</label>
            <textarea id="eligibility" rows={3} className={inputClass} {...fieldProps("eligibility")} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="affiliation" className={labelClass}>Affiliation</label>
              <input id="affiliation" className={inputClass} {...fieldProps("affiliation")} />
            </div>
            <div>
              <label htmlFor="website" className={labelClass}>Website</label>
              <input id="website" type="url" className={inputClass} {...fieldProps("website")} />
            </div>
          </div>

          <div>
            <label htmlFor="contactEmail" className={labelClass}>Contact Email</label>
            <input id="contactEmail" type="email" className={inputClass} {...fieldProps("contactEmail")} />
          </div>
        </Section>
      )}

      {category === "HOSTEL" && (
        <Section title="Hostel Details">
          <div>
            <label htmlFor="roomSharingOptions" className={labelClass}>Room Sharing Options (comma-separated)</label>
            <textarea id="roomSharingOptions" rows={3} className={inputClass} {...fieldProps("roomSharingOptions")} />
          </div>
          <div>
            <label htmlFor="hostelFacilities" className={labelClass}>Additional Facilities (comma-separated)</label>
            <textarea id="hostelFacilities" rows={3} className={inputClass} {...fieldProps("hostelFacilities")} />
          </div>
          <div>
            <label htmlFor="hostelRules" className={labelClass}>Rules and Restrictions (comma-separated)</label>
            <textarea id="hostelRules" rows={4} className={inputClass} {...fieldProps("hostelRules")} />
          </div>
        </Section>
      )}

      {category === "ROOM" && (
        <Section title="Rental Details">
          <div>
            <label htmlFor="rentalRules" className={labelClass}>Rental Rules and Conditions (comma-separated)</label>
            <textarea id="rentalRules" rows={4} className={inputClass} {...fieldProps("rentalRules")} />
          </div>
        </Section>
      )}

      {category === "FOOD" && (
        <Section title="Food Details">
          <div>
            <label htmlFor="cuisine" className={labelClass}>Cuisine (comma-separated)</label>
            <textarea id="cuisine" rows={3} className={inputClass} {...fieldProps("cuisine")} />
          </div>
          <div>
            <label htmlFor="menuItems" className={labelClass}>Menu / Food Items (comma-separated)</label>
            <textarea id="menuItems" rows={4} className={inputClass} {...fieldProps("menuItems")} />
          </div>
          <div>
            <label htmlFor="priceRange" className={labelClass}>Price Range</label>
            <select id="priceRange" className={inputClass} {...fieldProps("priceRange")}>
              <option value="">Select range</option>
              <option value="BUDGET">Budget</option>
              <option value="MODERATE">Moderate</option>
              <option value="PREMIUM">Premium</option>
            </select>
          </div>
        </Section>
      )}

      {category === "TUITION" && (
        <Section title="Tutor Details">
          <div>
            <label htmlFor="subjects" className={labelClass}>Subjects (comma-separated)</label>
            <textarea id="subjects" required rows={3} className={inputClass} {...fieldProps("subjects")} />
          </div>
          <div>
            <label htmlFor="classLevels" className={labelClass}>Class Levels (comma-separated)</label>
            <textarea id="classLevels" rows={3} className={inputClass} {...fieldProps("classLevels")} />
          </div>
          <div>
            <label htmlFor="tutorQualifications" className={labelClass}>Qualifications (comma-separated)</label>
            <textarea id="tutorQualifications" rows={3} className={inputClass} {...fieldProps("tutorQualifications")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="teachingMode" className={labelClass}>Teaching Mode</label>
              <select id="teachingMode" required className={inputClass} {...fieldProps("teachingMode")}>
                <option value="">Select mode</option>
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Offline</option>
                <option value="BOTH">Both</option>
              </select>
            </div>
            <div>
              <label htmlFor="tutorExperience" className={labelClass}>Experience (years)</label>
              <input id="tutorExperience" type="number" min="0" max="60" className={inputClass} {...fieldProps("tutorExperience")} />
            </div>
          </div>
          <div>
            <label htmlFor="tutorAvailability" className={labelClass}>Availability</label>
            <textarea id="tutorAvailability" rows={3} className={inputClass} {...fieldProps("tutorAvailability")} />
          </div>
        </Section>
      )}

      {category === "JOB" && (
        <Section title="Job Details">
          <div>
            <label htmlFor="companyName" className={labelClass}>Company Name</label>
            <input id="companyName" required className={inputClass} {...fieldProps("companyName")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="salaryMin" className={labelClass}>Minimum Salary (NPR)</label>
              <input id="salaryMin" type="number" min="0" className={inputClass} {...fieldProps("salaryMin")} />
            </div>
            <div>
              <label htmlFor="salaryMax" className={labelClass}>Maximum Salary (NPR)</label>
              <input id="salaryMax" type="number" min="0" className={inputClass} {...fieldProps("salaryMax")} />
            </div>
          </div>
          <div>
            <label htmlFor="jobType" className={labelClass}>Job Type</label>
            <select id="jobType" required className={inputClass} {...fieldProps("jobType")}>
              <option value="">Select type</option>
              <option value="FULL_TIME">Full Time</option>
              <option value="PART_TIME">Part Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="CONTRACT">Contract</option>
              <option value="FREELANCE">Freelance</option>
            </select>
          </div>
          <div>
            <label htmlFor="skills" className={labelClass}>Required Skills (comma-separated)</label>
            <textarea id="skills" rows={3} className={inputClass} {...fieldProps("skills")} />
          </div>
          <div>
            <label htmlFor="qualifications" className={labelClass}>Qualifications (comma-separated)</label>
            <textarea id="qualifications" rows={3} className={inputClass} {...fieldProps("qualifications")} />
          </div>
          <div>
            <label htmlFor="applicationDeadline" className={labelClass}>Application Deadline</label>
            <input id="applicationDeadline" type="datetime-local" required className={inputClass} {...fieldProps("applicationDeadline")} />
          </div>
          <div>
            <label htmlFor="applicationInstructions" className={labelClass}>Application Instructions</label>
            <textarea id="applicationInstructions" rows={4} className={inputClass} {...fieldProps("applicationInstructions")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="applicationUrl" className={labelClass}>Application URL</label>
              <input id="applicationUrl" type="url" className={inputClass} {...fieldProps("applicationUrl")} />
            </div>
            <div>
              <label htmlFor="applicationEmail" className={labelClass}>Application Email</label>
              <input id="applicationEmail" type="email" className={inputClass} {...fieldProps("applicationEmail")} />
            </div>
          </div>
        </Section>
      )}

      {category === "LOCAL_SERVICE" && (
        <Section title="Local Service Details">
          <div>
            <label htmlFor="serviceCategories" className={labelClass}>Service Categories (comma-separated)</label>
            <textarea id="serviceCategories" required rows={3} className={inputClass} {...fieldProps("serviceCategories")} />
          </div>
          <div>
            <label htmlFor="serviceArea" className={labelClass}>Service Area</label>
            <input id="serviceArea" className={inputClass} {...fieldProps("serviceArea")} />
          </div>
          <div>
            <label htmlFor="serviceAvailability" className={labelClass}>Availability Details</label>
            <textarea id="serviceAvailability" rows={3} className={inputClass} {...fieldProps("serviceAvailability")} />
          </div>
        </Section>
      )}
    </>
  );
}
