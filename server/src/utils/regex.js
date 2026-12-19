function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildCaseInsensitiveRegex(term) {
  if (typeof term !== 'string') {
    return null;
  }
  const trimmed = term.trim();
  if (!trimmed) {
    return null;
  }
  return new RegExp(escapeRegex(trimmed), 'i');
}

module.exports = {
  escapeRegex,
  buildCaseInsensitiveRegex,
};
