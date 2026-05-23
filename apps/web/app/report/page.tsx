'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { LocationPicker } from '@/components/location-picker';
import { createIncident } from '@/lib/api';
import { INCIDENT_TYPES, INCIDENT_TYPE_LABELS } from '@/lib/constants';
import type { IncidentCreated, IncidentType } from '@/lib/types';

const incidentTypeSchema = z.enum([
  'physical_assault',
  'sexual_assault',
  'harassment',
  'stalking',
  'domestic_violence',
  'threat',
  'other',
]);

const locationSchema = z.object({
  lat: z.number().gte(-90).lte(90),
  lng: z.number().gte(-180).lte(180),
});

const schema = z.object({
  incident_type: incidentTypeSchema,
  description: z
    .string()
    .min(20, 'Please describe what happened in at least 20 characters.')
    .max(4000, 'Please keep the description under 4000 characters.'),
  location: locationSchema.optional().refine((value) => value !== undefined, {
    message: 'Click on the map to set a location.',
  }),
});

interface FormValues {
  incident_type: IncidentType;
  description: string;
  location?: { lat: number; lng: number };
}

const DEFAULT_VALUES: FormValues = {
  incident_type: 'harassment',
  description: '',
  location: undefined,
};

export default function ReportPage() {
  const [result, setResult] = useState<IncidentCreated | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
  });

  const mutation = useMutation({
    mutationFn: createIncident,
    onSuccess: (data) => {
      setResult(data);
      reset(DEFAULT_VALUES);
    },
  });

  const onSubmit = handleSubmit((values) => {
    if (!values.location) return;
    mutation.mutate({
      incident_type: values.incident_type,
      description: values.description,
      latitude: values.location.lat,
      longitude: values.location.lng,
    });
  });

  if (result) {
    return (
      <div className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Report received
          </h1>
          <p className="text-sm text-slate-600">
            Your report has been recorded as anonymous synthetic data for this demo.
          </p>
        </header>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Reporter reference
          </div>
          <div className="mt-1 font-mono text-lg text-slate-900">
            {result.reporter_reference}
          </div>
          <p className="mt-3 text-sm text-slate-600">
            This reference is random and not linked to your identity. Keep it
            only if you want a way to refer back to this specific report.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setResult(null)}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Submit another report
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Report an incident
        </h1>
        <p className="text-sm text-slate-600">
          Anonymous by design. No account, no contact details. Reports submitted
          here in the demo become synthetic data on the map.
        </p>
      </header>

      <div className="space-y-2">
        <label
          htmlFor="incident_type"
          className="text-sm font-medium text-slate-900"
        >
          Type of incident
        </label>
        <select
          id="incident_type"
          {...register('incident_type')}
          className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
        >
          {INCIDENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {INCIDENT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="description"
          className="text-sm font-medium text-slate-900"
        >
          What happened
        </label>
        <textarea
          id="description"
          rows={6}
          {...register('description')}
          placeholder="A short description in your own words. At least 20 characters."
          className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500"
        />
        {errors.description && (
          <p className="text-xs text-red-700">{errors.description.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium text-slate-900">Location</span>
        <p className="text-xs text-slate-600">
          Click on the map to place a pin. The coordinates are stored as a
          PostGIS geography point; no street address is recorded.
        </p>
        <Controller
          control={control}
          name="location"
          render={({ field }) => (
            <LocationPicker
              value={field.value ?? null}
              onChange={(value) => field.onChange(value)}
            />
          )}
        />
        {errors.location && (
          <p className="text-xs text-red-700">{errors.location.message}</p>
        )}
      </div>

      {mutation.isError && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Submission failed: {(mutation.error as Error)?.message ?? 'unknown error'}.
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isSubmitting || mutation.isPending}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {mutation.isPending ? 'Submitting…' : 'Submit report'}
        </button>
        <span className="text-xs text-slate-500">
          Demo: this writes a record to the local synthetic database.
        </span>
      </div>
    </form>
  );
}
