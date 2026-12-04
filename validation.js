/* TaskFlow — contact form validation rules.
 * Pure functions, no DOM. Shared by the page and by tests/validation.test.mjs.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.TaskFlowValidation = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MIN = {
    name: 2,
    subject: 3,
    message: 20
  };

  var LABELS = {
    name: 'Name',
    email: 'Work email',
    subject: 'Subject',
    message: 'Message'
  };

  var ORDER = ['name', 'email', 'subject', 'message'];

  // Deliberately strict: one @, no spaces or stray dots, and a real TLD.
  var EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

  function asString(value) {
    return value === null || value === undefined ? '' : String(value);
  }

  function trim(value) {
    return asString(value).replace(/^\s+|\s+$/g, '');
  }

  function isBlank(value) {
    return trim(value).length === 0;
  }

  function label(field) {
    return LABELS[field] || field;
  }

  function validateField(field, value) {
    var raw = asString(value);
    var text = trim(raw);

    if (field === 'name') {
      if (text.length === 0) return 'Enter your name so we know who we are replying to.';
      if (text.length < MIN.name) return 'Use at least 2 characters for your name.';
      if (text.length > 80) return 'Keep your name under 80 characters.';
      return '';
    }

    if (field === 'email') {
      if (text.length === 0) return 'Enter your work email address.';
      if (/\s/.test(raw)) return 'Remove the spaces from your email address.';
      if (text.length > 254) return 'That email address is too long.';
      if (!EMAIL.test(text)) return 'Enter a full email address, like priya@northwind.com.';
      return '';
    }

    if (field === 'subject') {
      if (text.length === 0) return 'Add a subject so the message lands in the right place.';
      if (text.length < MIN.subject) return 'Use at least 3 characters for the subject.';
      if (text.length > 120) return 'Keep the subject under 120 characters.';
      return '';
    }

    if (field === 'message') {
      if (text.length === 0) return 'Tell us what your team keeps re-doing.';
      if (text.length < MIN.message) {
        return 'Add a little more detail (' + text.length + ' of ' + MIN.message + ' characters).';
      }
      if (text.length > 2000) return 'Keep the message under 2,000 characters.';
      return '';
    }

    return '';
  }

  function validateAll(values) {
    var errors = {};
    ORDER.forEach(function (field) {
      var message = validateField(field, values ? values[field] : '');
      if (message) errors[field] = message;
    });
    return {
      errors: errors,
      valid: Object.keys(errors).length === 0,
      count: Object.keys(errors).length,
      firstInvalid: ORDER.filter(function (field) { return errors[field]; })[0] || null
    };
  }

  function summary(errors) {
    var fields = ORDER.filter(function (field) { return errors[field]; });
    if (fields.length === 0) return '';
    var names = fields.map(label);
    var list = names.length === 1
      ? names[0]
      : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    return fields.length === 1
      ? 'Please fix ' + list + ' before sending.'
      : 'Please fix ' + fields.length + ' fields: ' + list + '.';
  }

  return {
    FIELDS: ORDER,
    MIN: MIN,
    LABELS: LABELS,
    validateField: validateField,
    validateAll: validateAll,
    summary: summary,
    isBlank: isBlank,
    trim: trim
  };
});
