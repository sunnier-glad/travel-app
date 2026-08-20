import { MapPin } from "lucide-react";
import type { Destination, TravelPost } from "../types";

interface DestinationScreenProps {
  destinations: Destination[];
  posts: TravelPost[];
  onOpenDestination: (destinationId: string) => void;
}

export function DestinationScreen({ destinations, posts, onOpenDestination }: DestinationScreenProps) {
  return (
    <main className="safe-page">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">目的地</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-950">发现目的地</h1>
      </header>

      <div className="space-y-4">
        {destinations.map((destination) => {
          const count =
            posts.filter((post) => post.destinationId === destination.id || post.destinationId === destination.name).length ||
            destination.postCount;

          return (
            <button
              key={destination.id}
              type="button"
              onClick={() => onOpenDestination(destination.id)}
              className="w-full overflow-hidden rounded-[28px] bg-white text-left shadow-sm ring-1 ring-slate-200 transition active:scale-[0.99]"
            >
              <img src={destination.coverImage} alt={destination.name} className="h-36 w-full object-cover" />
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-950">{destination.name}</h2>
                    <p className="mt-1 text-sm leading-relaxed text-slate-500">{destination.subtitle}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{count} 篇</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {destination.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-1 text-xs font-semibold text-slate-400">
                  <MapPin className="h-4 w-4" />
                  <span>查看相关游记</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
