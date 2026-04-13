import { useEffect, useRef, useMemo } from 'react';
import rrwebPlayer from 'rrweb-player';
import 'rrweb-player/dist/style.css';
import type { eventWithTime } from '@rrweb/types';
import type { TelemetryEvent } from '../api/schemas';

interface Props {
  events: TelemetryEvent[];
}

const REPLAY_TYPES = new Set(['DOM_SNAPSHOT', 'DOM_MUTATION']);

export default function ReplayPlayer({ events }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  const replayEvents = useMemo(
    () =>
      events
        .filter((e) => REPLAY_TYPES.has(e.event_type))
        .sort((a, b) => a.timestamp - b.timestamp)
        .map((e) => e.payload as eventWithTime),
    [events],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || replayEvents.length === 0) return;

    el.innerHTML = '';
    new rrwebPlayer({
      target: el,
      props: {
        events: replayEvents,
        showController: true,
        autoPlay: false,
      },
    });
  }, [replayEvents]);

  if (replayEvents.length === 0) {
    return <p className="empty">No replay data available for this session.</p>;
  }

  return <div ref={containerRef} className="replay-container" />;
}
