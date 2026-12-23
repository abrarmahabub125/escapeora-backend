/** Shared application-wide types. */

/** A single structured validation issue attached to a validation error. */
export interface ValidationIssue {
  field: string;
  message: string;
  code: string;
}

/** Payload attached to the request by the authenticate middleware. */
export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

/** Common pagination metadata for list endpoints. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
