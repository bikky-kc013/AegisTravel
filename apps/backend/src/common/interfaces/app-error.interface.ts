export interface AppError {
  success: false;
  message: string;
  errorCode?: string;
  errors?: Record<string, string[]>;
}

export interface AppSuccess<T = unknown> {
  success: true;
  message: string;
  data?: T;
}

export type AppResponse<T = unknown> = AppSuccess<T> | AppError;
