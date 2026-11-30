import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// Pantalla de carga con la figura del logo (public/favicon.svg) animada:
// el cuerpo "respira", la cabeza sube y baja y los puntos de la columna
// se encienden uno tras otro, de arriba hacia abajo.
@Component({
  selector: 'app-cargando',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cargando" [class.pantalla]="pantallaCompleta()" role="status" aria-live="polite">
      <svg class="figura" viewBox="100 30 310 440" aria-hidden="true">
        <defs>
          <linearGradient id="cz-degradado" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#7cb54b" />
            <stop offset="1" stop-color="#57a058" />
          </linearGradient>
        </defs>

        <g class="cuerpo" fill="url(#cz-degradado)">
          <path d="M233.8,154.4s-45,3.8-64.4-108.1c0,0-3.7,98.6,26.2,134.7C195.6,181,212.5,159.3,233.8,154.4Z" />
          <path d="M121.1,458.3c24-51.1,96.2-133.4,96.2-133.4l-26-39C170.4,301.1,121.1,458.3,121.1,458.3Z" />
          <path d="M245.9,269.1c-50.1-117.1,120-106.9,120-106.9,0,0-157.9-40.4-181.7,55.1-23.9,95.5,206.7,248.4,206.7,248.4C390.9,465.7,296,386.2,245.9,269.1Z" />
        </g>

        <ellipse class="cabeza" fill="url(#cz-degradado)" cx="254.9" cy="128.7" rx="25.6" ry="20.4"
          transform="rotate(-60 254.9 128.7)" />

        <g class="columna" fill="#57a058">
          <circle style="--i: 0" cx="319.4" cy="186.8" r="5.7" />
          <circle style="--i: 1" cx="298" cy="190.9" r="7.2" />
          <circle style="--i: 2" cx="274.9" cy="201" r="8.3" />
          <circle style="--i: 3" cx="261.3" cy="219.8" r="8.1" />
          <circle style="--i: 4" cx="263" cy="243.8" r="8.1" />
          <circle style="--i: 5" cx="266.6" cy="265.8" r="8.1" />
          <circle style="--i: 6" cx="274.6" cy="285.9" r="7.4" />
          <circle style="--i: 7" cx="287.7" cy="304.9" r="4.95" />
          <circle style="--i: 8" cx="300.3" cy="326.1" r="3.4" />
        </g>
      </svg>
      <p>{{ texto() }}</p>
    </div>
  `,
  styles: `
    .cargando {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.9rem;
      padding: 2.5rem 1rem;
      color: var(--gris);
      text-align: center;
    }
    .pantalla {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: rgb(250 247 242 / 0.94);
      backdrop-filter: blur(3px);
    }
    .figura {
      width: 92px;
      height: auto;
      overflow: visible;
      filter: drop-shadow(0 8px 14px rgb(87 160 88 / 0.25));
    }
    .cuerpo {
      transform-box: fill-box;
      transform-origin: 50% 85%;
      animation: respirar 1.8s ease-in-out infinite;
    }
    .cabeza {
      animation: cabecear 1.8s ease-in-out infinite;
    }
    .columna circle {
      transform-box: fill-box;
      transform-origin: center;
      opacity: 0.2;
      animation: encender 1.8s ease-in-out infinite;
      animation-delay: calc(var(--i) * 0.12s);
    }
    p { margin: 0; font-size: 0.95rem; font-weight: 500; }

    @keyframes respirar {
      0%, 100% { transform: scale(1) rotate(0deg); }
      50% { transform: scale(1.04, 1.06) rotate(-1.5deg); }
    }
    @keyframes cabecear {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }
    @keyframes encender {
      0%, 100% { opacity: 0.2; transform: scale(0.8); }
      35% { opacity: 1; transform: scale(1.25); }
      60% { opacity: 1; transform: scale(1); }
    }
    @media (prefers-reduced-motion: reduce) {
      .cuerpo, .cabeza, .columna circle { animation: none; opacity: 1; }
    }
  `
})
export class Cargando {
  texto = input('Cargando...');
  pantallaCompleta = input(false);
}
