/* Un écran de l'application (titre, menu, réglages, partie…). */
export interface Screen {
  readonly el: HTMLElement;
  /** Appelé à chaque image d'affichage. */
  frame?(now: number): void;
  /** Retour arrière (Échap). */
  back?(): void;
  leave?(): void;
}
