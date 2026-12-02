import { ShieldAlert } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';

export default function PermissaoNegada({ descricao }: { descricao: string }) {
  return <EmptyState icon={ShieldAlert} titulo="Sem permissão" descricao={descricao} />;
}
