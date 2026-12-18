import * as z from "zod";

export interface ErrorResponseV0<T> {
  errors: z.core.$ZodFlattenedError<z.output<T>>;
}

export interface PaginatedResponse<T> {
  items: T[];
  limit: number;
  offset: number;
  total: number;
}
