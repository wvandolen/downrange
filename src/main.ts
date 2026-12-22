import './ui/style.css';
import './ui/operator.css';
import './ui/space.css';
import './ui/motion.css';
import { App } from './app/app';
const app = new App(document.body, import.meta.env.BASE_URL), hot = (window as any).claude?.hot;
if (hot?.ready) hot.ready((d: any) => app.start(d ?? {})); else void app.start(hot?.data ?? {});
