import * as z from "zod";

export interface ErrorResponseV0<T> {
  errors: z.core.$ZodFlattenedError<z.output<T>>;
}

export interface PaginatedResponseV0<T> {
  items: T[];
  limit: number;
  page: number;
  total: number;
}
