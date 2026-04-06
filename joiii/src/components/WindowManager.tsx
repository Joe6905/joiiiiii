import useStore from '../store';
import Window from './Window';

export default function WindowManager() {
  const { windows, apps } = useStore();

  return (
    <div className="fixed inset-0 pointer-events-none z-40">
      {windows.map(win => {
        const app = apps.find(a => a.id === win.appId);
        if (!app) return null;
        return (
          <div key={win.id} className="pointer-events-auto">
            <Window window={win} app={app} />
          </div>
        );
      })}
    </div>
  );
}
