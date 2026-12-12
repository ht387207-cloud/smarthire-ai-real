export const EXPERIENCE_LEVELS = [
  { value: 'entry', label: 'Entry Level (0-2 years)' },
  { value: 'mid', label: 'Mid Level (3-5 years)' },
  { value: 'senior', label: 'Senior Level (5-8 years)' },
  { value: 'lead', label: 'Lead / Principal (8+ years)' },
  { value: 'executive', label: 'Executive / Leadership' },
]

export const WORK_MODES = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'on_site', label: 'On-Site' },
]

export const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
]

export const APPLICATION_STATUSES = [
  { value: 'applied', label: 'Applied', color: 'blue' },
  { value: 'under_review', label: 'Under Review', color: 'amber' },
  { value: 'shortlisted', label: 'Shortlisted', color: 'emerald' },
  { value: 'interview', label: 'Interview Scheduled', color: 'purple' },
  { value: 'offered', label: 'Offered', color: 'green' },
  { value: 'rejected', label: 'Rejected', color: 'rose' },
  { value: 'withdrawn', label: 'Withdrawn', color: 'slate' },
]

export const SKILL_CATEGORIES: Record<string, string[]> = {
  'Languages': ['Python', 'TypeScript', 'JavaScript', 'Java', 'Go', 'C++', 'SQL', 'Rust', 'Ruby', 'PHP'],
  'Frontend': ['React', 'Next.js', 'Vue.js', 'Tailwind CSS', 'Redux', 'HTML5/CSS3', 'Angular', 'Svelte'],
  'Backend': ['FastAPI', 'Node.js', 'Django', 'Express.js', 'Spring Boot', 'GraphQL', 'RESTful APIs', 'PostgreSQL'],
  'DevOps & Cloud': ['Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'CI/CD Pipelines', 'Terraform', 'Linux'],
  'AI / Data Science': ['Machine Learning', 'PyTorch', 'TensorFlow', 'LLMs', 'NLP', 'Pandas', 'Scikit-Learn', 'Vector DBs'],
}

export const MAX_FILE_SIZE_MB = 10
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

export const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/msword': ['.docx'],
  'application/octet-stream': ['.pdf', '.docx'],
}
