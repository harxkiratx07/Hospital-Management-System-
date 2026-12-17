const { HttpError } = require('./errors');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}(:\d{2})?$/;
const PHONE = /^[0-9+\-\s]{7,15}$/;

function isRealDate(s) {
  if (!DATE.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/* validate(data, schema) -> cleaned object, or throws 400 with per-field messages.
   Unknown fields are dropped (mass-assignment protection). */
function validate(data, schema) {
  const out = {};
  const errors = {};
  data = data && typeof data === 'object' ? data : {};
  for (const [key, rule] of Object.entries(schema)) {
    const label = rule.label || key;
    let val = data[key];
    const empty = val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
    if (empty) {
      if (rule.required) errors[key] = `${label} is required.`;
      else if (rule.default !== undefined) out[key] = rule.default;
      else if (key in data) out[key] = null;
      continue;
    }
    if (typeof val === 'string') val = val.trim();
    switch (rule.type) {
      case 'string':
        if (typeof val !== 'string') { errors[key] = `${label} must be text.`; break; }
        if (val.length < (rule.min || 1)) errors[key] = `${label} must be at least ${rule.min || 1} characters.`;
        else if (val.length > (rule.max || 255)) errors[key] = `${label} must be at most ${rule.max || 255} characters.`;
        else out[key] = val;
        break;
      case 'email':
        if (typeof val !== 'string' || !EMAIL.test(val) || val.length > 120) errors[key] = `${label} must be a valid email address.`;
        else out[key] = val.toLowerCase();
        break;
      case 'phone':
        if (typeof val !== 'string' || !PHONE.test(val)) errors[key] = `${label} must be a valid phone number (7-15 digits).`;
        else out[key] = val;
        break;
      case 'password':
        if (typeof val !== 'string' || val.length < 8 || val.length > 72 || !/[A-Za-z]/.test(val) || !/\d/.test(val))
          errors[key] = `${label} must be 8-72 characters with at least one letter and one number.`;
        else out[key] = val;
        break;
      case 'int': {
        const n = Number(val);
        if (!Number.isInteger(n) || n < (rule.min ?? -2147483648) || n > (rule.max ?? 2147483647))
          errors[key] = `${label} must be a whole number${rule.min !== undefined ? ` between ${rule.min} and ${rule.max}` : ''}.`;
        else out[key] = n;
        break;
      }
      case 'number': {
        const n = Number(val);
        if (!Number.isFinite(n) || n < (rule.min ?? 0) || n > (rule.max ?? 99999999))
          errors[key] = `${label} must be a valid number (${rule.min ?? 0} or more).`;
        else out[key] = Math.round(n * 100) / 100;
        break;
      }
      case 'date':
        if (typeof val !== 'string' || !isRealDate(val)) errors[key] = `${label} must be a valid date (YYYY-MM-DD).`;
        else out[key] = val;
        break;
      case 'time':
        if (typeof val !== 'string' || !TIME.test(val)) errors[key] = `${label} must be a valid time (HH:MM).`;
        else out[key] = val.length === 5 ? `${val}:00` : val;
        break;
      case 'enum':
        if (!rule.values.includes(val)) errors[key] = `${label} must be one of: ${rule.values.join(', ')}.`;
        else out[key] = val;
        break;
      case 'bool':
        out[key] = val === true || val === 1 || val === '1' || val === 'true' ? 1 : 0;
        break;
      default:
        out[key] = val;
    }
  }
  if (Object.keys(errors).length) throw new HttpError(400, Object.values(errors)[0], errors);
  return out;
}

const toId = (v, label = 'ID') => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `${label} is invalid.`);
  return n;
};

module.exports = { validate, toId, isRealDate };
