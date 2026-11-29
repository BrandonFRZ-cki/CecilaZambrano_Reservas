// Cliente creado por el administrador, sin cuenta en la aplicación
// (por ejemplo, alguien que agenda por teléfono). Colección 'clientes'.
export interface FichaCliente {
  id?: string;
  nombre: string;
  telefono: string;
}

// Cliente que el admin puede elegir al agendar: con cuenta o ficha.
export interface ClienteSeleccionable {
  tipo: 'REGISTRADO' | 'FICHA';
  id: string;
  nombre: string;
  telefono: string;
  email?: string;
}
