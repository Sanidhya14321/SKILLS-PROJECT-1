import { z } from 'zod';

export const CreateJobFormSchema = z.object({
  title: z.string().min(2),
  department: z.string().min(2),
  location: z.string().min(2),
  description: z.string().min(10),
  requirements: z.string().min(10),
});

export const CreateCandidateFormSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  linkedin_url: z.string().url().optional().or(z.literal('')),
  skills: z.array(z.string()).min(1),
});

export const CandidateScreenFormSchema = z.object({
  cv_text: z.string().min(30),
  job_description: z.string().min(30),
  requirements: z.string().optional(),
});

export const OutreachApprovalFormSchema = z.object({
  approved_message: z.string().min(10),
  recruiter_feedback: z.string().optional(),
});

export const OrgSettingsFormSchema = z.object({
  name: z.string().min(2),
  seats: z.number().int().min(1),
  budget_limit_usd: z.number().min(0),
});

export const UserProfileFormSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  timezone: z.string().min(2),
});

export type CreateJobForm = z.infer<typeof CreateJobFormSchema>;
export type CreateCandidateForm = z.infer<typeof CreateCandidateFormSchema>;
export type CandidateScreenForm = z.infer<typeof CandidateScreenFormSchema>;
export type OutreachApprovalForm = z.infer<typeof OutreachApprovalFormSchema>;
export type OrgSettingsForm = z.infer<typeof OrgSettingsFormSchema>;
export type UserProfileForm = z.infer<typeof UserProfileFormSchema>;
