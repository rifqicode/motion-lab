// Usage: npm run render -- <video-folder>
import {userPath} from './cli.ts';
import {renderContent} from './content.ts';

const [dir] = process.argv.slice(2);
if (!dir) {
  console.error('Usage: npm run render -- <video-folder>');
  process.exit(2);
}

try {
  console.log(await renderContent(userPath(dir)));
  process.exit(0);
} catch (error) {
  console.error(`Render failed; the previous video was not changed.\n${(error as Error).message}`);
  process.exit(1);
}
