import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

const errorSchema = {
  type: 'object',
  required: ['success', 'statusCode', 'error', 'message', 'path', 'timestamp'],
  properties: {
    success: { type: 'boolean', example: false },
    statusCode: { type: 'integer', example: 400 },
    error: { type: 'string', example: 'Bad Request' },
    message: {
      oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
      example: 'Validation failed',
    },
    path: { type: 'string', example: '/api/resource' },
    timestamp: { type: 'string', format: 'date-time' },
  },
};

const successSchema = {
  type: 'object',
  required: ['success', 'data'],
  properties: {
    success: { type: 'boolean', example: true },
    data: {
      description: 'Endpoint-specific payload.',
    },
  },
};

const paginatedDataSchema = {
  type: 'object',
  required: ['items', 'meta'],
  properties: {
    items: { type: 'array', items: { type: 'object', additionalProperties: true } },
    meta: {
      type: 'object',
      required: ['page', 'limit', 'total', 'totalPages'],
      properties: {
        page: { type: 'integer', minimum: 1, example: 1 },
        limit: { type: 'integer', minimum: 1, maximum: 50, example: 10 },
        total: { type: 'integer', minimum: 0, example: 42 },
        totalPages: { type: 'integer', minimum: 0, example: 5 },
      },
    },
  },
};

export function ApiDoc(
  summary: string,
  description: string,
  options: {
    status?: 200 | 201;
    authenticated?: boolean;
    includeUnauthorized?: boolean;
    authTokenInBody?: boolean;
    fileResponse?: boolean;
    paginated?: boolean;
  } = {},
) {
  const status = options.status ?? 200;
  const decorators = [
    ApiOperation({
      summary,
      description,
      ...(options.authenticated === false || options.authTokenInBody
        ? { security: [] }
        : {}),
    }),
    ApiResponse({
      status,
      description: options.fileResponse
        ? 'Binary file download.'
        : 'Successful response wrapped as { success: true, data }.',
      ...(options.fileResponse
        ? {
            content: {
              'application/octet-stream': {
                schema: { type: 'string', format: 'binary' },
              },
            },
          }
        : {
            schema: options.paginated
              ? {
                  ...successSchema,
                  properties: {
                    ...successSchema.properties,
                    data: paginatedDataSchema,
                  },
                }
              : successSchema,
          }),
    }),
    ApiBadRequestResponse({
      description: 'Invalid input or a business rule prevents this operation.',
      schema: errorSchema,
    }),
  ];

  if (options.authenticated !== false) {
    if (!options.authTokenInBody) decorators.push(ApiBearerAuth('bearer'));
    decorators.push(
      ApiUnauthorizedResponse({
        description: 'Access token is missing, invalid, or expired.',
        schema: errorSchema,
      }),
      ApiForbiddenResponse({
        description: 'The current account does not have permission.',
        schema: errorSchema,
      }),
    );
  } else if (options.includeUnauthorized) {
    decorators.push(
      ApiUnauthorizedResponse({
        description: 'Credentials are invalid or the account cannot log in.',
        schema: errorSchema,
      }),
    );
  }

  decorators.push(
    ApiNotFoundResponse({
      description: 'The requested resource was not found.',
      schema: errorSchema,
    }),
  );
  return applyDecorators(...decorators);
}
