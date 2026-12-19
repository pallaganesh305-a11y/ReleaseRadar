export const ENVIRONMENTS = ['Development', 'Staging', 'Production'];

export const DEPLOYMENT_STATUSES = [
  'Pending',
  'In Progress',
  'Successful',
  'Failed',
  'Rolled Back',
];

export const VALID_DEPLOYMENT_TRANSITIONS = {
  Pending: ['In Progress', 'Failed'],
  'In Progress': ['Successful', 'Failed'],
  Successful: ['Rolled Back'],
  Failed: [],
  'Rolled Back': [],
};

export const INCIDENT_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

export const INCIDENT_STATUSES = ['Open', 'Investigating', 'Resolved', 'Closed'];

export const VALID_INCIDENT_TRANSITIONS = {
  Open: ['Investigating', 'Resolved'],
  Investigating: ['Resolved', 'Open'],
  Resolved: ['Closed', 'Investigating'],
  Closed: [],
};

export const CHANGE_REQUEST_STATUSES = ['Pending', 'Approved', 'Rejected'];

export const AUDIT_ENTITY_TYPES = [
  'User',
  'Application',
  'Deployment',
  'Incident',
  'ChangeRequest',
  'Environment',
];

export const STATUS_COLORS = {
  Successful: '#10b981',
  Failed: '#f43f5e',
  Pending: '#f59e0b',
  'In Progress': '#0ea5e9',
  'Rolled Back': '#a855f7',
  'Not Deployed': '#71717a',
};
