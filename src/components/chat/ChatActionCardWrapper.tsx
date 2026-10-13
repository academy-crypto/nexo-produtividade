/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface ChatActionCardWrapperProps {
  children: React.ReactNode;
  borderClass?: string;
  bgClass?: string;
}

export default function ChatActionCardWrapper({
  children,
  borderClass = 'border-success',
  bgClass = 'bg-success/[0.05]/[0.08]',
}: ChatActionCardWrapperProps) {
  return (
    <div className={`mt-2.5 rounded-r-md border-l-4 ${borderClass} ${bgClass} py-1.5 pl-3 pr-2 space-y-1.5`}>
      {children}
    </div>
  );
}
