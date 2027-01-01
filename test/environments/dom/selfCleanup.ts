// Listeners can call the cleanup function they belong to. Some older TypeScript versions consider this circular.
import { addReversibleEventListener } from 'reversible-effect';

export const stopListening = addReversibleEventListener(document, 'click', () => stopListening());

export class ClickOnce extends HTMLElement {
	stopListening = addReversibleEventListener(this, 'click', () => this.stopListening());
}
