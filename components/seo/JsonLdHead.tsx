'use client';

import React from 'react';

export interface JsonLdHeadProps {
  schema?: string | Record<string, any> | null;
}

export default function JsonLdHead({ schema }: JsonLdHeadProps) {
  if (!schema) return null;

  let jsonString = '';
  if (typeof schema === 'string') {
    jsonString = schema.trim();
  } else if (typeof schema === 'object') {
    try {
      jsonString = JSON.stringify(schema);
    } catch {
      return null;
    }
  }

  // Strip wrapping <script> tags if user entered full tag
  if (jsonString.startsWith('<script') && jsonString.endsWith('</script>')) {
    jsonString = jsonString
      .replace(/^<script[^>]*>/i, '')
      .replace(/<\/script>$/i, '')
      .trim();
  }

  if (!jsonString) return null;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonString }}
    />
  );
}
