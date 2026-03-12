import { Resource } from '@modelcontextprotocol/sdk/types.js';

export const resources: Resource[] = [
  {
    uri: 'neuralhire://jobs/schema',
    name: 'Job Entity Schema',
    description: 'JSON schema for the NeuralHire Job entity',
    mimeType: 'application/json',
  },
  {
    uri: 'neuralhire://candidates/schema',
    name: 'Candidate Entity Schema',
    description: 'JSON schema for the NeuralHire Candidate entity',
    mimeType: 'application/json',
  },
];

const JOB_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'Job',
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    title: { type: 'string' },
    department: { type: 'string' },
    location: { type: 'string' },
    remote: { type: 'boolean' },
    seniority: { type: 'string' },
    salary_min: { type: 'number' },
    salary_max: { type: 'number' },
    currency: { type: 'string' },
    status: { type: 'string', enum: ['open', 'filled', 'on_hold', 'cancelled'] },
    description: { type: 'string' },
    requirements: { type: 'string' },
  },
  required: ['id', 'title', 'status'],
};

const CANDIDATE_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'Candidate',
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    full_name: { type: 'string' },
    email: { type: 'string', format: 'email' },
    phone: { type: 'string' },
    linkedin_url: { type: 'string' },
    current_title: { type: 'string' },
    current_company: { type: 'string' },
    skills: { type: 'array', items: { type: 'string' } },
    seniority_level: { type: 'string' },
    location: { type: 'string' },
    expected_salary: { type: 'number' },
    source: { type: 'string' },
  },
  required: ['id', 'full_name'],
};

export function handleResourceRead(uri: string): string {
  if (uri === 'neuralhire://jobs/schema') {
    return JSON.stringify(JOB_SCHEMA, null, 2);
  }
  if (uri === 'neuralhire://candidates/schema') {
    return JSON.stringify(CANDIDATE_SCHEMA, null, 2);
  }
  throw new Error(`Unknown resource URI: ${uri}`);
}
