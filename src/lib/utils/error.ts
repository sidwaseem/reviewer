import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export function createErrorResponse(error: unknown, status: number = 500) {
  console.error('API Error:', error);

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Validation Error', details: (error as any).errors },
      { status: 400 }
    );
  }

  if (error instanceof Error) {
    return NextResponse.json(
      { error: error.message },
      { status }
    );
  }

  return NextResponse.json(
    { error: 'An unexpected error occurred' },
    { status }
  );
}
