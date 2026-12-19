import { Building2, CalendarDays, ClipboardCheck, History, CalendarRange, Clock, ListChecks, ListTree, type LucideIcon, UserCog } from 'lucide-react';

export type ItemNav = { href: string; rotulo: string; icone: LucideIcon; /** só com este perfil de bloco */ gere?: boolean; /** só administrador */ admin?: boolean; semBloco?: boolean; /** escondido ao secretariado */ semSecretariado?: boolean };

export const GRUPOS: { titulo: string; itens: ItemNav[] }[] = [
  {
    titulo: 'Agendamento',
    itens: [
      { href: '/lista', rotulo: 'Lista de espera', icone: ListChecks },
      { href: '/mapa', rotulo: 'Sessões', icone: CalendarDays, semSecretariado: true },
      { href: '/mapa/mensal', rotulo: 'Mapa mensal', icone: CalendarRange },
      { href: '/operados', rotulo: 'Operados', icone: ClipboardCheck },
      { href: '/horarios', rotulo: 'Horários', icone: Clock, gere: true },
      { href: '/escala', rotulo: 'Versões da escala', icone: History, gere: true },
    ],
  },
  {
    titulo: 'Administração',
    itens: [
      { href: '/utilizadores', rotulo: 'Utilizadores', icone: UserCog, admin: true, semBloco: true },
      { href: '/blocos', rotulo: 'Blocos', icone: Building2, admin: true, semBloco: true },
      { href: '/opcoes', rotulo: 'Listas de opções', icone: ListTree, admin: true, semBloco: true },
    ],
  },
];

/** Caminho de navegação (breadcrumbs) por página. */
export const MIGALHAS: Record<string, string[]> = {
  '/lista': ['Lista de espera'],
  '/mapa': ['Sessões'],
  '/mapa/mensal': ['Sessões', 'Mapa mensal'],
  '/operados': ['Operados'],
  '/propostas/nova': ['Lista de espera', 'Nova proposta'],
  '/horarios': ['Horários'],
  '/escala': ['Versões da escala'],
  '/utilizadores': ['Administração', 'Utilizadores'],
  '/blocos': ['Administração', 'Blocos'],
  '/opcoes': ['Administração', 'Listas de opções'],
  '/conta': ['A minha conta'],
};
