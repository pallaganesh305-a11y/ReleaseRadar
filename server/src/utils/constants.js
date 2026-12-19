const ROLES = {
  ADMIN: 'Admin',
  DEVELOPER: 'Developer',
};

const ENVIRONMENTS = ['Development', 'Staging', 'Production'];

const DEPLOYMENT_STATUSES = [
  'Pending',
  'In Progress',
  'Successful',
  'Failed',
  'Rolled Back',
];

const VALID_DEPLOYMENT_TRANSITIONS = {
  Pending: ['In Progress', 'Failed'],
  'In Progress': ['Successful', 'Failed'],
  Successful: ['Rolled Back'],
  Failed: [],
  'Rolled Back': [],
};

const INCIDENT_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

const INCIDENT_STATUSES = ['Open', 'Investigating', 'Resolved', 'Closed'];

const VALID_INCIDENT_TRANSITIONS = {
  Open: ['Investigating', 'Resolved'],
  Investigating: ['Resolved', 'Open'],
  Resolved: ['Closed', 'Investigating'],
  Closed: [],
};

const CHANGE_REQUEST_STATUSES = ['Pending', 'Approved', 'Rejected'];

const ENVIRONMENT_STATUSES = ['Not Deployed', ...DEPLOYMENT_STATUSES];

const AUDIT_ENTITY_TYPES = [
  'User',
  'Application',
  'Deployment',
  'Incident',
  'ChangeRequest',
  'Environment',
];

module.exports = {
  ROLES,
  ENVIRONMENTS,
  DEPLOYMENT_STATUSES,
  VALID_DEPLOYMENT_TRANSITIONS,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  VALID_INCIDENT_TRANSITIONS,
  CHANGE_REQUEST_STATUSES,
  ENVIRONMENT_STATUSES,
  AUDIT_ENTITY_TYPES,
};
