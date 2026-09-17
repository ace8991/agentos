import { useMemo, useState } from 'react';
import { Check, Laptop, KeyRound, AlertTriangle } from 'lucide-react';
import { useStore } from '@/store/useStore';
import {
  AGENT_TOOLS,
  loadDisabledTools,
  resolveToolAvailability,
  saveDisabledTools,
  type ToolAvailability,
} from '@/lib/agent-tools';

const STATUS_LABEL: Record<ToolAvailability, string> = {
  available: 'Disponible',
  'needs-local': 'Nécessite le serveur local',
  'needs-key': 'Nécessite une clé',
};

/**
 * Tools panel — lists every agent capability, its availability
 * (online / local server / API key) and a per-tool switch.
 */
const ToolsPanel = () => {
  const backendOnline = useStore((s) => s.backendOnline);
  const backendHealth = useStore((s) => s.backendHealth);
  const [disabled, setDisabled] = useState<string[]>(() => loadDisabledTools());

  const availableTools = useMemo(
    () => (backendHealth?.available_tools as Record<string, unknown> | undefined) ?? null,
    [backendHealth],
  );

  const toggle = (id: string) => {
    const next = disabled.includes(id) ? disabled.filter((t) => t !== id) : [...disabled, id];
    setDisabled(next);
    saveDisabledTools(next);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-medium text-foreground">Outils de l’agent</h3>
        <p className="text-xs text-muted-foreground">
          Activez ou désactivez chaque capacité. Les outils qui exigent votre ordinateur s’allument dès que le serveur
          local est détecté.
        </p>
      </div>

      {!backendOnline && (
        <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <Laptop size={14} className="mt-0.5 shrink-0" />
          <span>
            Serveur local hors ligne : la conversation et les outils web fonctionnent, les fichiers, le terminal et le
            contrôle d’écran restent indisponibles.
          </span>
        </div>
      )}

      <div className="space-y-2">
        {AGENT_TOOLS.map((tool) => {
          const availability = resolveToolAvailability(tool, { backendOnline, availableTools });
          const enabled = !disabled.includes(tool.id);
          return (
            <div
              key={tool.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-foreground">{tool.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      availability === 'available'
                        ? 'bg-success/15 text-success'
                        : 'bg-accent/10 text-accent'
                    }`}
                  >
                    {STATUS_LABEL[availability]}
                  </span>
                  {tool.destructive && (
                    <span className="flex items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      <AlertTriangle size={9} /> Confirmation requise
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{tool.description}</p>
                {availability === 'needs-key' && tool.keyName && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <KeyRound size={10} /> Ajoutez la clé {tool.keyName} dans « API Keys ».
                  </p>
                )}
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => toggle(tool.id)}
                className={`mt-1 h-5 w-9 shrink-0 rounded-full border transition-colors ${
                  enabled ? 'border-primary bg-primary/70' : 'border-border bg-muted'
                }`}
                title={enabled ? 'Désactiver' : 'Activer'}
              >
                <span
                  className={`block h-4 w-4 translate-y-[1px] rounded-full bg-background transition-transform ${
                    enabled ? 'translate-x-[18px]' : 'translate-x-[2px]'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Check size={11} /> Ces réglages sont conservés dans ce navigateur.
      </p>
    </div>
  );
};

export default ToolsPanel;
