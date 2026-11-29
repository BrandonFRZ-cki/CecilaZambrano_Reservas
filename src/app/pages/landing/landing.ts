import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-landing',
  imports: [RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.css'
})
export class Landing {
  // Datos de ejemplo. Más adelante se leerán desde Firestore.
  readonly servicios = [
    {
      nombre: 'Masaje terapéutico',
      descripcion: 'Alivia la tensión muscular y el cansancio acumulado.',
      precio: 'Consultorio $25 · Domicilio $30'
    },
    {
      nombre: 'Quiropráctica',
      descripcion: 'Ajustes para mejorar la postura y la movilidad.',
      precio: 'Consultar precio'
    }
  ];

  readonly pasos = [
    { titulo: 'Crea tu cuenta', texto: 'Regístrate con tu correo y contraseña.' },
    { titulo: 'Elige servicio y hora', texto: 'Revisa los horarios disponibles y elige el que te convenga.' },
    { titulo: 'Confirma y asiste', texto: 'Tu reserva queda guardada y puedes consultarla o cancelarla.' }
  ];
}