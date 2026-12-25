import { TEXT, REAL } from '../data/capstoneBenchText.js';

/** A real line from the allowed game text, marked as real. */
export const Real = ({ id }) => (
  <p data-real={id} style={{ fontSize: 15, margin: '6px 0', color: '#14532d' }}>
    <strong>{TEXT.realTag}</strong> {REAL[id]}
  </p>
);
