import type { ReactNode } from 'react';
export type SheetProps = { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode };
