import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// Pantalla de carga con la figura del logo "respirando"
// y los puntos de la columna encendiéndose uno tras otro.
@Component({
  selector: 'app-cargando',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cargando" [class.pantalla]="pantallaCompleta()" role="status" aria-live="polite">
      <div class="figura" aria-hidden="true">
        <img src="logo-web.png" alt="" />
      </div>
      <div class="puntos" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span>
      </div>
      <p>{{ texto() }}</p>
    </div>
  `,
  styles: `
    .cargando {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      padding: 2.5rem 1rem;
      color: var(--gris);
      text-align: center;
    }
    .pantalla {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgb(250 247 242 / 0.92);
      backdrop-filter: blur(2px);
    }
    /* Muestra solo la figura (lado izquierdo del logo). */
    .figura {
      width: 58px;
      height: 112px;
      overflow: hidden;
      animation: respirar 1.6s ease-in-out infinite;
      transform-origin: 50% 90%;
    }
    .figura img { height: 112px; width: auto; display: block; }
    .puntos { display: flex; gap: 6px; }
    .puntos span {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: var(--verde);
      opacity: 0.25;
      animation: encender 1.2s ease-in-out infinite;
    }
    .puntos span:nth-child(2) { animation-delay: 0.15s; }
    .puntos span:nth-child(3) { animation-delay: 0.3s; }
    .puntos span:nth-child(4) { animation-delay: 0.45s; }
    .puntos span:nth-child(5) { animation-delay: 0.6s; }
    p { margin: 0; font-size: 0.95rem; }

    @keyframes respirar {
      0%, 100% { transform: scale(1) rotate(0deg); }
      50% { transform: scale(1.08) rotate(-3deg); }
    }
    @keyframes encender {
      0%, 100% { opacity: 0.25; transform: translateY(0); }
      40% { opacity: 1; transform: translateY(-5px); }
    }
    @media (prefers-reduced-motion: reduce) {
      .figura, .puntos span { animation: none; opacity: 1; }
    }
  `
})
export class Cargando {
  texto = input('Cargando...');
  pantallaCompleta = input(false);
}
