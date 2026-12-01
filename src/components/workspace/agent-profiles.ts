import { Crown, Search, Paintbrush, Megaphone, Layers3, Headphones } from 'lucide-react';

export const agentProfiles = [
  { id: 'orion', name: 'ORION', role: 'Orchestration', description: 'Planification et coordination de vos tâches.', icon: Crown, position: 'orion', route: '/cowork' },
  { id: 'nova', name: 'NOVA', role: 'Recherche', description: 'Recherche, analyse et synthèse de documents.', icon: Search, position: 'nova', route: '/chat' },
  { id: 'aura', name: 'AURA', role: 'Design & création', description: 'Création de sites et d’applications.', icon: Paintbrush, position: 'aura', route: '/code' },
  { id: 'pulse', name: 'PULSE', role: 'Communication', description: 'Rédaction et préparation de vos contenus.', icon: Megaphone, position: 'pulse', route: '/chat' },
  { id: 'atlas', name: 'ATLAS', role: 'Développement', description: 'Code, projets et opérations techniques.', icon: Layers3, position: 'atlas', route: '/code' },
  { id: 'lyra', name: 'LYRA', role: 'Assistant vocal', description: 'Conversations vocales et vision avec Parlor.', icon: Headphones, position: 'lyra', route: '/parlor' },
] as const;

export type AgentProfile = (typeof agentProfiles)[number];