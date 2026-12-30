// O que a pessoa escolheu neste celular: time, tema, avisos e se o app lembra do time.
import { TIMES } from './times.js';
const le = k => { try { return localStorage.getItem('pc:' + k); } catch { return null; } };
const grava = (k, v) => { try { v == null ? localStorage.removeItem('pc:' + k) : localStorage.setItem('pc:' + k, v); } catch { /* sem armazenamento: vale só agora */ } };
const usava = () => { try { return Object.keys(localStorage).some(k => k.startsWith('pc:jogos:')); } catch { return false; } };
// Quem já usava o app antes das 3 perguntas segue no Chelsea, no claro, sem responder nada.
if (!le('feito') && !le('time') && usava()) { grava('time', 'che'); grava('tema', 'claro'); grava('feito', '1'); }

export let time = TIMES[le('time')] ? le('time') : null;
export let tema = ['claro', 'escuro', 'auto'].includes(le('tema')) ? le('tema') : 'auto';
export let lembra = le('lembra') !== 'nao', feito = !!le('feito') && !!time;
export const poeTime = k => { time = k; grava('time', k); };
export const poeTema = (v, guarda = true) => { tema = v; if (guarda) grava('tema', v); };
export const poeLembra = v => { lembra = v; grava('lembra', v ? null : 'nao'); };
export const termina = () => { feito = true; grava('feito', '1'); visita(); guia = true; grava('guia', '1'); };
// Destaque do sino e da engrenagem: aparece 1 vez, no 1º Início depois das perguntas.
export let guia = !!le('guia');
export const viuGuia = () => { guia = false; grava('guia', null); };
// Painel pra instalar: sobe na 2ª visita, 30 min ou mais depois da 1ª. Fechou 1 vez, não volta.
const v1 = +le('visita') || 0; export const voltou = v1 > 0 && Date.now() - v1 > 18e5;
const visita = () => { if (!le('visita')) grava('visita', Date.now()); }; if (feito) visita();
export let dispensou = !!le('convite');
export const dispensa = () => { dispensou = true; grava('convite', 'nao'); };
