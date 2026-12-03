import { chapters } from "../content/chapters";
import { emptyStory, parseStory, recordProgress, STORY_KEY, type Outcome, type StoryState } from "../domain/story";

const shapes = () => chapters.map(chapter => ({ id: chapter.id, clueIds: chapter.experience.clues.map(clue => clue.id) }));

/** Returns null when localStorage is unavailable (private mode, blocked storage). */
export function readStory(): StoryState | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORY_KEY);
  } catch {
    return null;
  }
  return parseStory(raw, shapes());
}

/** Story progress with an in-memory fallback when storage is blocked. */
export class StoryStore {
  private state: StoryState;
  persistent: boolean;

  constructor() {
    const saved = readStory();
    this.persistent = Boolean(saved);
    this.state = saved || emptyStory();
  }

  get current(): StoryState {
    return (this.persistent && readStory()) || this.state;
  }

  refresh(): StoryState {
    this.state = this.current;
    return this.state;
  }

  save(chapterId: string, found: Iterable<string>, outcome: Outcome = "discover"): void {
    this.state = recordProgress(this.current, chapterId, found, outcome);
    try {
      localStorage.setItem(STORY_KEY, JSON.stringify(this.state));
      this.persistent = true;
    } catch {
      this.persistent = false;
    }
  }
}
