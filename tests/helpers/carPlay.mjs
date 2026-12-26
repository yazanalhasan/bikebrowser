/** Drive one car scene's flow in node, the way the scene does. */
import { createSession, view, act } from '../../src/renderer/game/systems/carQuests/flow.js';

export function play(def, state = {}) {
  const session = createSession(def, state);
  const heard = [];
  const hear = () => { const v = view(session); if (v.next && heard.at(-1) !== (v.lineId || v.text)) heard.push(v.lineId || v.text); return v; };
  const api = {
    session,
    heard,
    view: () => view(session),
    /** Read every waiting line; returns the view that follows. */
    drain() {
      while (hear().next) act(session, { type: 'next' });
      return view(session);
    },
    choose(id) { api.drain(); act(session, { type: 'choose', id }); hear(); return api; },
    slide(key, value) { api.drain(); act(session, { type: 'slide', key, value }); return api; },
    test() { api.drain(); act(session, { type: 'test' }); hear(); return api; },
  };
  return api;
}
