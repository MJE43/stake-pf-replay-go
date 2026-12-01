import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { IconArrowLeft, IconBroadcast, IconDownload, IconDots, IconRefresh, IconTrash } from '@tabler/icons-react';
import { DeleteStream, ExportCSV } from '@wails/go/livehttp/LiveModule';
import { LiveExplorerTable } from '@/components/live/LiveExplorerTable';
import { SeedCadence } from '@/components/live/SeedCadence';
import { Button } from '@/components/ui/button';
import { CopyableField } from '@/components/ui/copyable-field';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/components/ui/use-toast';
import { useCadenceStream } from '@/hooks/useCadenceStream';
import './live-stream-detail.css';

export default function LiveStreamDetailPage({ streamId }: { streamId?: string }) {
  const { id } = useParams();
  const activeId = streamId ?? id;
  return activeId ? <LiveStreamDetail key={activeId} streamId={activeId} /> : null;
}

function LiveStreamDetail({ streamId }: { streamId: string }) {
  const navigate = useNavigate();
  const { data, error, isConnected, isLoadingHistory, refresh } = useCadenceStream(streamId);
  const [exporting, setExporting] = useState(false);

  async function exportCsv() {
    setExporting(true);
    try {
      const path = await ExportCSV(streamId);
      toast.success('CSV saved to ' + path);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setExporting(false);
    }
  }

  async function deleteStream() {
    if (!window.confirm('Delete this stream and all associated data?')) return;
    try {
      await DeleteStream(streamId);
      navigate('/live');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : String(cause));
    }
  }

  return (
    <div className="cadence-view">
      <header className="cadence-title">
        <Button asChild variant="ghost" size="icon"><Link to="/live" aria-label="Back to live streams"><IconArrowLeft size={18} /></Link></Button>
        <span className="cadence-icon" aria-hidden="true"><IconBroadcast size={22} /></span>
        <h1 className="workspace-title">Live stream cadence</h1>
      </header>
      {error ? (
        <div className="cadence-empty" role="alert">
          <p>Couldn’t load stream history</p>
          <span>{error.message}</span>
          <Button className="mt-2" size="sm" variant="outline" onClick={refresh}>Retry</Button>
        </div>
      ) : !data ? (
        <div role="status" className="space-y-3">
          <p className="text-sm text-muted-foreground">Loading seed history…</p>
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-[220px] w-full" />
        </div>
      ) : (
        <>
          <div className="cadence-toolbar">
            <span className="cadence-status" data-live={isConnected}>
              <i aria-hidden="true" /> {isConnected ? 'Receiving updates' : 'No recent updates'}
            </span>
            <span>Current nonce <strong>{data.currentNonce?.toLocaleString() ?? '—'}</strong></span>
            <span>Last round <strong>{data.lastRoundAt === null ? '—' : new Date(data.lastRoundAt).toLocaleTimeString()}</strong></span>
            <div className="cadence-actions">
              <Button variant="outline" size="sm" onClick={exportCsv} disabled={exporting} className="gap-1.5">
                <IconDownload size={15} /> {exporting ? 'Exporting…' : 'Export CSV'}
              </Button>
              <Button variant="ghost" size="icon" onClick={refresh} aria-label="Refresh stream history" className="h-8 w-8">
                <IconRefresh size={16} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Stream actions" className="h-8 w-8"><IconDots size={16} /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={deleteStream} className="text-destructive">
                    <IconTrash size={15} className="mr-2" /> Delete stream
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <Tabs defaultValue="cadence">
            <TabsList aria-label="Stream views" className="bg-transparent p-0">
              <TabsTrigger className="cadence-tab" value="cadence">Seed cadence</TabsTrigger>
              <TabsTrigger className="cadence-tab" value="explorer">Round and bet explorer</TabsTrigger>
            </TabsList>
            <TabsContent value="cadence">
              {isLoadingHistory && !data.rounds.length
                ? <p role="status" className="py-5 text-sm text-muted-foreground">Loading seed history…</p>
                : <SeedCadence rounds={data.rounds} currentNonce={data.currentNonce} />}
            </TabsContent>
            <TabsContent value="explorer">
              <LiveExplorerTable streamId={streamId} className="min-h-[500px]" />
            </TabsContent>
          </Tabs>
          <details className="cadence-method cadence-session">
            <summary>Seed details</summary>
            <div className="flex flex-wrap gap-3 py-2">
              {data.stream.server_seed_hashed && <CopyableField label="Server seed hash" value={data.stream.server_seed_hashed} />}
              {data.stream.client_seed && <CopyableField label="Client seed" value={data.stream.client_seed} />}
            </div>
          </details>
        </>
      )}
    </div>
  );
}
