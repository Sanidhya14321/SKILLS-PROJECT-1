import { CreateJobFormSchema } from '@/forms/schemas';

describe('CreateJobFormSchema', () => {
  it('validates minimal valid payload', () => {
    const parsed = CreateJobFormSchema.safeParse({
      title: 'Backend Engineer',
      department: 'Engineering',
      location: 'Berlin',
      description: 'We need a backend engineer for distributed systems',
      requirements: 'Python, FastAPI, PostgreSQL, async architecture experience',
    });
    expect(parsed.success).toBe(true);
  });
});
