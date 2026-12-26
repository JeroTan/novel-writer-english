import fs from 'node:fs';
import path from 'node:path';

export const linkedStories = 'Found stories/ with a link. Rename stories/ to novels/ by hand and place the actual novel folders inside novels/ so Story Lookup can find them.';

export function legacyMarker(book: string) {
  const entry = (name: string) => fs.lstatSync(path.join(book, name), { throwIfNoEntry: false });
  return ['specification.md', 'creative-plan.md', 'tasks.md', 'comics-plan.md', 'comics-task.md'].find(name => entry(name)?.isFile())
    ?? ['sheets', 'tracking', 'comic'].find(name => entry(name)?.isDirectory());
}

export function findStories(root: string) {
  const folder = path.join(root, 'stories');
  const stories = fs.lstatSync(folder, { throwIfNoEntry: false });
  if (stories?.isSymbolicLink()) return 'linked';
  if (!stories?.isDirectory()) return;
  let linked = false;
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const book = path.join(folder, entry.name);
    if (!entry.isDirectory() && !(entry.isSymbolicLink() && fs.statSync(book, { throwIfNoEntry: false })?.isDirectory())) continue;
    const novel = ['specification', 'knowledge', 'content']
      .some(name => fs.lstatSync(path.join(book, name), { throwIfNoEntry: false })?.isDirectory());
    if (novel || legacyMarker(book)) {
      if (entry.isDirectory()) return stories;
      linked = true;
    }
  }
  if (linked) return 'linked';
}
