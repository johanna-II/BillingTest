/**
 * MIT License
 */

import React from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export default function LicensePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        <div className="container-prose py-12">
          <p className="eyebrow">§ License</p>
          <h1 className="mt-1 mb-2 text-4xl">MIT License</h1>
          <p className="mb-8 font-mono text-[13px] text-fg-muted">Copyright (c) 2023 merryjane.btc</p>

          <div className="space-y-5 font-serif text-[17px] leading-relaxed text-fg-secondary">
            <p>
              Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
              files (the &quot;Software&quot;), to deal in the Software without restriction, including without limitation the rights to use,
              copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
              Software is furnished to do so, subject to the following conditions:
            </p>
            <p>The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.</p>
            <p className="border-l-2 border-line-strong pl-4 text-[15px] uppercase tracking-wide">
              The software is provided &quot;as is&quot;, without warranty of any kind, express or implied, including but not limited to the
              warranties of merchantability, fitness for a particular purpose and noninfringement. In no event shall the authors or copyright
              holders be liable for any claim, damages or other liability, whether in an action of contract, tort or otherwise, arising from,
              out of or in connection with the software or the use or other dealings in the software.
            </p>
          </div>

          <p className="mt-10 text-sm">
            <a href="https://opensource.org/licenses/MIT" target="_blank" rel="noopener noreferrer" className="link">
              opensource.org/licenses/MIT ↗
            </a>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
