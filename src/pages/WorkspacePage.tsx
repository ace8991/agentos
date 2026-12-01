import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowDownLeft, ArrowUpRight, Bell, BookOpen, Bot, Check, ChevronRight, Code2, Database, FolderKanban, Home, Infinity as InfinityIcon, Layers3, Menu, MessageSquare, Pause, Play, Plus, Plug, RotateCcw, Settings2, ShieldCheck, Target, UserRound, Workflow, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import OfficeScene from '@/components/workspace/OfficeScene';
import { agentProfiles, type AgentProfile } from '@/components/workspace/agent-profiles';
import { useStore } from '@/store/useStore';
import { loadProjects, PROJECTS_UPDATED_EVENT } from '@/lib/projects';
import { cn } from '@/lib/utils';

const SettingsModal = lazy(() => import('@/components/SettingsModal'));

function IconControl({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={label} onClick={onClick}>{children}</Button></TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>;
}

export default function WorkspacePage() {
  const navigate = useNavigate();
  const backendOnline = useStore(s => s.backendOnline);
  const status = useStore(s => s.status);
  const history = useStore(s => s.history);
  const entries = useStore(s => s.entries);
  const currentStep = useStore(s => s.currentStep);
  const maxSteps = useStore(s => s.maxSteps);
  const task = useStore(s => s.task);
  const openSettingsFor = useStore(s => s.openSettingsFor);
  const [selected, setSelected] = useState<AgentProfile | null>(null);
  const [panel, setPanel] = useState<'agents' | 'activity' | 'performance' | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [animated, setAnimated] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [projects, setProjects] = useState(loadProjects);
  useEffect(() => {
    const sync = () => setProjects(loadProjects());
    window.addEventListener(PROJECTS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(PROJECTS_UPDATED_EVENT, sync);
  }, []);
  const running = status === 'running';
  const completed = history.filter(run => run.status === 'done').length;
  const progress = task ? Math.min(100, Math.round(currentStep / Math.max(1, maxSteps) * 100)) : 0;
  const knowledge = projects.reduce((count, project) => count + project.knowledge.length, 0);
  const navItems = [
    { icon: Home, label: 'Workspace', action: () => navigate('/') },
    { icon: Bot, label: 'Agents', action: () => setPanel('agents') },
    { icon: Workflow, label: 'Workflows', action: () => openSettingsFor('scheduled') },
    { icon: FolderKanban, label: 'Projets', action: () => navigate('/cowork') },
    { icon: BookOpen, label: 'Connaissances', action: () => { openSettingsFor('data'); } },
    { icon: Activity, label: 'Activité', action: () => setPanel('activity') },
    { icon: Plug, label: 'Connecteurs', action: () => openSettingsFor('connectors') },
    { icon: Settings2, label: 'Réglages', action: () => openSettingsFor('general') },
  ];
  const navigation = <nav className="workspace-navigation" aria-label="Navigation principale">{navItems.map((item, i) => <Button key={item.label} variant="ghost" className={cn('workspace-nav-item', i === 0 && 'is-active')} onClick={() => { item.action(); setMobileNav(false); }}><item.icon /><span>{item.label}</span>{i === 0 && <span className="nav-indicator" />}</Button>)}</nav>;

  return <div className={cn('workspace-theme', !animated && 'motion-paused')}>
    <header className="workspace-header">
      <div className="workspace-brand"><InfinityIcon /><div><strong>Agent<span>OS</span></strong><small>MULTI-AGENT CONTROL CENTER</small></div><span className="brand-edition">ULTRA</span></div>
      <div className="header-heading"><h1>AI-Agent Control Interface<span className="version-tag">3D</span></h1><p>Votre intelligence. Un espace. Des possibilités infinies.</p></div>
      <div className="header-actions"><span className={cn('system-badge', backendOnline && 'online')}><i />{backendOnline ? 'Système connecté' : 'Mode en ligne'}</span><IconControl label="Activité et notifications" onClick={() => setPanel('activity')}><Bell /></IconControl><IconControl label="Mon compte" onClick={() => openSettingsFor('account')}><UserRound /></IconControl><div className="mobile-menu"><IconControl label="Ouvrir le menu" onClick={() => setMobileNav(true)}><Menu /></IconControl></div></div>
    </header>

    <div className="workspace-layout">
      <aside className="workspace-sidebar">{navigation}<div className="sidebar-bottom"><div className="sidebar-divider" /><Button variant="ghost" onClick={() => navigate('/chat')}><MessageSquare />Chat</Button><Button variant="ghost" onClick={() => navigate('/code')}><Code2 />Code Studio<ArrowUpRight /></Button><div className="sidebar-version"><span className="tiny-dot" />AgentOS Ultra<span>v2.0</span></div></div></aside>
      <main className="workspace-main">
        <div className="workspace-topline"><div><span className="section-eyebrow">CENTRE DE COMMANDE</span><h2>Votre espace de travail</h2></div><Button size="sm" className="new-task" onClick={() => navigate('/chat')}><Plus />Nouvelle tâche</Button></div>
        <div className="scene-meta"><span><span className="tiny-dot" />6 profils d’agents</span><span><Layers3 />Workspace principal</span><span className="scene-live">VUE INTERACTIVE</span></div>
        <div className="office-stage">
          <OfficeScene animated={animated} />
          <div className="office-labels">{agentProfiles.map(agent => <Button key={agent.id} variant="ghost" className={cn('agent-tag', `agent-${agent.position}`, selected?.id === agent.id && 'selected')} onClick={() => setSelected(agent)} aria-label={`Ouvrir ${agent.name}, ${agent.role}`}><agent.icon /><span><strong>{agent.name}<span className="agent-tag-dot" /></strong><small>{agent.role}</small></span></Button>)}</div>
          <div className="scene-controls"><span><span className="tiny-dot" />ESPACE 01</span><div><IconControl label={animated ? 'Mettre les animations en pause' : 'Activer les animations'} onClick={() => setAnimated(value => !value)}>{animated ? <Pause /> : <Play />}</IconControl><IconControl label="Réinitialiser la vue" onClick={() => { setSelected(null); setAnimated(!window.matchMedia('(prefers-reduced-motion: reduce)').matches); }}><RotateCcw /></IconControl></div></div>
        </div>
        <div className="workspace-shortcuts"><Button variant="ghost" onClick={() => navigate('/chat')}><MessageSquare /><span>Conversation</span><ArrowUpRight /></Button><Button variant="ghost" onClick={() => navigate('/code')}><Code2 /><span>Code Studio</span><ArrowUpRight /></Button><Button variant="ghost" onClick={() => navigate('/cowork')}><Layers3 /><span>Cowork</span><ArrowUpRight /></Button><Button variant="ghost" onClick={() => navigate('/parlor')}><Activity /><span>Parlor</span><ArrowUpRight /></Button></div>
      </main>

      <aside className="workspace-insights">
        <section className="insight-section"><div className="insight-heading"><h3><Activity />Équipe d’agents</h3><span className="small-badge">6 PROFILS</span></div><div className="agent-activity">{agentProfiles.map(agent => <Button key={agent.id} variant="ghost" className="activity-row" onClick={() => setSelected(agent)}><agent.icon /><strong>{agent.name}</strong><span>{agent.role}</span><ChevronRight /></Button>)}</div><div className="section-footnote"><span className="tiny-dot" />{running ? 'Une tâche en cours d’exécution' : 'Prêt pour votre prochaine tâche'}</div></section>
        <section className="insight-section"><div className="insight-heading"><h3><Workflow />Workflow</h3><IconControl label="Ouvrir les automatisations" onClick={() => openSettingsFor('scheduled')}><ArrowUpRight /></IconControl></div><Button variant="ghost" className="workflow-current" onClick={() => navigate('/dashboard')}><span className="workflow-symbol"><Workflow /></span><span><strong>{running ? 'Exécution en cours' : 'Aucune tâche active'}</strong><small>{task || 'Votre prochaine mission commence ici'}</small></span><ChevronRight /></Button><div className="workflow-pipeline">{agentProfiles.slice(1, 4).map((agent, i) => <div className="pipeline-step" key={agent.id}><agent.icon /><span>{agent.role.split(' ')[0]}</span><small>{agent.name}</small>{i < 2 && <ChevronRight className="pipeline-arrow" />}</div>)}<div className="pipeline-step"><Check /><span>Livraison</span><small>RÉSULTAT</small></div></div><Button variant="ghost" className="workflow-link" onClick={() => navigate('/cowork')}>Ouvrir Cowork<ArrowUpRight /></Button></section>
        <section className="insight-section performance-section"><div className="insight-heading"><h3><Activity />Performance</h3><span className="period-label">Votre espace</span></div><div className="performance-metrics"><div><Check /><small>Tâches<br />terminées</small><strong>{completed}</strong><span>Historique</span></div><div><Zap /><small>Étapes<br />exécutées</small><strong>{currentStep}</strong><span>Session</span></div><div><Target /><small>Progression<br />de la tâche</small><strong>{progress}<em>%</em></strong><span>{running ? 'En cours' : 'En attente'}</span></div></div><div className="performance-baseline"><div className="baseline-grid" /><div className="baseline-line" /><span>{history.length ? `${history.length} sessions enregistrées` : 'En attente de votre première mission'}</span></div></section>
        <div className="insights-footer"><ShieldCheck /><span>Vous gardez le contrôle.</span><span className="tiny-dot" /></div>
      </aside>
    </div>

    <footer className="workspace-statusbar"><div className="statusbar-title"><span className="statusbar-icon"><Layers3 /></span><div><strong>Workspace Status</strong><small><span className="tiny-dot" />{backendOnline ? 'Serveur local connecté' : 'Serveur local déconnecté'}</small></div></div><div><Bot /><span>Agents<strong>{running ? '1 en activité' : '6 profils prêts'}</strong></span></div><div><Workflow /><span>Workflows<strong>{running ? '1 en cours' : 'Aucun actif'}</strong></span></div><div><FolderKanban /><span>Projets<strong>{projects.length} enregistrés</strong></span></div><div><Database /><span>Connaissances<strong>{knowledge} documents</strong></span></div><div><Activity /><span>Connexion<strong>{backendOnline ? 'Connecté' : 'Local hors ligne'}</strong></span></div></footer>

    <Sheet open={mobileNav} onOpenChange={setMobileNav}><SheetContent side="left" className="workspace-theme workspace-mobile-sheet"><SheetTitle>AgentOS Ultra</SheetTitle><SheetDescription>Votre espace de travail</SheetDescription>{navigation}</SheetContent></Sheet>
    <Sheet open={!!selected || !!panel} onOpenChange={open => { if (!open) { setSelected(null); setPanel(null); } }}><SheetContent className="workspace-theme workspace-detail-sheet"><SheetTitle>{selected ? selected.name : panel === 'agents' ? 'Votre équipe' : 'Activité du workspace'}</SheetTitle><SheetDescription>{selected ? selected.role : 'État réel de votre espace de travail'}</SheetDescription>{selected ? <div className="agent-detail"><selected.icon /><p>{selected.description}</p><span className="small-badge">PROFIL DE TRAVAIL</span><Button onClick={() => navigate(selected.route)}>Ouvrir {selected.route === '/code' ? 'Code Studio' : selected.route === '/parlor' ? 'Parlor' : selected.route === '/cowork' ? 'Cowork' : 'le chat'}<ArrowUpRight /></Button></div> : panel === 'agents' ? <div className="detail-agent-list">{agentProfiles.map(agent => <Button variant="ghost" key={agent.id} onClick={() => setSelected(agent)}><agent.icon /><span>{agent.name}<small>{agent.role}</small></span><ChevronRight /></Button>)}</div> : <div className="detail-activity"><p>{backendOnline ? 'Le serveur local est connecté.' : 'Le serveur local est déconnecté. Le chat reste accessible selon vos fournisseurs configurés.'}</p>{entries.length ? entries.slice(0, 12).map(entry => <div key={entry.id}><Activity /><span>{entry.action || entry.reasoning || entry.type}</span></div>) : <div className="empty-activity"><ArrowDownLeft /><p>Aucune activité dans cette session.</p><Button onClick={() => navigate('/chat')}>Nouvelle tâche<Plus /></Button></div>}</div>}</SheetContent></Sheet>
    <Suspense fallback={null}><SettingsModal /></Suspense>
  </div>;
}