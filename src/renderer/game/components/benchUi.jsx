/** Buttons shared by the capstone bench and its clean-room panel. */

export const BTN = {
  minHeight: 48, minWidth: 44, padding: '10px 16px', borderRadius: 12, fontSize: 17,
  border: '2px solid #1e40af', background: '#fff', color: '#1e293b', cursor: 'pointer', textAlign: 'left',
};
export const BTN_ON = { ...BTN, background: '#1d4ed8', color: '#fff', boxShadow: 'inset 0 0 0 3px #fff' };
export const ROW = { display: 'flex', flexWrap: 'wrap', gap: 8 };
export const CARD = { background: '#fff', borderRadius: 16, padding: 14, margin: '12px 0', border: '2px solid #cbd5e1' };

export function Choice({ on, children, ...rest }) {
  return (
    <button type="button" aria-pressed={on} style={on ? BTN_ON : BTN} {...rest}>
      {children}
    </button>
  );
}
