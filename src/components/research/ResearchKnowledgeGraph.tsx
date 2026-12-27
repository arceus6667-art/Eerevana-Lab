import React, { useEffect, useMemo, useState } from 'react';
import { GitBranch, RefreshCw, Search, ShieldCheck, ZoomIn, ZoomOut } from 'lucide-react';
import { authFetch } from '../../lib/firebase.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { Button, Input } from '../ui/Primitives.tsx';
import type { KnowledgeGraphEdge, KnowledgeGraphNode } from '../../types/research.ts';

const KIND_STYLES: Record<
  KnowledgeGraphNode['kind'],
  { fill: string; stroke: string; label: string }
> = {
  domain: { fill: '#0C1427', stroke: '#38BDF8', label: 'Research Domain' },
  project: { fill: '#5B4B8A', stroke: '#C4B5FD', label: 'Research Project' },
  researcher: { fill: '#0891B2', stroke: '#A5F3FC', label: 'Researcher' },
  publication: { fill: '#1E293B', stroke: '#94A3B8', label: 'Publication / Book' },
  contribution: { fill: '#15803D', stroke: '#86EFAC', label: 'CRediT Contribution' },
  reference: { fill: '#B45309', stroke: '#FDE68A', label: 'Reference' },
};

export function ResearchKnowledgeGraph({
  compact = false,
  useAuthenticatedScope = false,
}: {
  compact?: boolean;
  useAuthenticatedScope?: boolean;
}) {
  const { profile } = useAuth();
  const [nodes, setNodes] = useState<KnowledgeGraphNode[]>([]);
  const [edges, setEdges] = useState<KnowledgeGraphEdge[]>([]);
  const [scope, setScope] = useState<string>('Public Open Science Graph Only');
  const [loading, setLoading] = useState(true);
  const [domainFilter, setDomainFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const loadGraph = async () => {
    setLoading(true);
    try {
      const res =
        useAuthenticatedScope && profile
          ? await authFetch('/api/knowledge-graph')
          : await fetch('/api/knowledge-graph');
      if (res.ok) {
        const data = await res.json();
        setNodes(data.nodes ?? []);
        setEdges(data.edges ?? []);
        setScope(data.scope || 'Public Open Science Graph Only');
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadGraph();
  }, [useAuthenticatedScope, profile?.id]);

  const domains = useMemo(() => {
    const set = new Set<string>();
    nodes.forEach((n) => {
      if (n.domain) set.add(n.domain);
    });
    return ['All', ...Array.from(set).sort()];
  }, [nodes]);

  const filteredNodes = useMemo(() => {
    return nodes.filter((n) => {
      if (domainFilter !== 'All' && n.domain && n.domain !== domainFilter) {
        return false;
      }
      if (search.trim()) {
        const hay = `${n.label} ${n.subtitle} ${n.kind} ${n.domain ?? ''}`.toLowerCase();
        return hay.includes(search.toLowerCase());
      }
      return true;
    });
  }, [nodes, domainFilter, search]);

  const filteredNodeIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes],
  );

  const filteredEdges = useMemo(
    () =>
      edges.filter(
        (e) => filteredNodeIds.has(e.source) && filteredNodeIds.has(e.target),
      ),
    [edges, filteredNodeIds],
  );

  // Deterministic scientific constellation layout by entity tier
  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    const tiers: KnowledgeGraphNode['kind'][] = [
      'domain',
      'project',
      'researcher',
      'publication',
      'contribution',
      'reference',
    ];
    const width = 920;
    const height = compact ? 400 : 500;
    const cx = width / 2;
    const cy = height / 2;

    tiers.forEach((tier, tIndex) => {
      const group = filteredNodes.filter((n) => n.kind === tier);
      if (group.length === 0) return;
      const radiusX = tIndex === 0 ? 115 : Math.min(410, 150 + tIndex * 65);
      const radiusY = tIndex === 0 ? 75 : Math.min(height / 2 - 42, 105 + tIndex * 36);
      group.forEach((node, idx) => {
        const angle = (idx / Math.max(1, group.length)) * Math.PI * 2 + tIndex * 0.55;
        map.set(node.id, {
          x: cx + Math.cos(angle) * radiusX,
          y: cy + Math.sin(angle) * radiusY,
        });
      });
    });

    return map;
  }, [filteredNodes, compact]);

  const selectedNode = filteredNodes.find((n) => n.id === selectedId) || null;
  const connectedEdges = selectedNode
    ? filteredEdges.filter(
        (e) => e.source === selectedNode.id || e.target === selectedNode.id,
      )
    : [];

  return (
    <section className="border border-[#E2DFD7] bg-white">
      <div className="border-b border-[#E2DFD7] bg-[#0C1427] px-6 py-4 text-[#FAF9F6] flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] text-[#38BDF8] flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            {scope}
          </p>
          <h2 className="mt-0.5 font-editorial text-xl font-medium flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[#38BDF8]" />
            Interactive Research Knowledge Graph
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out graph"
            className="border border-[#253559] p-1.5 text-[#CBD5E1] hover:bg-[#14203B] cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in graph"
            className="border border-[#253559] p-1.5 text-[#CBD5E1] hover:bg-[#14203B] cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <Button variant="outlineDark" size="sm" onClick={() => void loadGraph()}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Controls */}
      <div className="border-b border-[#E2DFD7] bg-[#FAF9F6] px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {domains.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDomainFilter(d)}
              className={`px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                domainFilter === d
                  ? 'bg-[#0C1427] text-[#FAF9F6]'
                  : 'bg-white border border-[#E2DFD7] text-[#475569] hover:text-[#060B18]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter nodes..."
            className="h-8 pl-8 text-xs"
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-12">
        <div className="lg:col-span-8 overflow-auto bg-[#060B18] p-4 relative">
          {loading ? (
            <div className="flex h-[360px] items-center justify-center font-mono text-xs text-[#94A3B8]">
              Building authorization-scoped research graph...
            </div>
          ) : filteredNodes.length === 0 ? (
            <div className="flex h-[320px] items-center justify-center text-center text-xs text-[#94A3B8] px-6">
              No authorized research nodes match your filter criteria. Private projects remain hidden from unauthorized users.
            </div>
          ) : (
            <svg
              viewBox={`0 0 920 ${compact ? 400 : 500}`}
              className="w-full h-auto"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              role="img"
              aria-label="Interactive Research Knowledge Graph visualization"
            >
              {/* Edges */}
              {filteredEdges.map((edge) => {
                const a = positions.get(edge.source);
                const b = positions.get(edge.target);
                if (!a || !b) return null;
                const isHighlighted =
                  selectedId === edge.source || selectedId === edge.target;
                return (
                  <line
                    key={edge.id}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={isHighlighted ? '#38BDF8' : '#334155'}
                    strokeOpacity={isHighlighted ? 0.95 : 0.45}
                    strokeWidth={isHighlighted ? 2 : 1}
                  />
                );
              })}

              {/* Nodes */}
              {filteredNodes.map((node) => {
                const pos = positions.get(node.id);
                if (!pos) return null;
                const style = KIND_STYLES[node.kind];
                const isSelected = selectedId === node.id;
                const r = node.kind === 'domain' ? 16 : node.kind === 'project' ? 12 : 9;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      r={isSelected ? r + 4 : r}
                      fill={style.fill}
                      stroke={isSelected ? '#FAF9F6' : style.stroke}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <text
                      y={r + 13}
                      textAnchor="middle"
                      fill="#E2E8F0"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {node.label.length > 26
                        ? `${node.label.slice(0, 24)}…`
                        : node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Inspector & Legend */}
        <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E2DFD7] p-5 space-y-5 text-xs">
          <div>
            <p className="font-mono text-[11px] text-[#5B4B8A]">
              Graph Summary ({filteredNodes.length} Nodes · {filteredEdges.length} Relations)
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {(Object.keys(KIND_STYLES) as Array<KnowledgeGraphNode['kind']>).map((k) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1.5 border border-[#E2DFD7] bg-[#FAF9F6] px-2 py-0.5 font-mono text-[10px] text-[#334155]"
                >
                  <span
                    className="h-2 w-2 inline-block"
                    style={{ backgroundColor: KIND_STYLES[k].fill, border: `1px solid ${KIND_STYLES[k].stroke}` }}
                  />
                  {KIND_STYLES[k].label}
                </span>
              ))}
            </div>
          </div>

          {selectedNode ? (
            <div className="border border-[#E2DFD7] bg-[#FAF9F6] p-4 space-y-2">
              <p className="font-mono text-[11px] text-[#0891B2]">
                {KIND_STYLES[selectedNode.kind].label} · {selectedNode.visibility}
              </p>
              <h3 className="font-editorial text-base font-medium text-[#060B18]">
                {selectedNode.label}
              </h3>
              <p className="text-[#475569]">{selectedNode.subtitle}</p>
              {connectedEdges.length > 0 && (
                <div className="border-t border-[#E2DFD7] pt-2 space-y-1">
                  <p className="font-mono text-[10px] text-[#64748B]">
                    Connected Relationships ({connectedEdges.length})
                  </p>
                  {connectedEdges.slice(0, 6).map((e) => {
                    const peerId = e.source === selectedNode.id ? e.target : e.source;
                    const peer = filteredNodes.find((n) => n.id === peerId);
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => setSelectedId(peerId)}
                        className="block w-full text-left font-mono text-[11px] text-[#060B18] hover:text-[#0891B2] truncate cursor-pointer"
                      >
                        → [{e.relation}] {peer?.label || peerId}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="border border-[#E2DFD7] bg-[#FAF9F6] p-4 text-[#475569]">
              Select any node in the graph to inspect verified relationships across domains, projects, researchers, publications, and authorized CRediT contributions.
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
