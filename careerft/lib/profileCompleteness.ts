export interface ProfileUser {
  name?: string;
  phone?: string;
  location?: string;
  avatar?: string;
  website?: string;
}

export interface ResumeData {
  job_title?: string;
  summary?: string;
  experience?: any[];
  education?: any[];
  skills?: any[];
  references?: any[];
  projects?: any[];
  certifications?: any[];
  social_links?: any[];
}

/**
 * Calculates candidate profile completeness score (0 - 100%)
 * Breakdown:
 * Profile Data (25%): Name (5%), Phone (5%), Location (5%), Avatar (5%), Website (5%)
 * Resume Data (75%): Job Title (7%), Summary (8%), Experience (15%), Education (10%), Skills (15%), Reference (5%), Projects (10%), Certifications (3%), Social Links (2%)
 */
export function calculateProfileCompleteness(user: ProfileUser | null, resume: ResumeData | null): number {
  let pct = 0;

  // Profile Data (25%)
  if (user?.name && user.name.trim().length > 0) pct += 5;
  if (user?.phone && user.phone.trim().length > 0) pct += 5;
  if (user?.location && user.location.trim().length > 0) pct += 5;
  if (user?.avatar && user.avatar.trim().length > 0) pct += 5;
  if (user?.website && user.website.trim().length > 0) pct += 5;

  // Resume Data (75%)
  if (resume?.job_title && resume.job_title.trim().length > 0) pct += 7;
  if (resume?.summary && resume.summary.trim().length > 0) pct += 8;
  if (Array.isArray(resume?.experience) && resume.experience.length > 0) pct += 15;
  if (Array.isArray(resume?.education) && resume.education.length > 0) pct += 10;
  if (Array.isArray(resume?.skills) && resume.skills.length > 0) pct += 15;
  if (Array.isArray(resume?.references) && resume.references.length > 0) pct += 5;
  if (Array.isArray(resume?.projects) && resume.projects.length > 0) pct += 10;
  if (Array.isArray(resume?.certifications) && resume.certifications.length > 0) pct += 3;
  if (Array.isArray(resume?.social_links) && resume.social_links.length > 0) pct += 2;

  return Math.min(100, pct);
}
