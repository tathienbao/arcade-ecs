import { useEffect, useState } from "react";
import "./EventFeed.css";

export interface GameEvent {
  id: string;
  text: string;
  timestamp: number;
}

interface EventFeedProps {
  events?: GameEvent[];
}

export function EventFeed({ events = [] }: EventFeedProps) {
  const [visibleEvents, setVisibleEvents] = useState<GameEvent[]>(events.slice(-3));

  useEffect(() => {
    setVisibleEvents(events.slice(-3));
  }, [events]);

  return (
    <div className="event-feed">
      {visibleEvents.map((event) => (
        <div key={event.id} className="event-item">
          {event.text}
        </div>
      ))}
    </div>
  );
}
