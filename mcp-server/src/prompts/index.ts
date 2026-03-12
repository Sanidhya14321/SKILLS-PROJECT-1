import { Prompt } from '@modelcontextprotocol/sdk/types.js';

export const prompts: Prompt[] = [
  {
    name: 'screen_candidate',
    description: 'Structured prompt for screening a candidate against a job',
    arguments: [
      { name: 'candidate_name', description: 'Full name of the candidate', required: true },
      { name: 'job_title', description: 'Title of the job role', required: true },
      { name: 'cv_text', description: 'Extracted CV text', required: false },
    ],
  },
  {
    name: 'draft_outreach',
    description: "Draft a personalised 3-touch cold outreach sequence for a candidate",
    arguments: [
      { name: 'candidate_name', description: 'Candidate full name', required: true },
      { name: 'job_context', description: 'Brief description of the role', required: true },
      { name: 'recruiter_tone', description: 'Tone: professional | friendly | direct', required: false },
    ],
  },
  {
    name: 'summarise_pipeline',
    description: "Generate a concise status summary of a job's hiring pipeline",
    arguments: [
      { name: 'job_title', description: 'Job title', required: true },
      { name: 'stage_counts', description: 'JSON string of stage name → count', required: true },
    ],
  },
];

export function handlePromptGet(
  name: string,
  args: Record<string, string>,
): { description: string; messages: Array<{ role: string; content: { type: string; text: string } }> } {
  switch (name) {
    case 'screen_candidate':
      return {
        description: `Screen ${args.candidate_name} for ${args.job_title}`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `You are an expert recruiter. Screen the following candidate for the role of ${args.job_title}.\n\nCandidate: ${args.candidate_name}\n\nCV:\n${args.cv_text || 'Not provided'}\n\nProvide: (1) match score 0-100, (2) top 3 strengths, (3) top 3 gaps, (4) recommendation (strong_yes/yes/maybe/no), (5) 3 interview questions.`,
            },
          },
        ],
      };
    case 'draft_outreach':
      return {
        description: `Draft outreach sequence for ${args.candidate_name}`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Draft a 3-touch cold outreach email sequence for ${args.candidate_name} regarding ${args.job_context}. Tone: ${args.recruiter_tone || 'professional'}. Each email should have: subject, body, send_delay_days. Output as JSON array.`,
            },
          },
        ],
      };
    case 'summarise_pipeline':
      return {
        description: `Pipeline summary for ${args.job_title}`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Summarise the hiring pipeline for the role "${args.job_title}". Stage counts: ${args.stage_counts}. Give a 2-3 sentence status update highlighting bottlenecks, velocity, and next actions.`,
            },
          },
        ],
      };
    default:
      throw new Error(`Unknown prompt: ${name}`);
  }
}
