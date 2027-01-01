'use strict';

/**
 * Shared JSON Schema helpers for AI tool manifests.
 *
 * JSDoc type annotations use shorthand like `string[]`, `Array`, `Object`, and
 * `File`. Those are not valid JSON Schema `type` values, so every generator
 * and runtime boundary must normalize them before sending tools to a model.
 */

const JSON_SCHEMA_TYPES = new Set([
  'string',
  'number',
  'integer',
  'boolean',
  'array',
  'object',
  'null'
]);

function splitTopLevel(typeString, delimiter) {
  const parts = [];
  let current = '';
  let depth = 0;
  let quote = null;

  for (const char of typeString) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }

    if (char === '<' || char === '{' || char === '[' || char === '(') {
      depth += 1;
    } else if (char === '>' || char === '}' || char === ']' || char === ')') {
      depth = Math.max(0, depth - 1);
    }

    if (char === delimiter && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }

    current += char;
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
}

/**
 * Convert a JSDoc type expression into a valid JSON Schema object.
 */
function jsDocTypeToJsonSchema(rawType) {
  if (rawType && typeof rawType === 'object' && !Array.isArray(rawType)) {
    return normalizeSchemaValue(rawType);
  }

  if (typeof rawType !== 'string' || !rawType.trim()) {
    throw new Error(`Missing JSDoc type annotation: ${JSON.stringify(rawType)}`);
  }

  const type = rawType.trim().replace(/\?$/, '').trim();

  if (type.startsWith('{') && type.endsWith('}')) {
    return { type: 'object' };
  }

  const unionParts = splitTopLevel(type, '|');
  if (unionParts.length > 1) {
    const schemas = unionParts
      .filter(part => !/^(null|undefined|void)$/i.test(part))
      .map(part => jsDocTypeToJsonSchema(part));

    if (schemas.length === 0) return { type: 'null' };
    if (schemas.length === 1) return schemas[0];
    if (schemas.every(schema => schema.type === schemas[0].type)) return schemas[0];
    return { anyOf: schemas };
  }

  const arraySuffix = type.match(/^(.+?)\s*\[\s*\]$/);
  if (arraySuffix) {
    return {
      type: 'array',
      items: jsDocTypeToJsonSchema(arraySuffix[1])
    };
  }

  const generic = type.match(/^([A-Za-z_][\w.]*)\s*(?:\.)?<\s*(.+)\s*>$/);
  if (generic) {
    const base = generic[1].toLowerCase();
    const inner = generic[2];

    if (base === 'array' || base === 'readonlyarray' || base === 'set') {
      return {
        type: 'array',
        items: jsDocTypeToJsonSchema(inner)
      };
    }

    if (base === 'record' || base === 'partial' || base === 'required' || base === 'pick' || base === 'omit') {
      return { type: 'object' };
    }

    if (base === 'promise') {
      return jsDocTypeToJsonSchema(inner);
    }
  }

  switch (type.toLowerCase()) {
    case 'string':
    case 'char':
      return { type: 'string' };
    case 'number':
    case 'float':
    case 'double':
    case 'decimal':
      return { type: 'number' };
    case 'integer':
    case 'int':
    case 'long':
      return { type: 'integer' };
    case 'boolean':
    case 'bool':
      return { type: 'boolean' };
    case 'array':
      return { type: 'array' };
    case 'object':
      return { type: 'object' };
    case 'file':
    case 'blob':
    case 'date':
    case 'datetime':
    case 'function':
      return { type: 'string' };
    case 'null':
      return { type: 'null' };
    default:
      throw new Error(`Unsupported JSDoc type "${rawType}"`);
  }
}

/**
 * Recursively normalize a schema/parameter object so every `type` keyword is a
 * valid JSON Schema primitive type.
 */
function normalizeSchemaValue(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeSchemaValue);
  }

  if (!value || typeof value !== 'object') {
    return value;
  }

  const result = {};

  for (const [key, entry] of Object.entries(value)) {
    if (key === 'type') {
      if (typeof entry === 'string' && JSON_SCHEMA_TYPES.has(entry.trim().toLowerCase())) {
        result.type = entry.trim().toLowerCase();
      } else {
        Object.assign(result, jsDocTypeToJsonSchema(entry));
      }
      continue;
    }

    if (key === 'properties' && entry && typeof entry === 'object' && !Array.isArray(entry)) {
      result.properties = normalizeParameterMap(entry);
      continue;
    }

    if (key === 'items') {
      if (entry !== undefined) result.items = normalizeSchemaValue(entry);
      continue;
    }

    if (key === 'anyOf' || key === 'oneOf' || key === 'allOf') {
      result[key] = Array.isArray(entry)
        ? entry.map(normalizeSchemaValue)
        : normalizeSchemaValue(entry);
      continue;
    }

    result[key] = entry;
  }

  return result;
}

/**
 * Normalize a parameter map: `{ paramName: { type, description, required } }`.
 */
function normalizeParameterMap(parameters) {
  if (!parameters || typeof parameters !== 'object' || Array.isArray(parameters)) {
    return {};
  }

  const normalized = {};
  for (const [name, param] of Object.entries(parameters)) {
    normalized[name] = normalizeSchemaValue(param);
  }
  return normalized;
}

/**
 * Normalize the parameters on an array of tool definitions.
 */
function normalizeTools(tools) {
  if (!Array.isArray(tools)) return [];

  return tools.map(tool => {
    if (!tool || typeof tool !== 'object') return tool;

    if (Array.isArray(tool.parameters)) {
      return {
        ...tool,
        parameters: tool.parameters.map(param => {
          if (!param || typeof param !== 'object') return normalizeSchemaValue(param);
          const { name, ...schema } = param;
          return { name, ...normalizeSchemaValue(schema) };
        })
      };
    }

    return {
      ...tool,
      parameters: normalizeParameterMap(tool.parameters)
    };
  });
}

function collectInvalidSchemas(value, path, errors) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => collectInvalidSchemas(entry, `${path}[${index}]`, errors));
    return;
  }

  if (!value || typeof value !== 'object') return;

  if (Object.prototype.hasOwnProperty.call(value, 'type')) {
    const type = value.type;
    if (typeof type !== 'string' || !JSON_SCHEMA_TYPES.has(type)) {
      errors.push(`${path}.type = ${JSON.stringify(type)}`);
    }
  }

  for (const [key, entry] of Object.entries(value)) {
    if (key === 'type') continue;
    if (entry && (typeof entry === 'object' || Array.isArray(entry))) {
      collectInvalidSchemas(entry, `${path}.${key}`, errors);
    }
  }
}

/**
 * Fail generation if any tool parameter contains an invalid JSON Schema type.
 */
function assertValidToolSchemas(tools, context = 'tools') {
  const errors = [];

  for (const tool of tools || []) {
    const parameters = tool && tool.parameters;

    if (Array.isArray(parameters)) {
      parameters.forEach(param => {
        const paramName = param && param.name ? param.name : '<unnamed>';
        collectInvalidSchemas(param, `${context}.${tool.name}.${paramName}`, errors);
      });
      continue;
    }

    if (parameters && typeof parameters === 'object') {
      for (const [paramName, param] of Object.entries(parameters)) {
        collectInvalidSchemas(param, `${context}.${tool.name}.${paramName}`, errors);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Invalid tool schema types found:\n  ${errors.join('\n  ')}`);
  }

  return tools;
}

module.exports = {
  JSON_SCHEMA_TYPES,
  jsDocTypeToJsonSchema,
  normalizeSchemaValue,
  normalizeParameterMap,
  normalizeTools,
  assertValidToolSchemas
};
