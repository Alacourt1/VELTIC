// Datos de ejemplo del kiosco. Los productos, las personas y los precios son inventados.
// En el sistema de un cliente salen de su base: su lista, sus proveedores y sus ventas.

export const RUBROS = { golosinas: 'Golosinas', snacks: 'Snacks y galletitas', bebidas: 'Bebidas', almacen: 'Almacén', limpieza: 'Limpieza' };
export const MEDIOS = { efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta', fiado: 'Fiado' };
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const HORAS = Array.from({ length: 15 }, (_, i) => i + 8);

// Código interno con dígito verificador, como los que lee cualquier lector.
const codigo = (n) => {
  const c = `2000000${String(n).padStart(5, '0')}`;
  const s = [...c].reduce((t, d, i) => t + d * (i % 2 ? 3 : 1), 0);
  return c + ((10 - (s % 10)) % 10);
};

// id, nombre, rubro, precio, costo, stock, mínimo, proveedor, cuánto sale
const LISTA = [
  ['alfajor', 'Alfajor triple', 'golosinas', 1800, 1150, 38, 24, 'tito', 10],
  ['choco', 'Chocolate con maní', 'golosinas', 2600, 1700, 9, 12, 'tito', 5],
  ['turron', 'Turrón de maní', 'golosinas', 600, 350, 46, 20, 'tito', 7],
  ['chicles', 'Chicles de menta', 'golosinas', 700, 420, 52, 20, 'tito', 6],
  ['caramelos', 'Caramelos de frutilla', 'golosinas', 900, 520, 31, 15, 'tito', 4],
  ['gomitas', 'Gomitas de frutas', 'golosinas', 1500, 950, 14, 10, 'tito', 3],
  ['papas', 'Papas fritas 145 g', 'snacks', 3600, 2350, 11, 12, 'tito', 6],
  ['palitos', 'Palitos salados', 'snacks', 2900, 1850, 17, 8, 'tito', 3],
  ['mani', 'Maní salado', 'snacks', 2200, 1350, 15, 8, 'tito', 2],
  ['rellenas', 'Galletitas rellenas', 'snacks', 2400, 1550, 26, 12, 'tito', 5],
  ['crackers', 'Galletitas de agua', 'snacks', 1900, 1200, 19, 10, 'tito', 4],
  ['cola', 'Gaseosa cola 2,25 L', 'bebidas', 4900, 3300, 6, 12, 'norte', 9],
  ['lima', 'Gaseosa lima limón', 'bebidas', 3900, 2600, 13, 8, 'norte', 5],
  ['agua', 'Agua sin gas', 'bebidas', 1800, 1050, 34, 12, 'norte', 7],
  ['jugo', 'Jugo de naranja 200 ml', 'bebidas', 900, 560, 40, 15, 'norte', 4],
  ['energ', 'Energizante 473 ml', 'bebidas', 3200, 2100, 16, 10, 'norte', 5],
  ['yerba', 'Yerba mate 1 kg', 'almacen', 5800, 4100, 12, 6, 'sur', 4],
  ['azucar', 'Azúcar 1 kg', 'almacen', 1500, 1080, 22, 10, 'sur', 3],
  ['fideos', 'Fideos tirabuzón', 'almacen', 1700, 1130, 18, 10, 'sur', 2],
  ['leche', 'Leche entera 1 L', 'almacen', 1900, 1350, 8, 14, 'loma', 8],
  ['pan', 'Pan lactal', 'almacen', 4200, 2900, 7, 6, 'abril', 4],
  ['huevos', 'Huevos, media docena', 'almacen', 2400, 1650, 10, 6, 'nogal', 4],
  ['deter', 'Detergente limón', 'limpieza', 2800, 1850, 14, 6, 'sur', 1],
  ['lavan', 'Lavandina 1 L', 'limpieza', 1900, 1200, 16, 6, 'sur', 2],
  ['papel', 'Papel higiénico x4', 'limpieza', 3900, 2700, 9, 8, 'sur', 3],
];
const productos = () => LISTA.map(([id, nombre, rubro, precio, costo, stock, min, prov, sale], i) => ({ id, nombre, rubro, precio, costo, stock, min, prov, sale, codigo: codigo(i + 1) }));

const proveedores = () => [
  { id: 'tito', nombre: 'Golosinas Tito', trae: 'Golosinas, snacks y galletitas', pasa: [1, 4], contacto: 'Tito', demora: 'Pasa a la mañana' },
  { id: 'norte', nombre: 'Bebidas Norte', trae: 'Gaseosas, aguas y jugos', pasa: [2, 5], contacto: 'Silvia', demora: 'Entrega al día siguiente' },
  { id: 'loma', nombre: 'Lácteos Loma', trae: 'Leche', pasa: [1, 3, 5], contacto: 'Beto', demora: 'Pasa a las 7' },
  { id: 'abril', nombre: 'Pan Abril', trae: 'Pan lactal', pasa: [1, 2, 3, 4, 5, 6], contacto: 'Abril', demora: 'Pasa a las 6.30' },
  { id: 'sur', nombre: 'Mayorista Sur', trae: 'Almacén y limpieza', pasa: [3], contacto: 'Mirta', demora: 'Reparte a la tarde' },
  { id: 'nogal', nombre: 'Granja Nogal', trae: 'Huevos', pasa: [6], contacto: 'Raúl', demora: 'Pasa el sábado' },
];

const empleados = () => [
  { id: 'maru', nombre: 'Maru', puesto: 'Turno mañana', turnos: { 1: '8 a 15', 2: '8 a 15', 3: '8 a 15', 4: '8 a 15', 5: '8 a 15' }, puede: { fiar: true, anular: false, costos: false } },
  { id: 'nico', nombre: 'Nico', puesto: 'Turno tarde', turnos: { 1: '15 a 22', 2: '15 a 22', 3: '15 a 22', 4: '15 a 22', 5: '15 a 22' }, puede: { fiar: true, anular: false, costos: false } },
  { id: 'sofi', nombre: 'Sofi', puesto: 'Fines de semana', turnos: { 6: '8 a 22', 0: '9 a 21' }, puede: { fiar: false, anular: false, costos: false } },
];

const dia = (hoy, n, h = 12) => { const d = new Date(hoy); d.setDate(d.getDate() + n); d.setHours(h, 10, 0, 0); return d.getTime(); };
const clientes = (hoy) => [
  { id: 'marta', nombre: 'Marta', nota: 'La del 4.º B. Paga los viernes.', vence: dia(hoy, 3), movs: [{ t: dia(hoy, -9, 11), que: 'Leche, pan y azúcar', monto: 9500 }, { t: dia(hoy, -5, 19), que: 'Gaseosa y papas', monto: 8500 }, { t: dia(hoy, -4, 18), que: 'Pagó en efectivo', monto: -6000 }, { t: dia(hoy, -1, 12), que: 'Yerba y galletitas', monto: 7700 }] },
  { id: 'luis', nombre: 'Don Luis', nota: 'Cobra la jubilación el 5.', vence: dia(hoy, -4), movs: [{ t: dia(hoy, -21, 9), que: 'Mercadería del mes', monto: 17600 }, { t: dia(hoy, -12, 10), que: 'Leche y huevos', monto: 6700 }, { t: dia(hoy, -6, 10), que: 'Papel y lavandina', monto: 5800 }] },
  { id: 'caro', nombre: 'Caro, la de enfrente', nota: '', vence: dia(hoy, 6), movs: [{ t: dia(hoy, -3, 20), que: 'Energizante y papas', monto: 6800 }] },
  { id: 'hugo', nombre: 'Taller Hugo', nota: 'Anota para los tres del taller.', vence: dia(hoy, 1), movs: [{ t: dia(hoy, -7, 13), que: 'Gaseosas y pan', monto: 14000 }, { t: dia(hoy, -2, 13), que: 'Gaseosas y alfajores', monto: 13400 }, { t: dia(hoy, -2, 18), que: 'Pagó por transferencia', monto: -10000 }] },
];

const promos = () => [
  { id: 'p1', activa: true, tipo: 'cantidad', prod: ['alfajor'], cant: 2, precio: 3200, usos: 23 },
  { id: 'p2', activa: true, tipo: 'combo', prod: ['cola', 'papas'], cant: 1, precio: 7900, usos: 11 },
  { id: 'p3', activa: false, tipo: 'cantidad', prod: ['energ'], cant: 2, precio: 5900, usos: 6 },
];

export const nuevo = (hoy) => ({
  version: 3, fecha: new Date(hoy).toDateString(), productos: productos(), proveedores: proveedores(), empleados: empleados(), clientes: clientes(hoy), promos: promos(),
  ventas: [], anuladas: [], movStock: [], gastos: [{ t: new Date(hoy).setHours(9, 40, 0, 0), que: 'Pan Abril', monto: 11600 }],
  caja: { abierta: true, desde: new Date(hoy).setHours(8, 2, 0, 0), quien: 'maru', inicial: 30000 },
  cierres: [{ t: dia(hoy, -1, 22), quien: 'nico', dif: 0 }, { t: dia(hoy, -1, 15), quien: 'maru', dif: 0 }, { t: dia(hoy, -2, 22), quien: 'nico', dif: -1800 }, { t: dia(hoy, -2, 15), quien: 'maru', dif: 200 }, { t: dia(hoy, -3, 22), quien: 'nico', dif: 0 }],
});

/* Historial de 35 días. Sale siempre igual para la misma fecha, así no hace falta guardarlo. */
const azar = (semilla) => { let a = semilla >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const elegir = (r, pesos) => { let x = r() * pesos.reduce((a, b) => a + b, 0); for (let i = 0; i < pesos.length; i++) { x -= pesos[i]; if (x <= 0) return i; } return pesos.length - 1; };
const PESO_DIA = [0.84, 0.95, 0.98, 1, 1.04, 1.26, 1.2];
const PESO_HORA = [2, 3, 3, 4, 6, 7, 5, 3, 3, 4, 6, 8, 9, 7, 3];
const quienAtiende = (d, h) => (d === 0 || d === 6 ? 'sofi' : h < 15 ? 'maru' : 'nico');

export function historial(ahora) {
  const base = productos(); const pesos = base.map((p) => p.sale); const ventas = [];
  for (let n = 35; n >= 0; n--) {
    const d = new Date(ahora); d.setDate(d.getDate() - n); d.setHours(0, 0, 0, 0);
    const clave = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); const r = azar(clave); const r2 = azar(clave * 31 + 7);
    const cuantas = Math.round(44 * PESO_DIA[d.getDay()] * (0.9 + r() * 0.22)); const delDia = [];
    for (let i = 0; i < cuantas; i++) {
      const h = HORAS[elegir(r, PESO_HORA)]; const t = new Date(d); t.setHours(h, Math.floor(r() * 60), Math.floor(r() * 60));
      const lineas = new Map(); const items = 1 + elegir(r, [5, 4, 2, 1]);
      for (let k = 0; k < items; k++) { const p = base[elegir(r, pesos)]; lineas.set(p.id, (lineas.get(p.id) || 0) + (p.precio < 2000 && r() < 0.3 ? 2 : 1)); }
      const items2 = [...lineas].map(([id, cant]) => { const p = base.find((x) => x.id === id); return { id, cant, precio: p.precio, costo: p.costo }; });
      delDia.push({ t: t.getTime(), items: items2, desc: 0, medio: ['efectivo', 'transferencia', 'tarjeta', 'fiado'][elegir(r2, [47, 36, 13, 4])], quien: quienAtiende(d.getDay(), h) });
    }
    delDia.sort((a, b) => a.t - b.t);
    if (n === 0) {
      // Hoy: sólo lo que ya pasó. Muy temprano se aprietan las ventas para que la demo no arranque vacía.
      const ya = delDia.filter((v) => v.t <= ahora);
      if (ya.length < 14) {
        const desde = Math.max(d.getTime() + 5 * 60000, ahora - 3 * 3600000); const hoy = delDia.slice(0, 14);
        hoy.forEach((v, i) => { v.t = desde + ((ahora - desde) * (i + 0.6)) / 15; v.quien = quienAtiende(d.getDay(), 9); });
        ventas.push(...hoy);
      } else ventas.push(...ya);
    } else ventas.push(...delDia);
  }
  ventas.forEach((v, i) => { v.n = 4100 + i; v.total = v.items.reduce((s, x) => s + x.cant * x.precio, 0); });
  return ventas;
}
