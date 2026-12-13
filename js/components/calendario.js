// Calendario mensual reutilizable con eventos de varios días (barras).
// Lo usan el calendario público de salidas y, más adelante, el de Administración.

import { esc } from './dom.js';
import { DIAS_CORTOS, hoyISO } from './format.js';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const MAX_CARRILES = 3;

// eventos: [{ id, desde, hasta, titulo, color }]
export function calendarioMensual({ anio, mes, eventos = [], diaSeleccionado = '' }) {
  const primero = new Date(anio, mes - 1, 1);
  const inicio = new Date(primero);
  inicio.setDate(1 - ((primero.getDay() + 6) % 7)); // lunes anterior
  const hoy = hoyISO();
  let html = `<div class="cal" role="grid" aria-label="Calendario">
    <div class="cal-encabezado" role="row">${DIAS_CORTOS.map((d) => `<div role="columnheader">${d}</div>`).join('')}</div>`;

  const cursor = new Date(inicio);
  for (let s = 0; s < 6; s++) {
    const dias = [];
    for (let i = 0; i < 7; i++) { dias.push(new Date(cursor)); cursor.setDate(cursor.getDate() + 1); }
    if (s > 3 && dias[0].getMonth() !== mes - 1) break; // no dibuja una semana entera del mes siguiente
    const desdeSem = iso(dias[0]), hastaSem = iso(dias[6]);
    // segmentos de eventos en la semana
    const segmentos = eventos
      .filter((e) => e.desde <= hastaSem && e.hasta >= desdeSem)
      .map((e) => {
        const ini = e.desde < desdeSem ? desdeSem : e.desde;
        const fin = e.hasta > hastaSem ? hastaSem : e.hasta;
        const col = dias.findIndex((d) => iso(d) === ini);
        const colFin = dias.findIndex((d) => iso(d) === fin);
        return { e, col, span: colFin - col + 1, sigueAntes: e.desde < desdeSem, sigueDespues: e.hasta > hastaSem };
      })
      .sort((a, b) => a.col - b.col || b.span - a.span);
    const carriles = [];
    const ocultos = Array(7).fill(0);
    for (const sg of segmentos) {
      let c = carriles.findIndex((fin) => fin < sg.col);
      if (c === -1) { c = carriles.length; carriles.push(-1); }
      carriles[c] = sg.col + sg.span - 1;
      sg.carril = c;
      if (c >= MAX_CARRILES) for (let k = sg.col; k < sg.col + sg.span; k++) ocultos[k]++;
    }
    const visibles = Math.min(carriles.length, MAX_CARRILES);
    html += `<div class="cal-semana" role="row" style="--carriles:${visibles}">`;
    html += dias.map((d, i) => {
      const f = iso(d);
      const clases = ['cal-dia', d.getMonth() !== mes - 1 ? 'fuera' : '', f === hoy ? 'hoy' : '', f === diaSeleccionado ? 'elegido' : ''].join(' ');
      const tiene = eventos.some((e) => e.desde <= f && e.hasta >= f);
      return `<button type="button" class="${clases}" role="gridcell" data-dia="${f}" style="grid-column:${i + 1}" aria-label="${f}${tiene ? ', con salidas' : ''}">
        <span class="cal-num">${d.getDate()}</span>${ocultos[i] ? `<span class="cal-mas">+${ocultos[i]}</span>` : ''}</button>`;
    }).join('');
    html += segmentos.filter((sg) => sg.carril < MAX_CARRILES).map((sg) => `
      <button type="button" class="cal-barra ${sg.sigueAntes ? 'sigue-antes' : ''} ${sg.sigueDespues ? 'sigue-despues' : ''}" data-evento="${esc(sg.e.id)}"
        style="grid-column:${sg.col + 1} / span ${sg.span}; grid-row:${sg.carril + 2}; --color:${esc(sg.e.color)}" title="${esc(sg.e.titulo)}">
        <span>${esc(sg.e.titulo)}</span></button>`).join('');
    html += '</div>';
  }
  return html + '</div>';
}

// Paleta de colores para distinguir viajes en el calendario
export const COLORES_EVENTOS = ['#8e5cd6', '#22b5a6', '#ff9f5a', '#f2557a', '#3d7bd9', '#c27c0e', '#6d3fb5', '#0e8f80', '#d9488b', '#5a8f29'];
