/**
 * API Reference — Swagger UI over the published OpenAPI spec.
 */

'use client'

import React from 'react'
import dynamic from 'next/dynamic'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ApiHealthPill from '@/components/ApiHealthPill'
import CopyButton from '@/components/CopyButton'
import { API_CONFIG } from '@/constants/api'
import 'swagger-ui-react/swagger-ui.css'

const SwaggerUI = dynamic(() => import('swagger-ui-react'), {
  ssr: false,
  loading: () => (
    <div className="p-12 text-center">
      <div className="spinner mx-auto mb-4" />
      <p className="text-sm text-fg-muted">Loading OpenAPI spec…</p>
    </div>
  ),
})

export default function APIReferencePage() {
  const baseUrl = API_CONFIG.BASE_URL

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        <div className="container-wide space-y-6 py-8">
          <section>
            <p className="eyebrow">§ Reference</p>
            <h1 className="mt-1 text-3xl md:text-4xl">API Reference</h1>
            <p className="mt-2 max-w-2xl text-sm text-fg-secondary">
              OpenAPI 3.0 spec for the deployed Cloudflare Worker. CI fails if these paths drift from the Worker&apos;s routes. Use “Try it out”
              to call the live API; set the <span className="font-mono text-[13px]">uuid</span> header via Authorize.
            </p>
          </section>

          <div className="panel flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 text-sm">
            <span className="eyebrow">Base URL</span>
            <span className="font-mono text-[13px]">{baseUrl}</span>
            <CopyButton text={baseUrl} label="Copy" />
            <ApiHealthPill />
            <a href="/openapi.yaml" className="link ml-auto font-mono text-[12px]" download>
              openapi.yaml ↓
            </a>
          </div>

          <div className="panel swagger-canvas overflow-hidden">
            <SwaggerUI url="/openapi.yaml" docExpansion="list" defaultModelsExpandDepth={1} displayRequestDuration filter persistAuthorization />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
