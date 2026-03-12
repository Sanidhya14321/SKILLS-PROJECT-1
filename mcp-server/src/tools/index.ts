import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { AxiosInstance } from 'axios';

export const candidateTools: Tool[] = [
  {
    name: 'search_candidates',
    description: 'Search candidates in NeuralHire by free-text query and optional filters.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        query: { type: 'string', description: 'Free-text search query' },
        job_id: { type: 'string', description: 'Filter by associated job ID' },
        skills: { type: 'array', items: { type: 'string' }, description: 'Required skill tags' },
        seniority: { type: 'string', description: 'Seniority level filter (junior/mid/senior/staff)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_candidate',
    description: 'Retrieve full candidate profile including application history.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'Candidate UUID' },
      },
      required: ['id'],
    },
  },
  {
    name: 'create_candidate',
    description: 'Create a new candidate record in NeuralHire.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        full_name: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        linkedin_url: { type: 'string' },
        current_title: { type: 'string' },
        current_company: { type: 'string' },
        skills: { type: 'array', items: { type: 'string' } },
        seniority_level: { type: 'string' },
        location: { type: 'string' },
      },
      required: ['full_name'],
    },
  },
  {
    name: 'update_candidate',
    description: 'Patch an existing candidate record.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'Candidate UUID' },
        updates: { type: 'object', description: 'Fields to patch' },
      },
      required: ['id', 'updates'],
    },
  },
];

export const jobTools: Tool[] = [
  {
    name: 'search_jobs',
    description: 'Search open jobs in NeuralHire.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        query: { type: 'string', description: 'Free-text query' },
        status: { type: 'string', description: 'Job status filter (open/filled/on_hold)' },
        client_id: { type: 'string', description: 'Filter by client UUID' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_job',
    description: 'Retrieve job detail including pipeline stages and applicant count.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'Job UUID' },
      },
      required: ['id'],
    },
  },
];

export const pipelineTools: Tool[] = [
  {
    name: 'list_applications',
    description: 'List applications for a job, optionally filtered by stage.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        job_id: { type: 'string' },
        stage: { type: 'string', description: 'Stage name filter' },
      },
      required: ['job_id'],
    },
  },
  {
    name: 'move_application',
    description: 'Move an application to a different pipeline stage.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        application_id: { type: 'string' },
        new_stage_id: { type: 'string' },
      },
      required: ['application_id', 'new_stage_id'],
    },
  },
  {
    name: 'add_activity',
    description: 'Log a note, call, or email event on a candidate.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        candidate_id: { type: 'string' },
        type: { type: 'string', description: 'Activity type: note | call | email | stage_change' },
        subject: { type: 'string' },
        body: { type: 'string' },
      },
      required: ['candidate_id', 'type', 'subject'],
    },
  },
  {
    name: 'get_pipeline_summary',
    description: 'Return per-stage applicant counts and velocity stats for a job.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        job_id: { type: 'string' },
      },
      required: ['job_id'],
    },
  },
];

export const allTools = [...candidateTools, ...jobTools, ...pipelineTools];

export async function handleToolCall(
  name: string,
  args: Record<string, unknown>,
  api: AxiosInstance,
): Promise<string> {
  try {
    switch (name) {
      case 'search_candidates': {
        const res = await api.get('/candidates', { params: { search: args.query, ...args } });
        return JSON.stringify(res.data);
      }
      case 'get_candidate': {
        const res = await api.get(`/candidates/${args.id}`);
        return JSON.stringify(res.data);
      }
      case 'create_candidate': {
        const res = await api.post('/candidates', args);
        return JSON.stringify(res.data);
      }
      case 'update_candidate': {
        const res = await api.patch(`/candidates/${args.id}`, args.updates);
        return JSON.stringify(res.data);
      }
      case 'search_jobs': {
        const res = await api.get('/jobs', { params: { search: args.query, ...args } });
        return JSON.stringify(res.data);
      }
      case 'get_job': {
        const res = await api.get(`/jobs/${args.id}`);
        return JSON.stringify(res.data);
      }
      case 'list_applications': {
        const res = await api.get('/applications', { params: args });
        return JSON.stringify(res.data);
      }
      case 'move_application': {
        const res = await api.patch(`/applications/${args.application_id}`, { stage_id: args.new_stage_id });
        return JSON.stringify(res.data);
      }
      case 'add_activity': {
        const res = await api.post('/activities', args);
        return JSON.stringify(res.data);
      }
      case 'get_pipeline_summary': {
        const res = await api.get(`/jobs/${args.job_id}`);
        return JSON.stringify({ job: res.data, summary: 'Pipeline summary requested' });
      }
      default:
        return JSON.stringify({ error: `Unknown tool: ${name}` });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return JSON.stringify({ error: msg });
  }
}
